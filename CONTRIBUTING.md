# Contributing to Okami

Thank you for your interest in contributing to **Okami**! Okami is an open-source cybersecurity education project combining an intentionally vulnerable CRM lab (`backend/`, `apps/web/`) with a secure-by-design crowd triage portal (`triage-portal/`).

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Core Design Boundary

Before making any change, please keep the central architectural rule of Okami in mind:

- **`backend/` and `apps/web/` (Okami CRM Lab):** Intentionally vulnerable for classroom training. New vulnerabilities or fixes must preserve the auto-fix toggle system (`FIX_CATALOG` in `backend/server.js`, `POST /api/v1/admin/fixes/apply`, `POST /api/v1/admin/fixes/reset`) and remain verifiable via `backend/student_exploit_suite.py`.
- **`triage-portal/` (Blue Moon Crowd Triage):** **Secure by design.** Never introduce intentional vulnerabilities, hardcoded credentials, raw HTML rendering, or unauthenticated admin endpoints here.
- **No Hardcoded Secrets or Accounts:** Never commit `.env`, `deploy/.env`, `.db/credentials.env`, private keys, or hardcoded user passwords.

---

## Getting Started

1. **Fork and clone** the repository:

   ```sh
   git clone https://github.com/<your-username>/okami.git
   cd okami
   ```

2. **Create a feature or fix branch** from `main`:

   ```sh
   git checkout -b feat/your-change
   ```

3. **Set up your local environment:**

   - **Full stack with Docker:**

     ```sh
     BIND_ADDR=127.0.0.1 deploy/up.sh
     ```

   - **Local development (Node.js 22+, pnpm 9+, Python 3, MariaDB/MySQL):**

     ```sh
     db/start-db.sh
     ./start-lab.sh
     pnpm install && pnpm run dev
     triage-portal/start.sh
     ```

---

## Code Style & Quality Checks

The CI pipeline (`.github/workflows/ci.yml`) enforces formatting, typechecking, and workspace builds on every pull request to `main`.

Run these checks locally before opening a PR:

```sh
# Monorepo checks (apps/web, packages/shared, packages/ui, and root docs)
pnpm run format      # Prettier check
pnpm run typecheck   # Build shared packages + tsc --noEmit
pnpm run build       # Build @bluemoon/shared, @bluemoon/ui, and @bluemoon/web
pnpm run lint        # ESLint check
```

To auto-format workspace and Markdown files:

```sh
pnpm run format:fix
```

### Running Tests

- **Triage Portal API & E2E Tests** (requires `db/start-db.sh`):

  ```sh
  triage-portal/tests/run_suite.sh
  ```

- **Triage-to-CRM Auto-Fix Integration** (requires both CRM `:3001` and Triage `:3002` running):

  ```sh
  python3 triage-portal/tests/test_workflow.py
  ```

- **CRM Exploit Verification** (requires CRM `:3001` running):

  ```sh
  python3 backend/student_exploit_suite.py
  ```

---

## Commit & Pull Request Guidelines

- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Keep pull requests focused on a single feature, bug fix, or documentation improvement.
- Update relevant documentation (`README.md`, `backend/README.md`, `triage-portal/README.md`, `deploy/README.md`, or `db/README.md`) when changing ports, environment variables, scripts, or workflows.
- Verify that `git status` does not include untracked local secrets, `.db/` data, or `backups/`.

---

## License

By contributing to Okami, you agree that your contributions will be licensed under the [MIT License](LICENSE).
