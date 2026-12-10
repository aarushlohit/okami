#!/bin/bash
# Runs once, when the MySQL container first initialises its data volume.
# Creates the databases and three separate accounts. Passwords come from the environment.
set -e
esc() { printf '%s' "$1" | sed "s/\\\\/\\\\\\\\/g; s/'/''/g"; }
CRM_PW="$(esc "$CRM_DB_PASSWORD")"; TRI_PW="$(esc "$TRIAGE_DB_PASSWORD")"; RO_PW="$(esc "$LAB_RO_PASSWORD")"
mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS okami_crm    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_triage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_lab    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- The CRM is intentionally vulnerable, so its account cannot see the triage database.
CREATE USER IF NOT EXISTS 'okami_crm'@'%'    IDENTIFIED BY '${CRM_PW}';
CREATE USER IF NOT EXISTS 'okami_triage'@'%' IDENTIFIED BY '${TRI_PW}';
CREATE USER IF NOT EXISTS 'okami_labro'@'%'  IDENTIFIED BY '${RO_PW}';
-- Least privilege: the apps only create their own tables (IF NOT EXISTS) and read/write rows. No DROP/ALTER/GRANT.
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX ON okami_crm.*    TO 'okami_crm'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX ON okami_lab.*    TO 'okami_crm'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX ON okami_triage.* TO 'okami_triage'@'%';
GRANT SELECT ON okami_lab.* TO 'okami_labro'@'%';
FLUSH PRIVILEGES;
SQL
