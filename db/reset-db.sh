#!/bin/bash
# Drops and recreates one database, for test runs.   usage: db/reset-db.sh okami_triage_test
# Only names starting with okami_ are allowed.
set -e
NAME="${1:?usage: reset-db.sh <okami_database_name>}"
[[ "$NAME" =~ ^okami_[a-z0-9_]{1,40}$ ]] || { echo "database name must match okami_[a-z0-9_]+"; exit 1; }
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_HOME="${OKAMI_DB_HOME:-$ROOT/.db}"
mariadb --no-defaults --socket="$DB_HOME/mariadb.sock" -u"$(id -un)" -e "DROP DATABASE IF EXISTS \`$NAME\`; CREATE DATABASE \`$NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
