#!/bin/bash
# Backs up the databases and the triage screenshots into backups/<timestamp>/.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
OUT="backups/$(date +%Y%m%d-%H%M%S)"; mkdir -p "$OUT"
C="docker compose --env-file deploy/.env"
$C exec -T mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --databases okami_crm okami_triage okami_lab' > "$OUT/databases.sql"
docker run --rm -v okami_triage_data:/data:ro -v "$PWD/$OUT":/out alpine tar czf /out/triage-data.tgz -C /data .
chmod 600 "$OUT"/*
echo "Backup written to $OUT"
echo "Restore the databases with:  docker compose --env-file deploy/.env exec -T mysql sh -c 'mysql -uroot -p\"\$MYSQL_ROOT_PASSWORD\"' < $OUT/databases.sql"
