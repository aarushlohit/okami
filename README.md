# Okami — Vulnerable CRM Lab & Blue Moon Crowd Triage

A hands-on web application security laboratory and bug-bounty simulation platform for cybersecurity classrooms. Okami pairs an **intentionally vulnerable CRM** (`Okami CRM`) with a **secure-by-design vulnerability reporting & triage portal** (`Blue Moon Crowd Triage`), backed by isolated MySQL/MariaDB schemas and a live auto-patching feedback loop.

> [!WARNING]
> **Intentional Vulnerabilities — Isolated Lab Use Only.**
> The Okami CRM backend contains real, exploitable security flaws including SQL injection, authentication bypass, path traversal, and remote code execution (RCE). Run this stack **only** on a machine or network you control, restrict firewall access to authorized students, and never deploy it on the public internet. See [deploy/README.md](deploy/README.md) for containment and firewall guidance.

---

## Table of Contents

- [Architecture & Lab Workflow](#architecture--lab-workflow)
- [Services, Ports & Network Topology](#services-ports--network-topology)
- [Databases & Schemas](#databases--schemas)
- [Component Breakdown](#component-breakdown)
  - [1. Okami CRM Lab (`apps/web/` + `backend/`)](#1-okami-crm-lab-appsweb--backend)
  - [2. Blue Moon Crowd Triage (`triage-portal/`)](#2-blue-moon-crowd-triage-triage-portal)
  - [3. Shared Monorepo Packages (`packages/`)](#3-shared-monorepo-packages-packages)
- [Quick Start (Docker — Recommended)](#quick-start-docker--recommended)
- [Local Development (Without Docker)](#local-development-without-docker)
- [Complete Repository Layout](#complete-repository-layout)
- [Configuration & Environment Variables](#configuration--environment-variables)
- [Auto-Fix & Classroom Operations](#auto-fix--classroom-operations)
- [Testing, Verification & CI](#testing-verification--ci)
- [Documentation Index](#documentation-index)
- [License](#license)

---

## Architecture & Lab Workflow

```mermaid
flowchart LR
  Student["Student Browser"] -->|":3000 (HTTP)"| CrmWeb["crm-web (Nginx + React SPA)"]
  CrmWeb -->|"/api -> :3001"| CrmApi["crm-api (Express — Vulnerable)"]
  CrmApi -->|"db_crm"| MySQL[("MySQL 8.4\nokami_crm\nokami_lab\nokami_triage")]

  Student -->|":3003 (HTTP)"| TriageWeb["triage-web (Nginx + React SPA)"]
  Analyst["Analyst / Admin"] -->|":3003 (HTTP)"| TriageWeb
  TriageWeb -->|"/api -> :3002"| TriageApi["triage-api (Express — Secure)"]
  TriageApi -->|"db_triage"| MySQL
  TriageApi -->|"public (PoC check)"| Drive["Google Drive Public Link Check"]
  TriageApi -->|"fixlink (X-Lab-Token)"| CrmApi
```

### The Classroom Feedback Loop

1. **Recon & Exploitation (`http://<host>:3000`):** Students get **no CRM account**: BlueMoon Groups is a fictional company and they must break in (recon on `/api/v1/public/team`, then crack the one weak staff login, `sam.rivera@okami.ai`, whose common password is chosen per deploy in `deploy/.env` as `CRM_STAFF_PASSWORD`). From there they hunt among **415 separately exploitable lab instances** (no list and no hints: they map the surface from the API spec, with 166 safe decoys mixed in; see `backend/README.md`). Give students `STUDENT_BRIEF.md`. across leads, deals, tickets, documents, analytics, AI endpoints, and authentication flows.
2. **Reporting (`http://<host>:3003`):** Students submit Markdown vulnerability reports on Blue Moon Crowd Triage (`Bluemoon CRM` program) with a **public Google Drive PoC video link** and optional screenshot attachments.
3. **Triage & Scoring:** Analysts review the queue, set statuses (`Needs more info`, `Triage in progress`, `Triaged`, `Resolved`, `Closed`, `Informative`, `Duplicate`, `Not applicable`), and mark scope (`In scope` / `Out of scope`). Accepted reports award leaderboard points and Hall of Fame placement; out-of-scope reports deduct **1 point** and trigger an automatic ban at **5 strikes** (`TRIAGE_STRIKE_LIMIT`).
4. **Live Auto-Fix:** Marking a report **Triaged** instructs `triage-api` to call `crm-api` over the internal `fixlink` network using `X-Lab-Token`, dynamically patching that vulnerability class in the live CRM so subsequent students must discover new bugs.
5. **Disclosure (`Hacktivity`):** Analysts can publish `Closed` reports so all signed-in participants can study the full write-up and remediation.

---

## Services, Ports & Network Topology

### Runtime Services (`docker-compose.yml`)

| Service      | Container Role                  | Stack                             | Internal Port | Host Port              | Docker Networks                                  | Security Posture                                                                                                                 |
| ------------ | ------------------------------- | --------------------------------- | ------------- | ---------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `crm-web`    | CRM Frontend & Reverse Proxy    | Nginx + React 19 + Vite + TS      | `80`          | `${CRM_PORT:-3000}`    | `public`, `crm_front`                            | Exposes SPA & proxies `/api` to `crm-api`                                                                                        |
| `crm-api`    | Vulnerable CRM API              | Node.js 22 + Express 5 + `mysql2` | `3001`        | Not published          | `crm_front`, `db_crm`, `fixlink`                 | **Intentionally vulnerable**; no internet, `read_only` rootfs, `cap_drop: [ALL]`, `no-new-privileges`, 768 MB / 1 CPU / 200 PIDs |
| `triage-web` | Triage Frontend & Reverse Proxy | Nginx + React 19 + Vite + TS      | `80`          | `${TRIAGE_PORT:-3003}` | `public`, `triage_front`                         | Exposes Triage SPA & proxies `/api` to `triage-api`                                                                              |
| `triage-api` | Secure Triage API               | Node.js + Express 4 + `mysql2`    | `3002`        | Not published          | `public`, `triage_front`, `db_triage`, `fixlink` | **Secure by design**; `read_only` rootfs, `cap_drop: [ALL]`, `no-new-privileges`, 512 MB / 200 PIDs                              |
| `mysql`      | Primary Relational Database     | MySQL 8.4 (`utf8mb4`)             | `3306`        | Not published          | `db_crm`, `db_triage`                            | Isolated accounts; `okami_crm` cannot access `okami_triage`                                                                      |

### Docker Networks

| Network        | Driver Scope     | Purpose                                                                                                                    |
| -------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `public`       | External bridge  | Inbound student/analyst HTTP traffic to `crm-web` & `triage-web`; outbound Google Drive PoC verification from `triage-api` |
| `crm_front`    | `internal: true` | Connects `crm-web` to `crm-api` with no external routing                                                                   |
| `triage_front` | `internal: true` | Connects `triage-web` to `triage-api` with no external routing                                                             |
| `db_crm`       | `internal: true` | Connects `crm-api` to `mysql`                                                                                              |
| `db_triage`    | `internal: true` | Connects `triage-api` to `mysql`                                                                                           |
| `fixlink`      | `internal: true` | Allows `triage-api` to trigger live bug-class patches on `crm-api`                                                         |

### Persistent Volumes (`docker-compose.yml`)

| Volume        | Mounted Path               | Contents                                               |
| ------------- | -------------------------- | ------------------------------------------------------ |
| `mysql_data`  | `/var/lib/mysql` (`mysql`) | `okami_crm`, `okami_triage`, and `okami_lab` databases |
| `crm_uploads` | `/app/uploads` (`crm-api`) | Uploaded CRM documents                                 |
| `triage_data` | `/data` (`triage-api`)     | Uploaded triage screenshots and runtime data           |

---

## Databases & Schemas

Both applications require a live MySQL-compatible server (MySQL 8.4 in Docker or private MariaDB 11 on `127.0.0.1:3307` in local development). There is no silent fallback or in-memory mode.

| Database            | Owner / User                              | Used By                                    | Purpose                                                                                                              |
| ------------------- | ----------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `okami_crm`         | `okami_crm` (Docker) / `okami` (local)    | CRM Backend (`backend/`)                   | Users, leads, companies, contacts, deals, tickets, tasks, pipelines, activities, documents, notifications, fix state |
| `okami_lab`         | `okami_labro` (read-only for SQLi)        | CRM SQLi Lab (`backend/`)                  | Copy of leads and users queried by the intentionally injectable search endpoint                                      |
| `okami_triage`      | `okami_triage` (Docker) / `okami` (local) | Triage API (`triage-portal/server/`)       | Triage users, strikes/bans, reports, comments, attachment metadata, audit logs                                       |
| `okami_triage_test` | `okami` (local test runs)                 | Triage Test Suite (`triage-portal/tests/`) | Ephemeral test database recreated before each automated test suite                                                   |

---

## Component Breakdown

### 1. Okami CRM Lab (`apps/web/` + `backend/`)

- **CRM Web Modules (`apps/web/src/features/`):**
  - `auth` — Login and self-registration (`@okami.ai` domain normalization for bare usernames such as `admin`)
  - `dashboard` — Executive KPI overview and pipeline summary
  - `leads`, `companies`, `contacts`, `deals`, `pipelines` — Full sales pipeline and deal-approval workflow
  - `tasks`, `activities`, `tickets`, `documents` — Task management, activity logs, support tickets, and file upload/download
  - `analytics`, `ai`, `marketing` — Pipeline/support analytics, CSV/data export, AI chat/query assistant, marketing views
  - `securityLab`, `settings` — Built-in security lab catalog viewer and workspace settings
- **Vulnerable Backend (`backend/`):**
  - `server.js` — Express 5 API (`:3001`) implementing the CRM endpoints and intentional vulnerability classes:
    - **SQL Injection** (error, boolean, UNION on lead search)
    - **Broken Authentication** (weak password storage/policy, login rate-limit flaws, account enumeration, weak default JWT secret)
    - **Privilege Escalation & Mass Assignment** (registration, leads, deals)
    - **Broken Access Control & IDOR** (leads, companies, contacts, tickets, deals, approval, user-lookup headers)
    - **Stored & Reflected XSS** (tickets, messages, leads, AI assistant)
    - **Prompt Injection & Data Exfiltration** (`/api/v1/ai/*`)
    - **Remote Code / Command Execution** (`/api/v1/system/*`, `/api/v1/analytics/export`)
    - **Path Traversal & Unsafe File Upload** (`/api/v1/documents/upload`, `/api/v1/documents/download`)
    - **Sensitive Data Exposure, Security Misconfiguration & Rate-Limit Bypass**
  - `crm-fix.js` — Completes CRM routes (auth/session, tasks, pipelines, documents, notifications, activities, conversion metrics)
  - `server.js` — Serves the vulnerability catalog (`GET /api/v1/public/catalog`, `GET /api/v1/bug-catalog`) and manages dynamic bug-class patching
  - `db.js` & `seed-data.js` — Database driver layer (`mysql`, `sqlite`, `mongo`) and initial seed records
  - `lab.env` — **Decoy** credentials planted specifically for the path-traversal exercise (contains no real secrets)
  - `student_exploit_suite.py` — **Instructor answer key** (Python 3 stdlib only) verifying each exploit end-to-end

### 2. Blue Moon Crowd Triage (`triage-portal/`)

- **Triage API (`triage-portal/server/`):**
  - `server.js` — Express 4 API (`:3002`) with Helmet, CORS allow-listing, bcrypt password hashing, JWT auth, server-enforced roles (`reporter`, `analyst`, `admin`), per-IP auth limits (`TRIAGE_IP_AUTH_LIMIT=600`), per-account failed login limits (`TRIAGE_LOGIN_LIMIT=10`), and per-user submission limits (`TRIAGE_SUBMIT_LIMIT=30`)
  - `triage.js` — Program management (`Bluemoon CRM`), Markdown reports, status transitions, scope & strike/ban logic, screenshot uploads (PNG/JPEG/GIF/WebP up to 4 MB; SVG blocked), Google Drive public-link verification (`POC_VERIFY`), Hacktivity feed, Leaderboard, Hall of Fame, and CRM auto-fix integration
  - `db.js` — MySQL persistence layer for `okami_triage`
- **Triage Web UI (`triage-portal/web/`):**
  - `src/features/landing/` — Public landing page and program overview
  - `src/features/auth/` — Sign-in and reporter registration
  - `src/features/triage/` — Report composer (Write/Preview Markdown), analyst triage queue, Hacktivity, Leaderboard, User Profiles, and Admin **Users** tab (promote/demote analysts, unban reporters)

### 3. Shared Monorepo Packages (`packages/`)

| Package            | Name               | Purpose                                                                          |
| ------------------ | ------------------ | -------------------------------------------------------------------------------- |
| `packages/shared/` | `@bluemoon/shared` | Shared TypeScript types (`supabase.types.ts`, `index.ts`) consumed by `apps/web` |
| `packages/ui/`     | `@bluemoon/ui`     | Shared UI exports consumed by `apps/web`                                         |

---

## Quick Start (Docker — Recommended)

Requires **Docker** with the Docker Compose plugin.

```sh
git clone https://github.com/aarushlohit/okami.git
cd okami

# Local machine only (binds to 127.0.0.1):
BIND_ADDR=127.0.0.1 deploy/up.sh

# Classroom / lab server (binds to 0.0.0.0 — configure firewall first!):
deploy/up.sh
```

On first run, `deploy/up.sh`:

1. Generates `deploy/.env` (mode `600`) with fresh random database passwords, `LAB_FIX_TOKEN`, `TRIAGE_JWT_SECRET`, and unique administrator passwords.
2. Builds all container images (`crm-api`, `crm-web`, `triage-api`, `triage-web`) and starts `mysql` (`mysql:8.4`).
3. Prints the URLs and generated administrator credentials:
   - **Blue Moon Crowd Triage:** `http://localhost:3003` (or `http://<PUBLIC_HOST>:3003`)
   - **Okami CRM Lab:** `http://localhost:3000` (or `http://<PUBLIC_HOST>:3000`)

> [!NOTE]
> No student or analyst accounts are pre-seeded. Students register themselves on both portals, and the Triage admin promotes analysts from the **Users** tab.

---

## Local Development (Without Docker)

Requires **Node.js 22+**, **pnpm 9+**, **Python 3**, and **MariaDB/MySQL** (for the private `db/start-db.sh` helper).

```sh
# 1. Start private MariaDB 11 on 127.0.0.1:3307 (generates .db/credentials.env on first run)
db/start-db.sh

# 2. Start Okami CRM API on :3001
./start-lab.sh

# 3. In a new terminal: install workspace dependencies and start CRM web on :3000
pnpm install
pnpm run dev

# 4. In a new terminal: start Blue Moon Crowd Triage (API :3002 + web :3003)
triage-portal/start.sh
```

To use an external MySQL/MariaDB server instead of `db/start-db.sh`, provision schemas using `db/init.sql` and set `SKIP_DB_START=1` along with `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, and `MYSQL_PASSWORD` (see [db/README.md](db/README.md)).

---

## Complete Repository Layout

| Path                                                                       | Label / Role                          | Description                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/`                                                                | **CRM Web App**                       | React 19 + TypeScript + Vite SPA, `nginx.conf`, `Dockerfile`, and `public/assets/`                                                                                                                                  |
| `packages/shared/`                                                         | **Shared Types (`@bluemoon/shared`)** | Shared TypeScript interfaces and schema types                                                                                                                                                                       |
| `packages/ui/`                                                             | **Shared UI (`@bluemoon/ui`)**        | Shared UI primitives for the pnpm workspace                                                                                                                                                                         |
| `backend/`                                                                 | **CRM API & Exploit Lab**             | Vulnerable Express 5 server (`server.js`, `crm-fix.js`, `db.js`, `seed-data.js`), decoy `lab.env`, `Dockerfile`, and `student_exploit_suite.py`                                                  |
| `triage-portal/server/`                                                    | **Triage API**                        | Secure Express 4 server (`server.js`, `triage.js`, `db.js`), `Dockerfile`                                                                                                                                           |
| `triage-portal/web/`                                                       | **Triage Web App**                    | React 19 + TypeScript + Vite SPA, `nginx.conf`, `Dockerfile`                                                                                                                                                        |
| `triage-portal/tests/`                                                     | **Triage & Launch Tests**             | Python/Node test suites (`run_suite.sh`, `test_triage.py`, `e2e_triage.py`, `test_poc_attach.py`, `test_strikes.py`, `test_workflow.py`, `test_poc_verify.cjs`, `launch_check.py`, `load_class.py`, `bootstrap.py`) |
| `triage-portal/start.sh`                                                   | **Triage Dev Launcher**               | Starts private MariaDB, `triage-portal/server`, and `triage-portal/web`                                                                                                                                             |
| `db/`                                                                      | **Database Provisioning**             | `start-db.sh`, `stop-db.sh`, `reset-db.sh`, `init.sql`, `init-docker.sh`, `import-sqlite.cjs`, and `db/README.md`                                                                                                   |
| `deploy/`                                                                  | **Docker Operations**                 | `up.sh` (secret generation + compose launch), `backup.sh` (DB dump + triage attachments), and `deploy/README.md`                                                                                                    |
| `assets/`                                                                  | **Visual Assets**                     | Source dashboard, emblem, and UI background imagery                                                                                                                                                                 |
| `.github/`                                                                 | **GitHub CI & Templates**             | CI workflow (`workflows/ci.yml`), `PULL_REQUEST_TEMPLATE.md`, and `ISSUE_TEMPLATE/`                                                                                                                                 |
| `docker-compose.yml`                                                       | **Full Stack Orchestration**          | Defines `mysql`, `crm-api`, `crm-web`, `triage-api`, `triage-web`, internal networks, and resource caps                                                                                                             |
| `start-lab.sh`                                                             | **Root CRM Launcher**                 | Delegates to `deploy/up.sh` if Docker is available, otherwise starts local MariaDB + `backend/server.js`                                                                                                            |
| `package.json` & `pnpm-workspace.yaml`                                     | **Monorepo Root**                     | Root scripts (`dev`, `build`, `typecheck`, `lint`, `format`, `format:fix`) for `apps/web` and `packages/*`                                                                                                          |
| `eslint.config.js`, `tsconfig.base.json`, `.prettierrc`, `.prettierignore` | **Tooling Config**                    | Shared lint, TypeScript, and Prettier formatting rules (ignores standalone `backend/`, `triage-portal/`, `db/`, `deploy/`)                                                                                          |
| `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`                     | **Open-Source Governance**            | Contribution workflow, vulnerability disclosure policy, and community standards                                                                                                                                     |
| `LICENSE`                                                                  | **License**                           | MIT License (for authorized education and testing only)                                                                                                                                                             |

---

## Configuration & Environment Variables

### Docker Deployment (`deploy/.env` — generated by `deploy/up.sh`)

| Variable                                                   | Default / Generated             | Purpose                                                                          |
| ---------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------- |
| `BIND_ADDR`                                                | `0.0.0.0`                       | Host bind address (`127.0.0.1` for localhost-only trials)                        |
| `CRM_PORT` / `TRIAGE_PORT`                                 | `3000` / `3003`                 | Published host ports for CRM web and Triage web                                  |
| `PUBLIC_HOST`                                              | Auto-detected IP                | Hostname/IP used in printed URLs and `ALLOWED_ORIGINS`                           |
| `MYSQL_ROOT_PASSWORD`                                      | Random (48 hex)                 | MySQL root credential                                                            |
| `CRM_DB_PASSWORD`, `TRIAGE_DB_PASSWORD`, `LAB_RO_PASSWORD` | Random (48 hex)                 | Least-privilege credentials for `okami_crm`, `okami_triage`, and `okami_labro`   |
| `LAB_FIX_TOKEN`                                            | Random (48 hex)                 | Shared `X-Lab-Token` secret authorizing Triage-to-CRM auto-fixes                 |
| `TRIAGE_JWT_SECRET`                                        | Random (96 hex)                 | Signing secret for Triage Portal JWTs                                            |
| `TRIAGE_ADMIN_USERNAME` / `TRIAGE_ADMIN_PASSWORD`          | `admin` / Random                | Initial Triage administrator created on first boot                               |
| `CRM_ADMIN_EMAIL` / `CRM_ADMIN_PASSWORD`                   | `admin@okami.ai` / Random       | Initial CRM administrator created on first boot                                  |
| `CRM_RATE_LIMIT`                                           | `1500` (Docker) / `200` (local) | CRM requests per 15 minutes per client key (deliberately bypassable in lab)      |
| `POC_VERIFY`                                               | `on`                            | Set `off` on offline networks to skip live Google Drive public-link verification |
| `TRUST_PROXY`                                              | `1`                             | Trusted proxy hops behind `nginx` for client IP extraction                       |

### Additional Service Variables

- **CRM Backend (`backend/`):** `PORT` (`3001`), `DB_DRIVER` (`mysql` | `sqlite` | `mongo`), `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_SSL`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` (`okami_crm`), `MYSQL_LAB_DATABASE` (`okami_lab`), `ALLOWED_ORIGINS`, `JWT_SECRET` (intentionally left unset in Docker to preserve the weak-JWT lab exercise).
- **Triage API (`triage-portal/server/`):** `PORT` (`3002`), `TRIAGE_DATA_DIR`, `TRIAGE_ATTACH_DIR`, `CRM_URL` (`http://crm-api:3001` in Docker), `CRM_API_PUBLIC_URL`, `CRM_WEB_PUBLIC_URL`, `TRIAGE_STRIKE_LIMIT` (`5`), `TRIAGE_IP_AUTH_LIMIT` (`600`), `TRIAGE_LOGIN_LIMIT` (`10`), `TRIAGE_SUBMIT_LIMIT` (`30`).

---

## Auto-Fix & Classroom Operations

### Auto-Fix Endpoints (CRM API)

| Endpoint                         | Auth                           | Purpose                                      |
| -------------------------------- | ------------------------------ | -------------------------------------------- |
| `GET /api/v1/fixes`              | Authenticated CRM user         | Lists currently patched bug classes          |
| `POST /api/v1/admin/fixes/apply` | `X-Lab-Token` only | Patches a target vulnerability class         |
| `POST /api/v1/admin/fixes/reset` | `X-Lab-Token` only | Restores all intentional CRM vulnerabilities |

Supported auto-fix classes: **SQL injection**, **command injection** (including `eval` and shell), **XSS**, **path traversal**, **broken access control**, **IDOR**, **secrets exposure**, **mass assignment**, and **security misconfiguration**. (Classes without a matching CRM flaw—such as SSRF, deserialization, or broken crypto—report `"no automatic fix"`.)

### Common Docker Operations

```sh
# Check container health & status
docker compose --env-file deploy/.env ps

# Follow service logs (triage-api, crm-api, mysql, crm-web, triage-web)
docker compose --env-file deploy/.env logs -f triage-api

# Back up all databases + triage screenshots into backups/<timestamp>/
deploy/backup.sh

# Reset all auto-fixed CRM vulnerabilities back to exploitable state
docker compose --env-file deploy/.env exec crm-api sh -c \
  'curl -s -X POST localhost:3001/api/v1/admin/fixes/reset -H "X-Lab-Token: $LAB_FIX_TOKEN"'

# Rebuild after pulling updates
docker compose --env-file deploy/.env up -d --build

# Stop stack (preserves volumes) or wipe all data (-v)
docker compose --env-file deploy/.env down
```

---

## Testing, Verification & CI

### Monorepo Workspace Checks (CI Pipeline: `.github/workflows/ci.yml`)

```sh
pnpm run format      # Prettier check across apps/web, packages/*, and root files
pnpm run typecheck   # Build shared packages + run tsc --noEmit across workspace
pnpm run build       # Build @bluemoon/shared, @bluemoon/ui, and @bluemoon/web
pnpm run lint        # ESLint check
```

### Triage Portal Test Suites (`triage-portal/tests/`)

```sh
# Automated API suite against an isolated okami_triage_test database (requires db/start-db.sh)
triage-portal/tests/run_suite.sh

# Individual suites (run with Triage API running)
python3 triage-portal/tests/test_triage.py        # Auth, roles, reports, triage decisions
python3 triage-portal/tests/e2e_triage.py         # End-to-end reporter and analyst flow
python3 triage-portal/tests/test_poc_attach.py    # Screenshot attachments (run API with POC_VERIFY=off)
python3 triage-portal/tests/test_strikes.py       # Out-of-scope strikes, bans, and admin unban
python3 triage-portal/tests/test_workflow.py      # Triage-to-CRM auto-fix integration (needs CRM on :3001)
node triage-portal/tests/test_poc_verify.cjs      # Google Drive URL validation rules
```

### Deployment Smoke & Load Verification

```sh
# Full deployment check (~95 assertions) and 60-student single-IP classroom simulation
POC_TEST_LINK='https://drive.google.com/file/d/<id>/view?usp=sharing' python3 triage-portal/tests/launch_check.py
POC_TEST_LINK='https://drive.google.com/file/d/<id>/view?usp=sharing' N=60 python3 triage-portal/tests/load_class.py
```

### CRM Lab Exploit Suite (Instructor Answer Key)

```sh
python3 backend/student_exploit_suite.py                 # Targets http://localhost:3001
python3 backend/student_exploit_suite.py http://host:3001
python3 backend/student_exploit_suite.py --destructive   # Includes admin reseed check
```

---

## Documentation Index

- **[backend/README.md](backend/README.md)** — Okami CRM lab guide, vulnerability classes, account rules, and exploit suite usage
- **[triage-portal/README.md](triage-portal/README.md)** — Blue Moon Crowd Triage workflow, attachments, strikes/bans, and test suites
- **[deploy/README.md](deploy/README.md)** — Server deployment, firewall rules (`ufw` / `DOCKER-USER`), containment model, backups, and operations
- **[db/README.md](db/README.md)** — MySQL/MariaDB setup, generated secrets, SQLite migration, and driver options
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — Contribution guide, design boundaries, and local check workflow
- **[SECURITY.md](SECURITY.md)** — Intentional lab scope vs. private vulnerability disclosure policy
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** — Community standards and responsible use

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request. To report a real security issue in the Triage Portal or container isolation, see [SECURITY.md](SECURITY.md).

---

## License

MIT License — see [LICENSE](LICENSE). Provided strictly for **authorized cybersecurity education and isolated laboratory testing**.
