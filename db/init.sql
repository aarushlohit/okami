-- Provisioning for the Okami lab databases (used by the Docker stacks; the private
-- MariaDB from db/start-db.sh creates the same things). Runs once, as MySQL root.
CREATE DATABASE IF NOT EXISTS okami_crm    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_triage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS okami_lab    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'okami'@'%' IDENTIFIED BY 'okami_lab_pw';
GRANT ALL PRIVILEGES ON `okami\_%`.* TO 'okami'@'%';
-- The SQL-injection lab queries through a read-only account that only sees okami_lab.
CREATE USER IF NOT EXISTS 'okami_labro'@'%' IDENTIFIED BY 'okami_labro_pw';
GRANT SELECT ON okami_lab.* TO 'okami_labro'@'%';
FLUSH PRIVILEGES;
