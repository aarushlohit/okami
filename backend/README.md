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
