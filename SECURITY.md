# Security Policy

## Scope: Intentional vs. Real Vulnerabilities

Okami consists of two distinct applications with opposite security models:

| Component                  | Path                                   | Security Model                                                                                                      |
| -------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Okami CRM Lab**          | `backend/`, `apps/web/`                | **Intentionally vulnerable** for cybersecurity education (SQLi, XSS, RCE, path traversal, broken auth, IDOR, etc.). |
| **Blue Moon Crowd Triage** | `triage-portal/`                       | **Secure by design.**                                                                                               |
| **Deployment & Database**  | `deploy/`, `db/`, `docker-compose.yml` | **Secure containment & isolation** for lab hosting.                                                                 |

### Do Not Report Intentional Lab Bugs as Security Advisories

Vulnerabilities inside the Okami CRM Lab (`backend/`, `apps/web/`) are intentional training exercises. Please do **not** open security advisories for those deliberate flaws unless they allow escaping container isolation (`docker-compose.yml`) or compromising the host.

---

## Reporting a Real Vulnerability

If you discover a **real security vulnerability** in:

- `triage-portal/` (authentication, authorization, XSS/CSRF, file upload handling, SSRF, SQLi, rate-limit bypasses)
- `docker-compose.yml`, `deploy/`, or `db/` (container escape, network isolation bypass, privilege escalation, credential leakage)

Please **do not** disclose it in a public GitHub issue. Instead:

1. Use **GitHub Private Vulnerability Reporting** (Security -> Advisories -> _Report a vulnerability_) on this repository, or contact the maintainer directly.
2. Include a clear description, affected component/file paths, reproduction steps or PoC, and potential impact.
3. Allow reasonable time for triage and remediation before public disclosure.

---

## Safe Deployment Reminder

Always run Okami in an isolated environment and restrict host firewall rules on ports `3000` and `3003` to authorized lab participants only. See [deploy/README.md](deploy/README.md) for details.
