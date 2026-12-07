#!/bin/bash
# Starts a private MariaDB (MySQL-compatible) server for the Okami lab.
#   host 127.0.0.1  port 3307  (the system MariaDB, if any, is left alone)
# Data lives in .db/ at the repo root. Needs no sudo and no Docker.
# First run initialises the data directory and creates the databases and users.
set -e
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_HOME="${OKAMI_DB_HOME:-$ROOT/.db}"
DATA="$DB_HOME/data"
SOCK="$DB_HOME/mariadb.sock"
PIDF="$DB_HOME/mariadb.pid"
LOG="$DB_HOME/mariadb.log"
PORT="${OKAMI_DB_PORT:-3307}"
APP_PW="${OKAMI_DB_PASSWORD:-okami_lab_pw}"
RO_PW="${OKAMI_DB_RO_PASSWORD:-okami_labro_pw}"
mkdir -p "$DB_HOME"

if [ ! -d "$DATA/mysql" ]; then
  echo "[db] initialising a new MariaDB data directory in $DATA"
  mariadb-install-db --no-defaults --datadir="$DATA" --auth-root-authentication-method=socket \
    --auth-root-socket-user="$(id -un)" --skip-test-db >"$DB_HOME/install.log" 2>&1 \
    || { echo "[db] initialisation failed, see $DB_HOME/install.log"; exit 1; }
fi

if [ -S "$SOCK" ] && mariadb --no-defaults --socket="$SOCK" -u"$(id -un)" -e "select 1" >/dev/null 2>&1; then
  echo "[db] already running on 127.0.0.1:$PORT"
else
  rm -f "$SOCK" "$PIDF"
  nohup mariadbd --no-defaults --datadir="$DATA" --socket="$SOCK" --pid-file="$PIDF" \
    --port="$PORT" --bind-address=127.0.0.1 --log-error="$LOG" \
    --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci \
    --innodb-buffer-pool-size=64M --max-connections=100 >/dev/null 2>&1 &
  for i in $(seq 1 60); do
    mariadb --no-defaults --socket="$SOCK" -u"$(id -un)" -e "select 1" >/dev/null 2>&1 && break
    sleep 0.5
    [ "$i" = 60 ] && { echo "[db] did not start, see $LOG"; exit 1; }
  done
  echo "[db] MariaDB $(mariadbd --version | awk '{print $3}') running on 127.0.0.1:$PORT"
fi

# Idempotent provisioning (runs as the OS user over the unix socket).
mariadb --no-defaults --socket="$SOCK" -u"$(id -un)" <<SQL
CREATE DATABASE IF NOT EXISTS okami_crm    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_triage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_lab    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'okami'@'127.0.0.1' IDENTIFIED BY '$APP_PW';
CREATE USER IF NOT EXISTS 'okami'@'localhost' IDENTIFIED BY '$APP_PW';
GRANT ALL PRIVILEGES ON \`okami\_%\`.* TO 'okami'@'127.0.0.1';
GRANT ALL PRIVILEGES ON \`okami\_%\`.* TO 'okami'@'localhost';
-- The SQL-injection lab queries through a read-only account that can only see okami_lab.
CREATE USER IF NOT EXISTS 'okami_labro'@'127.0.0.1' IDENTIFIED BY '$RO_PW';
CREATE USER IF NOT EXISTS 'okami_labro'@'localhost' IDENTIFIED BY '$RO_PW';
GRANT SELECT ON okami_lab.* TO 'okami_labro'@'127.0.0.1';
GRANT SELECT ON okami_lab.* TO 'okami_labro'@'localhost';
FLUSH PRIVILEGES;
SQL
echo "[db] ready: databases okami_crm, okami_triage, okami_lab  (user okami on 127.0.0.1:$PORT)"
