// ============================================================
// MongoDB persistence layer for OKAMI backend
// ============================================================
// The application keeps plain arrays as its working set. This
// module hydrates those arrays from MongoDB on boot and writes
// mutations back, so data survives restarts.
// ============================================================

const mongoose = require('mongoose');

let connected = false;
// 'mongo' when a MongoDB server is reachable, otherwise 'sqlite' (an
// on-disk file, so data always survives restarts. There is no memory-only mode).
let driver = null;
let sqlite = null;
let pool = null; // MySQL / MariaDB

// Collections managed here: name -> { array, model, snapshots }
const managed = [];

// Last serialized state per document id, used to skip unchanged writes
// so periodic flushing stays cheap.
function makeSnapshotMap() {
  return new Map();
}

// Mongoose model factory. strict:false so the application can store
// arbitrary fields (mass assignment behaviour is part of this app).
function defineModel(name) {
  const schema = new mongoose.Schema(
    { _id: String },
    { strict: false, versionKey: false, minimize: false }
  );
  // Reuse the model if server.js is re-required (nodemon).
  return mongoose.models[name] || mongoose.model(name, schema, name);
}

function register(name, array) {
  managed.push({
    name,
    array,
    model: defineModel(name),
    snapshots: makeSnapshotMap(),
    counter: 0
  });
}

// Convert a stored mongo doc into the app's plain object shape.
function fromDoc(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  obj.id = String(obj._id);
  delete obj._id;
  delete obj.__v;
  return obj;
}

// Convert an app object into a replacement document for mongo.
function toDoc(obj) {
  const copy = { ...obj };
  delete copy._id;
  copy._id = String(obj.id != null ? obj.id : obj._id);
  return copy;
}

// Replace an array's contents in place (keeps the same reference).
function replaceArray(arr, docs) {
  arr.length = 0;
  for (const d of docs) arr.push(d);
}


// ------------------------------------------------------------
// SQLite driver (default when no MongoDB is reachable)
// Each collection is a table of (id, doc-as-JSON).
// ------------------------------------------------------------
function openSqlite() {
  const path = require('path');
  const fs = require('fs');
  const { DatabaseSync } = require('node:sqlite');
  const file = process.env.SQLITE_FILE || path.join(__dirname, 'data', 'okami.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  sqlite = new DatabaseSync(file);
  sqlite.exec('PRAGMA journal_mode = WAL');
  for (const entry of managed) {
    sqlite.exec('CREATE TABLE IF NOT EXISTS "' + entry.name + '" (id TEXT PRIMARY KEY, doc TEXT NOT NULL)');
  }
  return file;
}

function hydrateSqlite(entry) {
  const rows = sqlite.prepare('SELECT id, doc FROM "' + entry.name + '"').all();
  replaceArray(entry.array, rows.map(r => ({ ...JSON.parse(r.doc), id: r.id })));
  entry.snapshots.clear();
  for (const o of entry.array) entry.snapshots.set(String(o.id), JSON.stringify(o));
  console.log(`[OKAMI] Loaded ${entry.array.length} ${entry.name} from SQLite`);
}

function flushSqlite(entry) {
  const upsert = sqlite.prepare('INSERT OR REPLACE INTO "' + entry.name + '" (id, doc) VALUES (?, ?)');
  const del = sqlite.prepare('DELETE FROM "' + entry.name + '" WHERE id = ?');
  const seen = new Set();
  const writes = [];
  for (const obj of entry.array) {
    if (obj.id == null && obj._id == null) obj.id = entry.name + '-' + (++entry.counter);
    const id = String(obj.id != null ? obj.id : obj._id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const snap = JSON.stringify(obj);
    if (entry.snapshots.get(id) !== snap) {
      entry.snapshots.set(id, snap);
      writes.push([id, snap]);
    }
  }
  const removed = [];
  for (const id of Array.from(entry.snapshots.keys())) {
    if (!seen.has(id)) { entry.snapshots.delete(id); removed.push(id); }
  }
  if (!writes.length && !removed.length) return;
  try {
    sqlite.exec('BEGIN');
    writes.forEach(([id, snap]) => upsert.run(id, snap));
    removed.forEach(id => del.run(id));
    sqlite.exec('COMMIT');
  } catch (err) {
    try { sqlite.exec('ROLLBACK'); } catch (e) { /* ignore */ }
    console.error(`[OKAMI] SQLite flush failed for ${entry.name}:`, err.message);
  }
}


// ------------------------------------------------------------
// MySQL / MariaDB driver (the default)
// Each collection is a table of (id, doc-as-JSON). Settings (defaults match
// db/start-db.sh): MYSQL_HOST=127.0.0.1 MYSQL_PORT=3307 MYSQL_USER=okami
// MYSQL_PASSWORD=<from .db/credentials.env or your deploy env> MYSQL_DATABASE=okami_crm
// ------------------------------------------------------------
// Secrets are never defaulted: a missing one stops the start with a clear message.
function need(name) {
  if (!process.env[name]) throw new Error(`${name} is not set. Run db/start-db.sh and load .db/credentials.env, or set it in the environment.`);
  return process.env[name];
}

function mysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3307),
    user: process.env.MYSQL_USER || 'okami',
    password: need('MYSQL_PASSWORD'),
    database: process.env.MYSQL_DATABASE || 'okami_crm',
    // MYSQL_SSL=1 encrypts the connection (needed for MySQL 8's default password method).
    // The server's certificate is self-signed inside the private Docker network, so it is not verified.
    ssl: process.env.MYSQL_SSL && process.env.MYSQL_SSL !== '0' ? { rejectUnauthorized: false } : undefined,
  };
}

const sqlIdent = (name) => {
  if (!/^[A-Za-z0-9_]{1,60}$/.test(name)) throw new Error('bad collection name: ' + name);
  return '`' + name + '`';
};

async function openMysql() {
  const cfg = mysqlConfig();
  const mysql = require('mysql2/promise');
  pool = mysql.createPool({ ...cfg, connectionLimit: 8, charset: 'utf8mb4', waitForConnections: true });
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    await pool.end().catch(() => {});
    pool = null;
    throw new Error('Cannot reach MySQL at ' + cfg.host + ':' + cfg.port + ' as ' + cfg.user + ' (database ' + cfg.database + '): ' + e.message + '. Start it with db/start-db.sh or set MYSQL_* variables.');
  }
  for (const entry of managed) {
    await pool.query('CREATE TABLE IF NOT EXISTS ' + sqlIdent(entry.name) + ' (id VARCHAR(191) NOT NULL PRIMARY KEY, doc LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  }
  return cfg.host + ':' + cfg.port + '/' + cfg.database;
}

async function hydrateMysql(entry) {
  const [rows] = await pool.query('SELECT id, doc FROM ' + sqlIdent(entry.name));
  replaceArray(entry.array, rows.map(r => ({ ...JSON.parse(r.doc), id: r.id })));
  entry.snapshots.clear();
  for (const o of entry.array) entry.snapshots.set(String(o.id), JSON.stringify(o));
  console.log(`[OKAMI] Loaded ${entry.array.length} ${entry.name} from MySQL`);
}

async function flushMysql(entry) {
  const seen = new Set();
  const writes = [];
  for (const obj of entry.array) {
    if (obj.id == null && obj._id == null) obj.id = entry.name + '-' + (++entry.counter);
    const id = String(obj.id != null ? obj.id : obj._id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const snap = JSON.stringify(obj);
    if (entry.snapshots.get(id) !== snap) writes.push([id, snap]);
  }
  const removed = Array.from(entry.snapshots.keys()).filter(id => !seen.has(id));
  if (!writes.length && !removed.length) return;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < writes.length; i += 200) {
      await conn.query('INSERT INTO ' + sqlIdent(entry.name) + ' (id, doc) VALUES ? ON DUPLICATE KEY UPDATE doc = VALUES(doc)', [writes.slice(i, i + 200)]);
    }
    for (let i = 0; i < removed.length; i += 200) {
      await conn.query('DELETE FROM ' + sqlIdent(entry.name) + ' WHERE id IN (?)', [removed.slice(i, i + 200)]);
    }
    await conn.commit();
    writes.forEach(([id, snap]) => entry.snapshots.set(id, snap));
    removed.forEach(id => entry.snapshots.delete(id));
  } catch (err) {
    try { await conn.rollback(); } catch (e) { /* ignore */ }
    console.error(`[OKAMI] MySQL flush failed for ${entry.name}:`, err.message);
  } finally {
    conn.release();
  }
}

// Load every managed collection from mongo into its array.
async function hydrate() {
  if (driver === 'mysql') {
    for (const entry of managed) await hydrateMysql(entry);
    return;
  }
  if (driver === 'sqlite') {
    managed.forEach(hydrateSqlite);
    return;
  }
  for (const entry of managed) {
    const docs = await entry.model.find({}).lean();
    replaceArray(
      entry.array,
      docs.map(d => {
        const o = { ...d };
        o.id = String(o._id);
        delete o._id;
        delete o.__v;
        return o;
      })
    );
    entry.snapshots.clear();
    for (const o of entry.array) {
      entry.snapshots.set(String(o.id), JSON.stringify(o));
    }
    console.log(`[OKAMI] Loaded ${entry.array.length} ${entry.name} from MongoDB`);
  }
}

// Write one collection's current state to mongo. Only documents whose
// serialized form changed are written; missing ids are deleted.
async function flush(entry) {
  if (!connected) return;
  if (driver === 'mysql') return flushMysql(entry);
  if (driver === 'sqlite') return flushSqlite(entry);
  const ops = [];
  const seen = new Set();

  for (const obj of entry.array) {
    // Assign a stable id to any record that lacks one (e.g. runtime
    // created point transactions) so it can be persisted and tracked.
    if (obj.id == null && obj._id == null) {
      obj.id = entry.name + '-' + (++entry.counter);
    }
    const id = String(obj.id != null ? obj.id : obj._id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const snap = JSON.stringify(obj);
    if (entry.snapshots.get(id) !== snap) {
      entry.snapshots.set(id, snap);
      ops.push({
        replaceOne: { filter: { _id: id }, replacement: toDoc(obj), upsert: true }
      });
    }
  }

  for (const id of Array.from(entry.snapshots.keys())) {
    if (!seen.has(id)) {
      entry.snapshots.delete(id);
      ops.push({ deleteOne: { filter: { _id: id } } });
    }
  }

  if (!ops.length) return;
  try {
    await entry.model.bulkWrite(ops, { ordered: false });
  } catch (err) {
    console.error(`[OKAMI] Flush failed for ${entry.name}:`, err.message);
  }
}

async function flushAll() {
  for (const entry of managed) {
    await flush(entry);
  }
}

// Mark every collection dirty on the next tick by clearing snapshots.
// Used when the app rebuilds arrays wholesale (e.g. seed/reset endpoints).
function invalidateAll() {
  // Blank the stored snapshots instead of clearing the map: every row is
  // rewritten on the next flush, but the ids stay known so rows deleted
  // afterwards are still detected and removed from the database.
  for (const entry of managed) {
    for (const id of Array.from(entry.snapshots.keys())) entry.snapshots.set(id, '');
  }
}

// Start the background write loop.
function startSync(intervalMs) {
  const timer = setInterval(() => {
    flushAll().catch(() => {});
  }, intervalMs || 3000);
  if (timer.unref) timer.unref();
  return timer;
}

async function shutdown() {
  try {
    await flushAll();
  } catch (e) { /* ignore */ }
  try {
    if (driver === 'mysql' && pool) await pool.end();
    else if (driver === 'sqlite' && sqlite) sqlite.close();
    else if (driver === 'mongo') await mongoose.connection.close();
  } catch (e) { /* ignore */ }
}

// Connect, hydrate, and start syncing. The driver is MySQL unless DB_DRIVER
// says otherwise ('mysql' | 'sqlite' | 'mongo'). There is no automatic
// fallback and no memory-only mode: if the chosen database cannot be used
// the backend throws and does not start.
async function init(mongoUri) {
  const want = (process.env.DB_DRIVER || 'mysql').toLowerCase();
  try {
    if (want === 'mysql') {
      const where = await openMysql();
      driver = 'mysql';
      connected = true;
      console.log('[OKAMI] Using MySQL database: ' + where);
    } else if (want === 'sqlite') {
      const file = openSqlite();
      driver = 'sqlite';
      connected = true;
      console.log('[OKAMI] Using SQLite database: ' + file);
    } else if (want === 'mongo') {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      driver = 'mongo';
      connected = true;
      console.log('[OKAMI] Connected to MongoDB');
    } else {
      throw new Error('Unknown DB_DRIVER "' + want + '" (use mysql, sqlite or mongo)');
    }
    await hydrate();
    return true;
  } catch (err) {
    connected = false;
    console.error('[OKAMI] No persistent database available: ' + err.message);
    throw new Error('Persistent database required (DB_DRIVER=' + want + '): ' + err.message);
  }
}

module.exports = {
  init,
  register,
  hydrate,
  flush,
  flushAll,
  startSync,
  shutdown,
  invalidateAll,
  isConnected: () => connected,
  getPool: () => pool,
  mysqlConfig,
  getDriver: () => driver
};
