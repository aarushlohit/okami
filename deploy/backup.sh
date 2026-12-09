#!/bin/bash
# Backs up the databases and the triage screenshots into backups/<timestamp>/.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
OUT="backups/$(date +%Y%m%d-%H%M%S)"; mkdir -p "$OUT"
C="docker compose --env-file deploy/.env"
$C exec -T mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --databases okami_crm okami_triage okami_lab' > "$OUT/databases.sql"
# Read the screenshots from the running container, so this works whatever the project folder is called.
$C exec -T triage-api tar czf - -C /data . > "$OUT/triage-data.tgz"
[ "$(stat -c %s "$OUT/databases.sql")" -gt 1000 ] || { echo "database dump looks empty, backup failed"; exit 1; }
chmod 600 "$OUT"/*
echo "Backup written to $OUT"
echo "Restore the databases with:  docker compose --env-file deploy/.env exec -T mysql sh -c 'mysql -uroot -p\"\$MYSQL_ROOT_PASSWORD\"' < $OUT/databases.sql"
