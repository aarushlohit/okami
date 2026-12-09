# Okami

A hands-on web security lab for students. It has two parts, run together:

| Part                                          | What it is                                                                                                                                    | Port               |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Okami CRM lab** (`backend/`, `apps/web/`)   | A working CRM (leads, companies, contacts, deals, tickets, analytics, an AI assistant) that is **vulnerable on purpose**. Students attack it. | web 3000, API 3001 |
| **Blue Moon Crowd Triage** (`triage-portal/`) | A bug-bounty style reporting site, **secure by design**. Students file reports, analysts triage them, points go on a leaderboard.             | web 3003, API 3002 |

The loop: a student finds a bug in the CRM, reports it on the triage site with a PoC video, and an analyst triages it. When the
analyst marks it **Triaged**, the triage site can patch that bug in the live CRM, so the next student has to find something else.

> **Warning.** The CRM contains real, exploitable vulnerabilities, including remote code execution. Run it only on a machine
> or network you control, and never expose it to the internet. See [deploy/README.md](deploy/README.md) for containment.

## Quick start (Docker)

You need only Docker with the compose plugin.

```sh
git clone https://github.com/aarushlohit/okami.git
cd okami
BIND_ADDR=127.0.0.1 deploy/up.sh     # local only; drop BIND_ADDR on a lab server
```

The first run creates `deploy/.env` with random secrets, builds the images, starts MySQL, the CRM and the triage site,
and prints the links and the generated triage admin and analyst passwords.

- Triage site: `http://localhost:3003`
- CRM lab: `http://localhost:3000`

Server setup, firewall, backups and updates are covered in [deploy/README.md](deploy/README.md).

## Development (without Docker)

Needs Node.js 22, pnpm, Python 3 and MariaDB or MySQL.

```sh
db/start-db.sh               # private MariaDB on 127.0.0.1:3307 (see db/README.md)
./start-lab.sh               # CRM API on :3001
pnpm install && pnpm run dev # CRM web on :3000
triage-portal/start.sh       # triage API :3002 and web :3003
```

## Repository layout

```
apps/web/          CRM web app (React, TypeScript, Vite)
backend/           CRM API (Express), the vulnerable part, plus the student exploit suite
packages/          shared types and UI used by apps/web
triage-portal/     Blue Moon Crowd Triage: server/, web/, tests/
db/                MariaDB/MySQL schema and helper scripts
deploy/            Docker deployment: up.sh, backup.sh
docker-compose.yml the whole stack
```

## Documentation

- [backend/README.md](backend/README.md): the CRM lab, its vulnerability classes and the exploit suite
- [triage-portal/README.md](triage-portal/README.md): the triage site, workflow, accounts and API tests
- [deploy/README.md](deploy/README.md): running it on a server for a class
- [db/README.md](db/README.md): the database

## License

MIT, see [LICENSE](LICENSE). For education and authorised testing only.
