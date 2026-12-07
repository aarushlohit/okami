#!/usr/bin/env node
// One-time import: copy every (id, doc) table from an old SQLite file into MySQL.
//   MYSQL_DATABASE=okami_triage node db/import-sqlite.cjs triage-portal/server/data/triage.db
//   MYSQL_DATABASE=okami_crm    node db/import-sqlite.cjs backend/data/okami.db
// Existing rows with the same id are overwritten. Uses the same MYSQL_* settings as the apps.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const mysql = ['triage-portal/server', 'backend']
  .map((d) => path.join(root, d, 'node_modules', 'mysql2', 'promise'))
  .filter((p) => fs.existsSync(p + '.js'))
  .map((p) => require(p))[0];
if (!mysql) { console.error('mysql2 not installed (run npm install in backend or triage-portal/server)'); process.exit(1); }
const { DatabaseSync } = require('node:sqlite');

const file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error('usage: import-sqlite.cjs <sqlite-file>'); process.exit(1); }
(async () => {
  const src = new DatabaseSync(file, { readOnly: true });
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1', port: Number(process.env.MYSQL_PORT || 3307),
    user: process.env.MYSQL_USER || 'okami', password: process.env.MYSQL_PASSWORD || 'okami_lab_pw',
    database: process.env.MYSQL_DATABASE, charset: 'utf8mb4',
  });
  if (!process.env.MYSQL_DATABASE) { console.error('set MYSQL_DATABASE'); process.exit(1); }
  const tables = src.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map((r) => r.name);
  for (const t of tables) {
    if (!/^[A-Za-z0-9_]{1,60}$/.test(t)) continue;
    const rows = src.prepare(`SELECT id, doc FROM "${t}"`).all();
    await pool.query(`CREATE TABLE IF NOT EXISTS \`${t}\` (id VARCHAR(191) NOT NULL PRIMARY KEY, doc LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    for (let i = 0; i < rows.length; i += 200) {
      await pool.query(`INSERT INTO \`${t}\` (id, doc) VALUES ? ON DUPLICATE KEY UPDATE doc = VALUES(doc)`, [rows.slice(i, i + 200).map((r) => [r.id, r.doc])]);
    }
    console.log(`${t.padEnd(22)} ${rows.length} rows`);
  }
  await pool.end();
  console.log('import done');
})().catch((e) => { console.error(e.message); process.exit(1); });
