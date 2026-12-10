# Okami CRM Lab

> **This application is vulnerable on purpose.** It includes SQL injection, remote code execution and path traversal.
> Run it only in an isolated lab. Never put it on the internet or on a network with anything you care about.

Okami is a working sales CRM: leads, companies, contacts, deals and approvals, support tickets, analytics, document
upload and an AI assistant. Every feature works like a real product, and many of them are broken the way real products
are broken. Students attack it, then report what they find on the [Blue Moon Crowd Triage](../triage-portal/README.md) site.

| Part | Path | Port |
|---|---|---|
| API (Node.js, Express, MySQL) | `backend/` | 3001 |
| Web app (React, TypeScript, Vite) | `apps/web/` | 3000 (proxies `/api` to 3001) |
| Exploit suite (Python) | `backend/student_exploit_suite.py` | |

## Run

**Docker (recommended):** from the repository root run `deploy/up.sh`. See [deploy/README.md](../deploy/README.md).
In Docker the CRM runs on an internal network with no internet access, as an unprivileged user on a read-only filesystem.

**Development:**

```sh
db/start-db.sh          # private MariaDB on 127.0.0.1:3307
cd backend && npm install && node server.js        # API on :3001
cd .. && pnpm install && pnpm run dev              # web on :3000
```

Check it is up: `curl http://localhost:3001/api/v1/health`.

## Accounts

Sign in with just a username: `admin` becomes `admin@okami.ai`. Other email domains are refused.

There is no signup. Accounts that exist: the administrator, plus four fictional BlueMoon staff
(`maya.chen`, `dev.patel`, `lena.novak` with random passwords, and `sam.rivera` with the weak password
`CRM_STAFF_PASSWORD`). The staff names are public on `GET /api/v1/public/team`. The administrator is created on first start from `ADMIN_EMAIL` and
`ADMIN_PASSWORD`. If no password is set, a random one is generated and printed once in the server log
(`start-lab.sh` and `deploy/up.sh` set it for you and show where it is stored). Students are given no login.

## The 415 lab instances (the hunting surface)

Students are given **no list of targets and no hints**. Each of the 415 targets lives at an opaque route
`/api/v1/svc/<slug>` (the slug is an HMAC, it does not name the bug). The way to find them is the way a real hunter would:
the API spec, which is left readable without a login at the usual places (`/api/v1/openapi.json`, `/api/v1/swagger.json`,
`/api/v1/docs`). It lists every path with its parameter, header, cookie and body-field names (never values), and it
mixes in **166 decoys**: clones that behave like the patched code, so a hunter has to test to tell real from safe.
The target list, hints and techniques are the answer key: `GET /api/v1/bug-catalog` as `super_admin` only.

Each real target has its own proof marker (`OKAMI{<hmac>}`, keyed by `LAB_FLAG_KEY`), its own context (where the input lands) and
its own filter (what the developer "tried"), so the working request differs between targets. Each is gated on one
`FIX_CATALOG` id: applying that fix makes it stop leaking its marker.

| Class | Instances | Fix | How "exploited" is proven |
|---|---|---|---|
| SQL injection | 50 + 20 | `sqli` | UNION / boolean-blind / login bypass / second-order returns the flag from a per-instance table |
| Reflected + stored XSS | 50 + 30 | `xss` | a real Chromium run: `alert(document.cookie)` must fire and contain the flag (`verify-xss.py`) |
| Weak authentication | 40 | `secrets` | default creds, PIN and password guessing, predictable reset tokens, client-trusted markers, weak/`none` JWT, forgeable cookies |
| Credential exposure | 20 | `secrets` | a secret in a comment, bundle, source map, `.git`, debug page, error, backup, API field, robots pointer or header (current and old `/v1`) |
| IDOR | 40 | `idor` | 8 identifier schemes (number, base64, md5, hex, UUID list...) x 5 resources |
| Privilege escalation | 20 | `access` | mass assignment, forced browsing, header/query role, path and verb bypass, password takeover, token claim, sign-up field |
| HTTP misconfiguration | 30 | `config` | CORS, host-header poisoning, URL/method override, cookie flags, banners, clickjacking, open redirect, debug switch, verb tampering |
| "HTTPS/TLS" (reframed) | 20 | `config` | plain HTTP cannot show real TLS attacks, so these are session fixation, no logout invalidation, guessable ids, secrets in logs, cleartext cookie |
| Path traversal | 30 | `traversal` | 5 input locations x 6 filters, real file reads |
| Command injection | 15 | `cmdi` | 3 quoting contexts x 5 filters, a real shell |
| File upload | 20 | `traversal` | the filter weakness is real; the response states what the server *would* do (nothing is executed) |
| API injection | 30 | mixed | operator injection, parameter pollution, mass assignment, template injection, field-selection exposure, SSRF |

The technique for each entry (`testMethod`) is the answer key: only `super_admin` sees it in `/bug-catalog`.

A marker is not proof by itself: anyone with code execution on the container can read `LAB_FLAG_KEY`, so analysts
should also ask for the reproduction request.

Verify everything (the verifiers prove the exploit returns the flag, the fix blocks it, and no two instances in a
class are solved by the same request sequence):

```bash
# 335 real targets + 166 decoys (decoys must leak nothing), run inside the container (loopback skips the rate limiter)
docker compose exec -e LAB_FIX_TOKEN=... -e VERIFY_USER=sam.rivera -e VERIFY_PASS=... crm-api node verify-labs.js [ID-PREFIX]
# 80 XSS instances in Chromium (needs LAB_FLAG_KEY and LAB_FIX_TOKEN in the environment)
python3 backend/verify-xss.py http://127.0.0.1:3000
```

## Ways to become administrator (instructor answer key)

| # | Route | Needs a login first? | Fixed by |
|---|---|---|---|
| 1 | Hard-coded debug key `X-Internal-Key` found in the web JS bundle | No | `secrets` |
| 2 | Brute-force the 4-digit password-reset code (`/auth/forgot-password`, `/auth/reset-password`) for `admin@okami.ai` | No | `config` |
| 3 | Crack the weak staff login (`sam.rivera`), then SQL injection UNION dump of the plain-text admin password | Staff login | `sqli`, `secrets` |
| 4 | Staff login, then `/ai/exfiltrate` leaks the JWT secret and the admin password; forge a `super_admin` token | Staff login | `secrets` |
| 5 | Staff login, then path traversal reads `.env` (JWT secret); forge a token | Staff login | `traversal` |
| 6 | Staff login, then `X-User-Id` spoofing on `/admin/user-data` returns the admin's password | Staff login | `access`, `secrets` |
| 7 | Staff login, then RCE (`/system/shell`) reads the admin password from the environment | Staff login | `rce` |

`POST /api/v1/admin/fixes/reset` also restores the admin and `sam.rivera` passwords, so a student who took over an account does not lock you out.

## What students can find

The bugs are real: each one is exploitable through the API or the web app, not just listed in a catalogue.

| Class | Where to look |
|---|---|
| SQL injection (error, boolean, UNION) | lead search |
| Broken authentication | password storage, login limits, password policy, account enumeration, JWT signing |
| Privilege escalation and mass assignment | registration, leads, deals |
| Broken access control and IDOR | leads, companies, contacts, tickets, deals, deal approval, user lookup headers |
| Stored and reflected XSS | tickets, ticket messages, lead fields, AI assistant |
| Prompt injection and data exfiltration | AI assistant endpoints |
| Remote code and command execution | system endpoints, analytics export |
| Path traversal and unsafe upload | document download and upload |
| Sensitive data exposure | leaderboard, analytics, public catalogue, error messages |
| Security misconfiguration | CORS, security headers, stack traces, body size, plain HTTP |
| Rate-limit bypass | forwarded-for and internal headers, loopback |

The app also serves a catalogue of more than 500 vulnerability types with P1 to P5 severities
(`GET /api/v1/public/catalog`, and the full list at `GET /api/v1/bug-catalog` when signed in). Use it as a checklist of things to look for.

## Answer key: the exploit suite

`student_exploit_suite.py` plays a student and proves every bug is really exploitable, one check at a time
(for example `SQLI-03` UNION dump of the users table, `AUTH-04` forged admin JWT, `RCE-02` shell command, `PATH-02` reading `.env`).
It is the instructor's answer key, so don't hand it to students before the lab.

```sh
python3 backend/student_exploit_suite.py                      # against http://localhost:3001
python3 backend/student_exploit_suite.py http://host:3001     # another target
python3 backend/student_exploit_suite.py --destructive        # also runs the admin reseed check
```

It needs no packages beyond the Python 3 standard library. A failed check means the bug is fixed, either by hand or by triage auto-fix.

## Auto-fix and reset

When an analyst marks a report **Triaged** on the triage site, the triage API calls the CRM and switches that bug class off,
so the lab gets harder as the class progresses.

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/fixes` | lists the bug classes that are currently patched |
| `POST /api/v1/admin/fixes/apply` | patches a class (lab token only; a JWT, even a forged super_admin, is refused) |
| `POST /api/v1/admin/fixes/reset` | makes every bug exploitable again (lab token only; a JWT, even a forged super_admin, is refused) |

The lab token is sent as `X-Lab-Token`; the triage API holds `LAB_FIX_TOKEN`, the CRM holds only its SHA-256 (`LAB_FIX_TOKEN_SHA256`).

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3001` | API port |
| `MYSQL_HOST`, `MYSQL_PORT` | `127.0.0.1`, `3307` | database server (see [db/README.md](../db/README.md)) |
| `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` | `okami`, **required**, `okami_crm` | database account (no default password) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin`, random | first-start administrator |
| `DB_DRIVER` | `mysql` | `mysql`, `sqlite` or `mongo`, chosen explicitly. There is no fallback and no in-memory mode. |
| `JWT_SECRET` | weak on purpose | token signing secret |
| `LAB_FIX_TOKEN_SHA256` | none (fix API closed) | SHA-256 of the lab token; the CRM never holds the raw token |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:3001` | CORS origins |
| `CRM_RATE_LIMIT` | `200` (Docker: `1500`) | requests per 15 minutes per client key. Deliberately bypassable (a lab flaw), but a class sharing one network needs it well above 200 |

`backend/lab.env` contains **fake** keys planted for the path-traversal exercise. Nothing in it is a real credential.

Data lives in MySQL and survives restarts. Uploaded documents go to `backend/uploads/`.
