#!/bin/bash
# Stops the private Okami MariaDB (data is kept).
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_HOME="${OKAMI_DB_HOME:-$ROOT/.db}"
if [ -S "$DB_HOME/mariadb.sock" ]; then
  mariadb-admin --no-defaults --socket="$DB_HOME/mariadb.sock" -u"$(id -un)" shutdown && echo "[db] stopped"
else
  echo "[db] not running"
fi
