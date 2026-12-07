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
   Informative, Duplicate or Not applicable. The analyst also marks the report **In scope** or **Out of scope**; out-of-scope reports earn 0 points.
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

| Account | Password | Role |
|---|---|---|
| `admin@okami.ai` | `admin123` | analyst and admin: queue, decisions, programs |
| `analyst@okami.ai` | `analyst123` | analyst |
| `student@okami.ai` | `student123` | reporter |

These are development defaults. `deploy/up.sh` generates random admin and analyst passwords instead. You can also set
`TRIAGE_ADMIN_PASSWORD`, `TRIAGE_ANALYST_PASSWORD` and `TRIAGE_STUDENT_PASSWORD`; they apply only when the database is first
created. Anyone can register, and new accounts are always reporters.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3002` | API port |
| `MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_USER` / `MYSQL_PASSWORD` / `MYSQL_DATABASE` | local MariaDB, `okami_triage` | database (see [db/README.md](../db/README.md)) |
| `TRIAGE_JWT_SECRET` | generated | if unset, a random secret is created and stored in the data directory |
| `TRIAGE_DATA_DIR` | `server/data` | JWT secret and uploaded images |
| `TRIAGE_ATTACH_DIR` | inside the data directory | uploaded images |
| `CRM_URL` | `http://127.0.0.1:3001` | CRM API used for auto-fix |
| `LAB_FIX_TOKEN` | `okami-lab-fix-token` | shared with the CRM; change it outside a local lab |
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
