-- Provisioning for your own MySQL/MariaDB server. Replace __APP_PASSWORD__ and __RO_PASSWORD__ with
-- strong random passwords first (see db/README.md); the file ships with no usable password.
-- Provisioning for the Okami lab databases (used by the Docker stacks; the private
-- MariaDB from db/start-db.sh creates the same things). Runs once, as MySQL root.
CREATE DATABASE IF NOT EXISTS okami_crm    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_triage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_lab    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'okami'@'%' IDENTIFIED BY '__APP_PASSWORD__';
GRANT ALL PRIVILEGES ON `okami\_%`.* TO 'okami'@'%';
-- The SQL-injection lab queries through a read-only account that only sees okami_lab.
CREATE USER IF NOT EXISTS 'okami_labro'@'%' IDENTIFIED BY '__RO_PASSWORD__';
GRANT SELECT ON okami_lab.* TO 'okami_labro'@'%';
FLUSH PRIVILEGES;
