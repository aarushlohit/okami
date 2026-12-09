// MySQL / MariaDB persistence for the standalone triage service.
//
// Each collection is a table of (id, doc-as-JSON). Collections are plain arrays
// registered by name. init() connects, creates the tables and loads every row
// into its array; a short sync loop then writes back only the rows that changed
// and deletes the ones that disappeared. There is no in-memory mode: if the
// database is unreachable the service does not start.
//
// Connection settings (defaults match db/start-db.sh):
//   MYSQL_HOST=127.0.0.1  MYSQL_PORT=3307  MYSQL_USER=okami
//   MYSQL_PASSWORD=<from .db/credentials.env or your deploy env>  MYSQL_DATABASE=okami_triage
const mysql = require('mysql2/promise');

// Secrets are never defaulted: a missing one stops the start with a clear message.
function need(name) {
  if (!process.env[name]) throw new Error(`${name} is not set. Run db/start-db.sh and load .db/credentials.env, or set it in the environment.`);
  return process.env[name];
}

const cfg = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3307),
  user: process.env.MYSQL_USER || 'okami',
  password: need('MYSQL_PASSWORD'),
  database: process.env.MYSQL_DATABASE || 'okami_triage',
  // MYSQL_SSL=1 encrypts the connection (needed for MySQL 8's default password method).
  ssl: process.env.MYSQL_SSL && process.env.MYSQL_SSL !== '0' ? { rejectUnauthorized: false } : undefined,
};

let pool = null;
const managed = [];
let timer = null;
let flushing = false;

const ident = (name) => {
  if (!/^[A-Za-z0-9_]{1,60}$/.test(name)) throw new Error('bad collection name: ' + name);
  return '`' + name + '`';
};

// Record a collection. Rows are loaded later by init().
function register(name, array) {
  managed.push({ name, array, snapshots: new Map(), counter: 0 });
}

async function init() {
  pool = mysql.createPool({ ...cfg, connectionLimit: 5, charset: 'utf8mb4', waitForConnections: true });
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    throw new Error(`Cannot reach MySQL at ${cfg.host}:${cfg.port} as ${cfg.user} (database ${cfg.database}): ${e.message}. Start it with db/start-db.sh or set MYSQL_* variables.`);
  }
  for (const m of managed) {
    await pool.query(`CREATE TABLE IF NOT EXISTS ${ident(m.name)} (id VARCHAR(191) NOT NULL PRIMARY KEY, doc LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    const [rows] = await pool.query(`SELECT id, doc FROM ${ident(m.name)}`);
    m.array.length = 0;
    m.snapshots.clear();
    for (const r of rows) {
      const obj = { ...JSON.parse(r.doc), id: r.id };
      m.array.push(obj);
      m.snapshots.set(r.id, JSON.stringify(obj));
    }
  }
  return `${cfg.host}:${cfg.port}/${cfg.database}`;
}

// Force every row to be rewritten on the next flush, but keep the ids so rows
// deleted afterwards are still detected.
function invalidateAll() {
  managed.forEach((m) => [...m.snapshots.keys()].forEach((id) => m.snapshots.set(id, '')));
}

async function flushOne(m) {
  const seen = new Set();
  const writes = [];
  for (const obj of m.array) {
    if (obj.id == null) obj.id = m.name + '-' + (++m.counter);
    const id = String(obj.id);
    if (seen.has(id)) continue;
    seen.add(id);
    const snap = JSON.stringify(obj);
    if (m.snapshots.get(id) !== snap) writes.push([id, snap]);
  }
  const removed = [...m.snapshots.keys()].filter((id) => !seen.has(id));
  if (!writes.length && !removed.length) return;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < writes.length; i += 200) {
      await conn.query(`INSERT INTO ${ident(m.name)} (id, doc) VALUES ? ON DUPLICATE KEY UPDATE doc = VALUES(doc)`, [writes.slice(i, i + 200)]);
    }
    for (let i = 0; i < removed.length; i += 200) {
      await conn.query(`DELETE FROM ${ident(m.name)} WHERE id IN (?)`, [removed.slice(i, i + 200)]);
    }
    await conn.commit();
    writes.forEach(([id, snap]) => m.snapshots.set(id, snap));
    removed.forEach((id) => m.snapshots.delete(id));
  } catch (e) {
    try { await conn.rollback(); } catch { /* ignore */ }
    console.error('[triage] db flush failed for ' + m.name + ':', e.message);
  } finally {
    conn.release();
  }
}

async function flush() {
  if (flushing || !pool) return;
  flushing = true;
  try {
    for (const m of managed) await flushOne(m);
  } finally {
    flushing = false;
  }
}

function startSync(intervalMs = 1000) {
  timer = setInterval(() => flush().catch(() => {}), intervalMs);
  timer.unref();
}

async function stop() {
  if (timer) clearInterval(timer);
  try {
    flushing = false;
    await flush();
    if (pool) await pool.end();
  } catch { /* ignore */ }
}

module.exports = { register, init, invalidateAll, startSync, stop, flush, config: () => ({ ...cfg, password: '***' }) };
