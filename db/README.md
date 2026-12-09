# Database

Both apps store everything in a real **MySQL-compatible** server. There is no in-memory mode and no
silent fallback: if the database cannot be reached the service refuses to start.

| Database | Used by | Contents |
|---|---|---|
| `okami_crm` | CRM backend | users, leads, deals, tickets, tasks, fixes ... |
| `okami_triage` | triage site | reports, comments, users, audit log, attachments metadata |
| `okami_lab` | SQL-injection lab | a copy of leads and users that the injectable search queries |

Each collection is a table of `(id, doc)` where `doc` is the record as JSON. Triage images are files under
`triage-portal/server/data/attachments/` (their metadata is in MySQL).

## Quick start (no sudo, no Docker)

```sh
db/start-db.sh     # private MariaDB 11 on 127.0.0.1:3307, data in .db/, creates databases + users
db/stop-db.sh      # stop it (data is kept)
```

`triage-portal/start.sh` and `start-lab.sh` run `db/start-db.sh` for you.
**No password is hardcoded.** The first `db/start-db.sh` generates random secrets into `.db/credentials.env`
(mode 600, git-ignored): the database passwords, the shared auto-fix token and the two first-start administrator
passwords. The launch scripts load that file. The apps refuse to start without `MYSQL_PASSWORD`.

```
MYSQL_HOST=127.0.0.1  MYSQL_PORT=3307  MYSQL_USER=okami  MYSQL_PASSWORD=<generated>
MYSQL_DATABASE=okami_crm   (CRM)   |   okami_triage   (triage)
LAB_RO_USER=okami_labro  LAB_RO_PASSWORD=<generated>    (read-only account for the injection lab)
```

To rotate everything, stop the apps, delete `.db/credentials.env` and run `db/start-db.sh` again (the accounts are
re-keyed). To choose your own, set `OKAMI_DB_PASSWORD` / `OKAMI_DB_RO_PASSWORD` before the first run.

## Use another MySQL or MariaDB server

Create the databases and accounts with `db/init.sql` (as an admin) after replacing its two `__..._PASSWORD__` placeholders with strong random passwords, then point the apps at it with `MYSQL_*`:

```sh
sed -e "s/__APP_PASSWORD__/$(openssl rand -hex 16)/" -e "s/__RO_PASSWORD__/$(openssl rand -hex 16)/" db/init.sql > /tmp/init.sql   # note the two passwords
mysql -u root -p < /tmp/init.sql
MYSQL_HOST=db.example MYSQL_PORT=3306 node backend/server.js
```

Set `SKIP_DB_START=1` so the launch scripts don't start the private server.

## Docker (the deployment)

`docker-compose.yml` at the repo root runs everything with a `mysql:8.4` container; `db/init-docker.sh` creates the databases and three separate accounts (CRM, triage, read-only lab). Use `deploy/up.sh`; see `deploy/README.md`. Verified by running it: all four images build, the stack starts healthy, both apps use MySQL 8.4 over TLS, data survives `down` and `up`, and the full test suites pass against it.

## Tests

`triage-portal/tests/run_suite.sh` recreates `okami_triage_test` before each suite. `db/reset-db.sh <name>` drops and
recreates any `okami_*` database.

## Moving old data

`MYSQL_DATABASE=okami_triage node db/import-sqlite.cjs <old.db>` copies the tables of an earlier SQLite file into MySQL.

## Other drivers

The CRM can still be started with `DB_DRIVER=sqlite` or `DB_DRIVER=mongo` (chosen explicitly, never as a fallback).
The triage site is MySQL only. PostgreSQL is not wired in.
