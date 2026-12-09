## Summary

<!-- Describe what this PR changes and why. -->

## Component Affected

- [ ] Okami CRM Lab (`apps/web/`, `backend/`)
- [ ] Blue Moon Crowd Triage (`triage-portal/`)
- [ ] Shared Packages (`packages/shared/`, `packages/ui/`)
- [ ] Database / Deployment (`db/`, `deploy/`, `docker-compose.yml`)
- [ ] Documentation / CI

## Checklist

- [ ] I have read [CONTRIBUTING.md](CONTRIBUTING.md)
- [ ] Workspace checks pass (`pnpm run format`, `pnpm run typecheck`, `pnpm run build`)
- [ ] Relevant tests pass (e.g., `triage-portal/tests/run_suite.sh`, `backend/student_exploit_suite.py`)
- [ ] No secrets, `.env` files, or hardcoded credentials are included
- [ ] Intentional vulnerabilities are confined strictly to the CRM lab (`backend/`, `apps/web/`), not `triage-portal/`
