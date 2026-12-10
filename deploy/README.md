# Deploying on a server (Docker only, IP address, a few students)

Everything runs in containers: MySQL, the CRM lab (API and web) and the Blue Moon triage site (API and web).
The server needs **only Docker with the compose plugin**. No domain, no TLS proxy, no Node or MySQL installed on the host.

## 1. Deploy

```sh
git clone <your repo> okami && cd okami
deploy/up.sh
```

The first run writes `deploy/.env` with fresh random secrets (mode 600), builds the images and starts the stack.
It prints the two links and the generated triage **admin** and **analyst** passwords:

| Site | Address |
|---|---|
| Triage (secure, where students report) | `http://<server-ip>:3003` |
| CRM lab (intentionally vulnerable, what they attack) | `http://<server-ip>:3000` |

Keep `deploy/.env`. It holds the database passwords. Students register themselves on the triage site only. The CRM has no signup: they must hack in (see the main README); do not give them any CRM login.

## 2. Firewall: do this, it matters

The CRM is vulnerable on purpose, including code execution, and the sites speak plain HTTP.
So reach them only from your students' addresses.

- **Cloud server:** in the provider's security group / firewall allow TCP **3000 and 3003** only from your students' IPs
  (or your school's range), plus SSH from you. This is the easiest way and Docker cannot bypass it.
- **Own server with ufw:** note that Docker publishes ports around ufw, so a ufw "allow" or "deny" rule on 3000/3003 is
  **not** reliable. Use the provider firewall, or add rules to the `DOCKER-USER` chain.
- To keep a site private to the server itself, set `BIND_ADDR=127.0.0.1` in `deploy/.env` and use an SSH tunnel.

Because there is no HTTPS, passwords cross the network in clear text. That is acceptable for a closed lab on a school
network; do not reuse real passwords on it.

## 3. How the CRM is contained

- Its containers sit on **internal Docker networks with no internet access**, so a student who gets code execution in
  the CRM cannot attack anything outside, nor download tools.
- Unprivileged user, read-only filesystem, all capabilities dropped, CPU, memory and process limits.
- The CRM's database account sees only its own database and the injection-lab copy. **It cannot read the triage data**,
  even though both use the same MySQL server. The lab's injectable query runs through a separate read-only account.
- Only the two web ports are published. The APIs and MySQL are not reachable from outside.

## 4. Local trial on your own machine

`BIND_ADDR=127.0.0.1 deploy/up.sh` keeps both sites private to the machine. Stop the development servers first
(`triage-portal/start.sh` uses the same port 3003).

## 5. Everyday commands

```sh
docker compose --env-file deploy/.env ps                    # status
docker compose --env-file deploy/.env logs -f triage-api    # logs (crm-api, mysql, ...)
docker compose --env-file deploy/.env up -d --build         # update after pulling new code
docker compose --env-file deploy/.env down                  # stop (data is kept in volumes)
deploy/backup.sh                                            # databases + screenshots into backups/
```

Put the lab back to its vulnerable state (undo every auto-fix the triage site applied):

```sh
docker compose --env-file deploy/.env exec crm-api sh -c \
  'curl -s -X POST localhost:3001/api/v1/admin/fixes/reset -H "X-Lab-Token: $LAB_FIX_TOKEN"'
```

Start from nothing (deletes ALL data, accounts and reports): `docker compose --env-file deploy/.env down -v`.

## 6. Settings (`deploy/.env`)

| Variable | Meaning |
|---|---|
| `BIND_ADDR` | `0.0.0.0` (reachable on the server IP) or `127.0.0.1` (this machine only) |
| `CRM_PORT`, `TRIAGE_PORT` | published ports (3000, 3003) |
| `PUBLIC_HOST` | the server IP students use (detected on first run; edit if wrong) |
| `TRIAGE_ADMIN_USERNAME`, `TRIAGE_ADMIN_PASSWORD` | generated; the triage administrator, created only when the triage database is first created |
| `CRM_ADMIN_EMAIL`, `CRM_ADMIN_PASSWORD` | generated; the CRM lab administrator. No student or analyst accounts exist: students sign up, and the triage admin promotes analysts |
| `CRM_RATE_LIMIT` | CRM requests per 15 minutes per client address (default 1500). The lab's rate-limit exercise deliberately exhausts it, which blocks everyone behind the same address for up to 15 minutes: run that exercise when the class is not busy, or `docker compose restart crm-api` to clear it |
| `POC_VERIFY` | `on` checks that students' Google Drive PoC links are public; `off` skips the check |

Note: the triage site needs outbound internet only to check Drive links; it is the only app container with it.
