// ============================================================
// BLUE MOON CROWD TRIAGE - standalone service
// ============================================================
// Independent vulnerability-reporting website backend. It has its own
// users, its own login, its own storage and its own port. It does NOT
// share anything with the intentionally vulnerable CRM lab.
// ============================================================

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const db = require('./db');
const installTriage = require('./triage');

const PORT = Number(process.env.PORT || 3002);
const TOKEN_TTL = '8h';

// ------------------------------------------------------------
// JWT secret: env var, else a random secret persisted next to the data
// ------------------------------------------------------------
function resolveSecret() {
  if (process.env.TRIAGE_JWT_SECRET) return process.env.TRIAGE_JWT_SECRET;
  const file = path.join(process.env.TRIAGE_DATA_DIR || path.join(__dirname, 'data'), '.jwt-secret');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    const s = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, s, { mode: 0o600 });
    return s;
  }
}
const jwtSecret = resolveSecret();

// ------------------------------------------------------------
// Users
// ------------------------------------------------------------
const users = [];
db.register('triageUsers', users);

// First start only: create the administrator. Nobody else is pre-made; students sign up on the
// site and the admin promotes analysts on the Users tab.
//   TRIAGE_ADMIN_USERNAME   default "admin"
//   TRIAGE_ADMIN_PASSWORD   if unset, a random one is generated and printed ONCE below
function seedUsers() {
  if (users.length) return;
  const name = String(process.env.TRIAGE_ADMIN_USERNAME || 'admin').trim().toLowerCase();
  if (!USERNAME_RE.test(name)) throw new Error('TRIAGE_ADMIN_USERNAME must be 3-30 chars (a-z, 0-9, . _ -)');
  let password = process.env.TRIAGE_ADMIN_PASSWORD || '';
  const generated = !password;
  if (generated) password = crypto.randomBytes(12).toString('base64url');
  if (password.length < 8) throw new Error('TRIAGE_ADMIN_PASSWORD must be at least 8 characters');
  users.push({
    id: '1', email: `${name}@${DOMAIN}`, firstName: 'Triage', lastName: 'Admin', role: 'super_admin',
    passwordHash: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString(),
  });
  db.invalidateAll();
  if (generated) {
    console.log('[triage] ----------------------------------------------------------');
    console.log(`[triage] First start: administrator created.`);
    console.log(`[triage]   username: ${name}`);
    console.log(`[triage]   password: ${password}`);
    console.log('[triage] Shown once. Set TRIAGE_ADMIN_PASSWORD to choose your own.');
    console.log('[triage] ----------------------------------------------------------');
  } else {
    console.log(`[triage] First start: administrator "${name}" created from TRIAGE_ADMIN_PASSWORD.`);
  }
}

const BANNED_MSG = 'This account is banned after repeated out-of-scope reports. Ask an admin to unban it.';
const publicUser = (u) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role });
const fail = (res, status, code, message) => res.status(status).json({ success: false, error: { code, message } });

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 401, 'AUTH_REQUIRED', 'Authentication token required');
  try {
    const d = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    const user = users.find((u) => u.id === d.id);
    if (!user) return fail(res, 401, 'INVALID_TOKEN', 'Invalid or expired token');
    if (user.banned) return fail(res, 403, 'ACCOUNT_BANNED', BANNED_MSG);
    // Role comes from the server-side record, never from the token alone.
    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch {
    return fail(res, 401, 'INVALID_TOKEN', 'Invalid or expired token');
  }
}

function authorize(roles) {
  return (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : fail(res, 403, 'INSUFFICIENT_PERMISSIONS', 'You do not have permission to access this resource');
}

// ------------------------------------------------------------
// App
// ------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
// Behind nginx (and optionally a TLS proxy) the client address comes from X-Forwarded-For.
// TRUST_PROXY = number of proxy hops in front of this service (0 when it is reached directly).
// A hop count ("1") or a CIDR/IP list ("10.213.77.0/24"). In Docker use the CIDR of the nginx network: then a
// caller that reaches this port some other way (e.g. from the CRM container over fixlink) cannot forge
// X-Forwarded-For to dodge the per-address rate limits.
const TP = String(process.env.TRUST_PROXY || '0').trim();
app.set('trust proxy', /^\d+$/.test(TP) ? Number(TP) : TP);
app.use(helmet());
const origins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3003,http://127.0.0.1:3003').split(',');
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '200kb' }));

// Two layers, because a whole class can share one campus IP address:
//  - per address: generous, only stops floods (TRIAGE_IP_AUTH_LIMIT per 15 minutes)
//  - per address AND username: strict, and only FAILED logins count, so guessing one account's
//    password is stopped (TRIAGE_LOGIN_LIMIT) without affecting anyone else on the same network
const rateMessage = { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' } };
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.TRIAGE_IP_AUTH_LIMIT || 600),
  standardHeaders: true,
  legacyHeaders: false,
  message: rateMessage,
});
const loginGuessLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.TRIAGE_LOGIN_LIMIT || 10),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const b = req.body || {};
    const who = String(typeof b.username === 'string' ? b.username : typeof b.email === 'string' ? b.email : '').toLowerCase().slice(0, 80);
    return `${ipKeyGenerator(String(req.ip || 'unknown'))}|${who}`;
  },
  message: rateMessage,
});

app.get('/api/v1/health', (req, res) => res.json({ success: true, data: { service: 'bluemoon-triage', status: 'ok' } }));

const str = (v) => (typeof v === 'string' ? v : '');

// Accounts are identified by a username; the email is always <username>@okami.ai.
const DOMAIN = 'okami.ai';
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
// Accepts "alice" or "alice@okami.ai". Any other domain is rejected.
function parseUsername(input) {
  const v = str(input).trim().toLowerCase();
  const at = v.indexOf('@');
  const name = at === -1 ? v : v.slice(0, at);
  const domain = at === -1 ? DOMAIN : v.slice(at + 1);
  return domain === DOMAIN && USERNAME_RE.test(name) ? name : null;
}

app.post('/api/v1/auth/login', authLimiter, loginGuessLimiter, (req, res) => {
  const b = req.body || {};
  const name = parseUsername(b.username !== undefined ? b.username : b.email);
  const password = str(b.password);
  const user = name ? users.find((u) => u.email === name + '@' + DOMAIN) : null;
  // Compare against a dummy hash when the user is unknown to keep timing similar.
  const hash = user ? user.passwordHash : '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
  const okPw = bcrypt.compareSync(password, hash);
  if (!user || !okPw) return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  if (user.banned) return fail(res, 403, 'ACCOUNT_BANNED', BANNED_MSG);
  const token = jwt.sign({ id: user.id }, jwtSecret, { algorithm: 'HS256', expiresIn: TOKEN_TTL });
  res.json({ success: true, data: { token, user: publicUser(user) } });
});

app.post('/api/v1/auth/register', authLimiter, (req, res) => {
  const b = req.body || {};
  const name = parseUsername(b.username !== undefined ? b.username : b.email);
  const email = name ? name + '@' + DOMAIN : '';
  const password = str(b.password);
  const firstName = str(b.firstName).trim().slice(0, 60);
  const lastName = str(b.lastName).trim().slice(0, 60);
  if (!name) return fail(res, 400, 'VALIDATION_ERROR', 'Username must be 3-30 chars (a-z, 0-9, . _ -); your email will be <username>@' + DOMAIN);
  if (password.length < 8 || password.length > 128) return fail(res, 400, 'VALIDATION_ERROR', 'Password must be 8-128 characters');
  if (!firstName) return fail(res, 400, 'VALIDATION_ERROR', 'First name is required');
  if (users.some((u) => u.email === email)) return fail(res, 409, 'EMAIL_TAKEN', 'An account with that email already exists');
  // Role is never taken from the request: every self-registration is a student/reporter.
  const user = {
    id: 'u_' + crypto.randomBytes(6).toString('hex'),
    email, firstName, lastName, role: 'student',
    passwordHash: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  db.invalidateAll();
  const token = jwt.sign({ id: user.id }, jwtSecret, { algorithm: 'HS256', expiresIn: TOKEN_TTL });
  res.status(201).json({ success: true, data: { token, user: publicUser(user) } });
});

app.get('/api/v1/auth/me', authenticate, (req, res) => {
  const user = users.find((u) => u.id === req.user.id);
  res.json({ success: true, data: { user: publicUser(user) } });
});

installTriage(app, { authenticate, authorize, users });

// Maintenance: wipe all reports, comments and audit entries (admin only). Accounts stay.
const triageMod = require('./triage');
app.post('/api/v1/admin/triage/reset', authenticate, authorize(['super_admin']), (req, res) => {
  res.json({ success: true, data: { message: 'All reports, comments and audit entries cleared', ...triageMod.resetData() } });
});

app.use((req, res) => fail(res, 404, 'NOT_FOUND', 'Route not found'));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err && Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error('[triage] error:', err && err.message);
  const msgs = { 400: ['BAD_REQUEST', 'Malformed request'], 413: ['PAYLOAD_TOO_LARGE', 'That request body is too large'], 415: ['UNSUPPORTED_TYPE', 'Unsupported content type'] };
  const [code, message] = status === 500 ? ['INTERNAL_ERROR', 'Internal server error'] : (msgs[status] || ['BAD_REQUEST', 'The request could not be processed']);
  fail(res, status, code, message);
});

// Load everything from MySQL first, then seed (only if empty), then listen.
// If the database cannot be reached the service refuses to start.
async function main() {
  const where = await db.init();
  console.log(`[triage] database: MySQL ${where} (persistent)`);
  seedUsers();
    await db.flush();
  db.startSync();
  const server = app.listen(PORT, () => console.log(`[triage] Blue Moon Crowd Triage API on http://localhost:${PORT}`));
  const bye = () => { db.stop().finally(() => server.close(() => process.exit(0))); };
  process.on('SIGINT', bye);
  process.on('SIGTERM', bye);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[triage] cannot start: ' + err.message);
    process.exit(1);
  });
}
module.exports = app;
