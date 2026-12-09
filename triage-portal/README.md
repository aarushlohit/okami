# Blue Moon Crowd Triage

A bug-bounty style reporting site for the [Okami CRM lab](../backend/README.md). Students sign up, file vulnerability
reports with a PoC video, and analysts triage them. Accepted reports earn points on a leaderboard and a place in the Hall of Fame.

Unlike the CRM, this site is **secure by design**. It is a separate service with its own accounts, database and port.

| Part | Path | Port |
|---|---|---|
| API (Node.js, Express, MySQL) | `server/` | 3002 |
| Website (React, TypeScript, Vite) | `web/` | 3003 |
| Tests (Python and Node, run against the API) | `tests/` | |

## Run

**Docker (recommended):** from the repository root run `deploy/up.sh`. See [deploy/README.md](../deploy/README.md).

**Development:**

```sh
./start.sh       # installs dependencies, starts the private MariaDB, the API and the website
```

Then open `http://localhost:3003`.

## How it works

1. **Programs.** One program, *Bluemoon CRM*, with in-scope and out-of-scope assets, rewards and a Hall of Fame.
2. **Reporting.** A student picks the program and writes the report in Markdown: summary, steps to reproduce, impact
   and remediation. A Write/Preview toggle shows the result. A PoC video and screenshots are attached.
3. **Triage.** An analyst works the queue and sets the status: Needs more info, Triage in progress, Triaged, Resolved, Closed,
   Informative, Duplicate or Not applicable. The analyst also marks the report **In scope** or **Out of scope**; each out-of-scope report costs the reporter **1 point**. Five out-of-scope reports **ban** the account (set `TRIAGE_STRIKE_LIMIT` to change the number). Only an admin can unban it, from the **Users** tab, which also starts the strike count again.
4. **Auto-fix.** Saving a report as **Triaged** patches the matching bug class in the live CRM. This is on by default and
   can be switched off on the Programs page or for a single decision.
5. **Hacktivity.** An analyst can publish a **Closed** report so every signed-in user can read it in full.
6. **Leaderboard and profiles.** Standings show username and name. Each profile shows points, rank, Hall of Fame
   entries and published reports.

### Report attachments

- **PoC video (required to submit).** A Google Drive link. Upload the recording, set sharing to *Anyone with the link*,
  then paste it. On submit the server checks, without credentials, that the file really is public. Drafts may leave it empty.
- **Screenshots.** Attach, paste or drag PNG, JPEG, GIF or WebP images up to 4 MB. SVG is refused. Images are served only to
  the uploader and analysts, or to everyone once the report is published.

### Auto-fix classes

SQL injection, command injection (including eval and shell), XSS, path traversal, broken access control, IDOR, secrets
exposure, mass assignment and misconfiguration. Classes with no matching bug in the CRM (SSRF, deserialization, broken
crypto) report "no automatic fix". The CRM's `GET /api/v1/fixes` shows what is patched, and
`POST /api/v1/admin/fixes/reset` puts every bug back.

## Accounts

Nothing is pre-made except one administrator, created on first start:

| Setting | Meaning |
|---|---|
| `TRIAGE_ADMIN_USERNAME` | the admin's username (default `admin`) |
| `TRIAGE_ADMIN_PASSWORD` | the admin's password. If unset, a random one is generated and printed **once** in the server log |

`deploy/up.sh` and `db/start-db.sh` generate the password and keep it in a private file. There are no seeded students,
analysts or demo reports. Anyone can sign up, and new accounts are always reporters. The admin promotes analysts (and
demotes them) on the **Users** tab, where bans are also lifted. `CRM_API_PUBLIC_URL` and `CRM_WEB_PUBLIC_URL` set the lab
addresses shown on the Programs page; `LAB_FIX_TOKEN` (shared with the CRM) switches auto-fix on.

Rate limits are set for a class sharing one network address: sign-up and sign-in allow `TRIAGE_IP_AUTH_LIMIT` (600) requests per
15 minutes per address, and `TRIAGE_LOGIN_LIMIT` (10) *failed* logins per address and username; submissions are limited per
signed-in user (`TRIAGE_SUBMIT_LIMIT`, 30 per 15 minutes, plus a daily cap), never per address.

### Check a deployment

Right after `deploy/up.sh`, with `deploy/.env` loaded and a public Google Drive test video of your own:

```sh
POC_TEST_LINK='https://drive.google.com/file/d/<id>/view?usp=sharing' python3 triage-portal/tests/launch_check.py   # ~95 checks
POC_TEST_LINK='...' N=60 python3 triage-portal/tests/load_class.py                                               # 60 students, one IP
```

They create test accounts and reports, so wipe the deployment's data afterwards (see `deploy/README.md`).

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3002` | API port |
| `MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_USER` / `MYSQL_PASSWORD` / `MYSQL_DATABASE` | local MariaDB, `okami_triage` | database (see [db/README.md](../db/README.md)) |
| `TRIAGE_JWT_SECRET` | generated | if unset, a random secret is created and stored in the data directory |
| `TRIAGE_DATA_DIR` | `server/data` | JWT secret and uploaded images |
| `TRIAGE_ATTACH_DIR` | inside the data directory | uploaded images |
| `CRM_URL` | `http://127.0.0.1:3001` | CRM API used for auto-fix |
| `LAB_FIX_TOKEN` | none (auto-fix off) | shared secret with the CRM; `db/start-db.sh` and `deploy/up.sh` generate it |
| `POC_VERIFY` | `on` | `off` skips the Google Drive public-link check on an offline machine |
| `ALLOWED_ORIGINS` | local website | CORS origins |

## Tests

Start the API first.

```sh
tests/run_suite.sh                     # recreates the okami_triage_test database and runs the API suites
cd tests
python3 test_triage.py                 # API: auth, roles, reports, triage decisions
python3 e2e_triage.py                  # end-to-end reporter and analyst flow
python3 test_poc_attach.py             # attachments; run the API with POC_VERIFY=off
python3 test_workflow.py               # triage-to-CRM auto-fix; needs the CRM running (CRM_API, default :3001)
node test_poc_verify.cjs               # Drive link rules; the live Google check runs when online
```

Submission rate limits are held in memory, so restart the API between full test runs.

## Security

JWT authentication, roles enforced on the server, allow-listed input, ownership checks on every report, rate limits,
an audit log, bcrypt password hashing and Markdown rendered from safe elements only (no raw HTML, http(s) links only).
Keep it that way: intentional vulnerabilities belong in the CRM, not here.
