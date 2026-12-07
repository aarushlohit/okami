// ============================================================
// BLUE MOON CROWD TRIAGE
// ============================================================
// Secure vulnerability-reporting and triage platform.
//
// This module is written defensively and serves as the teaching
// counterpart to the CRM module: students submit reports here and
// see how a well-built service handles untrusted input.
//
// Controls implemented throughout:
//   1.  Authentication  - every route requires a verified JWT
//   2.  Authorization   - role checks plus per-object ownership
//   3.  Mass assignment - objects built from explicit allowlists
//   4.  Input validation- type, length, enum and format checks
//   5.  Injection       - all inputs coerced to primitives
//   6.  Output encoding - HTML escaped before storage
//   7.  IDOR            - ownership verified on every read/write
//   8.  Rate limiting   - per-key and per-user submission caps
//   9.  State machine   - status transitions are validated
//  10.  Audit trail     - analyst decisions are logged
//  11.  Error hygiene   - no stack traces or internals leaked
//  12.  Pagination      - bounded page sizes prevent overload
// ============================================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const db = require('./db');

// ------------------------------------------------------------
// Collections (persisted through the shared db layer)
// ------------------------------------------------------------
const reports = [];
const comments = [];
const auditLog = [];

db.register('triageReports', reports);
db.register('triageComments', comments);
db.register('triageAudit', auditLog);
const settings = [];
db.register('triageSettings', settings);
function autoFixDefault() {
  const s = settings.find((x) => x.id === 'program');
  return s ? !!s.autoFix : true;
}

// ------------------------------------------------------------
// Vocabulary
// ------------------------------------------------------------
const STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'NEEDS_MORE_INFO',
  'TRIAGE_IN_PROGRESS',
  'TRIAGED',
  'RESOLVED',
  'CLOSED',
  'INFORMATIVE',
  'DUPLICATE',
  'NOT_APPLICABLE',
];

// Statuses that count as an accepted report (points, standings).
const ACCEPTED = ['TRIAGED', 'RESOLVED', 'CLOSED', 'INFORMATIVE'];
// Statuses that earn a place in the Hall of Fame.
const HOF_STATUSES = ['TRIAGED', 'RESOLVED', 'CLOSED'];
const SCOPES = ['in_scope', 'out_of_scope', 'unassigned'];

// There is exactly one program: the Bluemoon CRM lab.
const PROGRAM_ID = 'bluemoon-crm';
const PROGRAM = {
  id: PROGRAM_ID,
  name: 'Bluemoon CRM',
  tagline: 'The Okami CRM lab. Find what is broken and report it properly.',
  description:
    'A deliberately vulnerable customer relationship manager with leads, contacts, companies, deals, tickets and an AI assistant. Every report you file here is about this one target.',
  inScope: [
    { asset: 'http://localhost:3001/api/v1/*', note: 'The CRM REST API, every route.' },
    { asset: 'http://localhost:3000', note: 'The CRM web application.' },
    { asset: 'AI assistant endpoints (/api/v1/ai/*)', note: 'Prompt injection and data exposure.' },
    { asset: 'Authentication and sessions', note: 'Signup, login, tokens and roles.' },
  ],
  outOfScope: [
    { asset: 'This triage site', note: 'It is built securely on purpose. Reports about it are out of scope.' },
    { asset: 'Denial of service and load testing', note: 'Do not flood or crash the lab.' },
    { asset: 'Social engineering', note: 'Of other students or staff.' },
    { asset: 'Anything outside the lab host', note: 'Other machines, networks and third-party services.' },
  ],
};

const PROGRAMS = [PROGRAM];

// ------------------------------------------------------------
// Proof-of-concept video: a public Google Drive file link is required
// ------------------------------------------------------------
// Only the exact Drive file-link shapes are accepted, and the id is pulled out
// and re-built into a fixed URL. The server never fetches a user-supplied URL.
function asDriveFileUrl(value, field, optional) {
  const raw = asString(value, field).trim();
  if (!raw) {
    if (optional) return null;
    const err = new Error('A proof-of-concept video link is required. Upload a screen recording to Google Drive and share it with "Anyone with the link".');
    err.status = 400;
    err.code = 'POC_REQUIRED';
    throw err;
  }
  let u;
  try {
    u = new URL(raw);
  } catch {
    u = null;
  }
  let id = null;
  if (u && u.protocol === 'https:' && u.hostname === 'drive.google.com' && !u.username && !u.password) {
    let m = u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]{10,100})(?:\/[a-z]*)?$/);
    if (m) id = m[1];
    else if (u.pathname === '/open' || u.pathname === '/uc') {
      const q = u.searchParams.get('id');
      if (q && /^[A-Za-z0-9_-]{10,100}$/.test(q)) id = q;
    }
  }
  if (!id) {
    const err = new Error('The PoC link must be a Google Drive file link, like https://drive.google.com/file/d/<id>/view');
    err.status = 400;
    err.code = 'POC_INVALID';
    throw err;
  }
  return { id, url: `https://drive.google.com/file/d/${id}/view` };
}

// Ask Google, without credentials, whether anyone with the link can open it.
// Returns 'public', 'private' or 'unknown' (could not reach Google).
async function verifyDrivePublic(id, fetchImpl) {
  const doFetch = fetchImpl || fetch;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const res = await doFetch(`https://drive.google.com/file/d/${id}/view`, {
      redirect: 'manual',
      signal: ctl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BlueMoonTriage/1.0)' },
    });
    if (res.status >= 300 && res.status < 400) {
      return 'private'; // redirected to a sign-in page or elsewhere: not openable anonymously
    }
    if ([401, 403, 404, 410].includes(res.status)) return 'private';
    if (res.status === 200) {
      const html = (await res.text()).slice(0, 300000);
      if (/<title>[^<]*(Sign in|Page not found|Error 404)[^<]*<\/title>|You need access|Request access|file you have requested does not exist/i.test(html)) return 'private';
      return 'public';
    }
    return 'unknown';
  } catch {
    return 'unknown';
  } finally {
    clearTimeout(timer);
  }
}

// Checks a link is public. POC_VERIFY=off skips the network call for offline labs.
async function assertPocPublic(poc) {
  if (process.env.POC_VERIFY === 'off') return;
  const verdict = await verifyDrivePublic(poc.id);
  if (verdict === 'public') return;
  const err = new Error(
    verdict === 'private'
      ? 'Google Drive says this file is not public. Open Share, set General access to "Anyone with the link", then paste the link again.'
      : 'Could not check the link with Google Drive just now. Check the server\'s internet connection and try again.'
  );
  err.status = verdict === 'private' ? 422 : 503;
  err.code = verdict === 'private' ? 'POC_NOT_PUBLIC' : 'POC_UNVERIFIED';
  throw err;
}

// ------------------------------------------------------------
// Image attachments (screenshots pasted or attached into a report)
// ------------------------------------------------------------
const attachments = [];
db.register('triageAttachments', attachments);
const ATTACH_DIR =
  process.env.TRIAGE_ATTACH_DIR || path.join(process.env.TRIAGE_DATA_DIR || path.join(__dirname, 'data'), 'attachments');
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const DAILY_UPLOAD_CAP = 40;
const ATTACH_URL_RE = /\/api\/v1\/triage\/attachments\/(att_[a-z0-9]{16,40})/g;

// The client's content-type is never trusted: the file's own bytes decide.
function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return { type: 'image/png', ext: 'png' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (buf.length > 6 && /^GIF8[79]a$/.test(buf.toString('latin1', 0, 6))) return { type: 'image/gif', ext: 'gif' };
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null; // SVG and everything else are refused: SVG can carry script
}

// An attachment can be read by its uploader, any analyst, or anyone signed in
// once the report that embeds it is published.
function canReadAttachment(att, user) {
  if (!att) return false;
  if (isAnalyst(user) || att.ownerId === user.id) return true;
  if (!att.reportId) return false;
  const r = reports.find((x) => x.id === att.reportId);
  return !!(r && r.published && r.status === 'CLOSED');
}

// Link the images a report embeds to that report (only the uploader's own files).
function bindAttachments(report, user) {
  const text = [report.description, report.steps, report.impact, report.remediation].join('\n');
  for (const m of text.matchAll(ATTACH_URL_RE)) {
    const att = attachments.find((a) => a.id === m[1]);
    if (att && att.ownerId === user.id) att.reportId = report.id;
  }
}

// Which CRM fixes a report's vulnerability class maps to. A class with no
// entry has no automated fix.
const FIX_MAP = {
  'injection-sqli': ['sqli'],
  'injection-cmd': ['cmdi', 'rce'],
  'injection-xss': ['xss'],
  'injection-path': ['traversal'],
  'auth-broken-access': ['access'],
  'auth-idor': ['idor'],
  'auth-session': ['secrets'],
  'misconfig-security': ['config'],
  'sensitive-data': ['secrets'],
  'logic-business': ['mass'],
};
const CRM_URL = (process.env.CRM_URL || 'http://127.0.0.1:3001').replace(/\/$/, '');
const LAB_FIX_TOKEN = process.env.LAB_FIX_TOKEN || 'okami-lab-fix-token';

let usersRef = [];
// Username and display name for a reporter id (falls back to the email).
function who(userId, email) {
  const u = usersRef.find((x) => x.id === userId) || usersRef.find((x) => x.email === email);
  const username = String((u && u.email) || email || 'unknown').split('@')[0];
  const name = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : '';
  return { username, name: name || username };
}

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'informative'];

const SEVERITY_POINTS = {
  critical: 100,
  high: 50,
  medium: 25,
  low: 10,
  informative: 5,
};

// Roles allowed to triage other people's reports.
const ANALYST_ROLES = ['super_admin', 'analyst'];

// Reporter-driven transitions. Anything else requires an analyst.
const REPORTER_TRANSITIONS = {
  DRAFT: ['SUBMITTED'],
  NEEDS_MORE_INFO: ['SUBMITTED'],
};

// ------------------------------------------------------------
// Validation helpers
// ------------------------------------------------------------

// Reject anything that is not a primitive string. Objects and
// arrays reaching a string field is the classic NoSQL/operator
// injection shape, so they are refused before any processing.
function asString(value, field) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    const err = new Error(`Field "${field}" must be text.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return value;
}

// Strip control characters and HTML-significant characters, then
// cap the length. Stored data is therefore inert even if a later
// consumer forgets to encode it.
function cleanText(value, field, max) {
  let s = asString(value, field);
  // Remove C0/C1 control characters (keeps newlines/tabs for prose).
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '');
  // Escape HTML metacharacters rather than deleting them, so the
  // reporter's intent stays readable during triage.
  s = s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  s = s.trim();
  if (s.length > max) {
    const err = new Error(`Field "${field}" must be ${max} characters or fewer.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return s;
}

function required(value, field, max) {
  const s = cleanText(value, field, max);
  if (!s) {
    const err = new Error(`Field "${field}" is required.`);
    err.status = 400;
    err.code = 'MISSING_FIELD';
    throw err;
  }
  return s;
}

function asEnum(value, allowed, field) {
  const s = asString(value, field);
  if (!allowed.includes(s)) {
    const err = new Error(`Field "${field}" must be one of: ${allowed.join(', ')}.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return s;
}

// Asset URLs must be http(s). Anything else (file:, javascript:,
// data:) is rejected so the field can never become a vector.
function asHttpUrl(value, field, optional) {
  const raw = asString(value, field).trim();
  if (!raw) {
    if (optional) return '';
    const err = new Error(`Field "${field}" is required.`);
    err.status = 400;
    err.code = 'MISSING_FIELD';
    throw err;
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    const err = new Error(`Field "${field}" must be a valid URL.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    const err = new Error(`Field "${field}" must use http or https.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return cleanText(parsed.toString(), field, 500);
}

function asInteger(value, field, min, max, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    const err = new Error(`Field "${field}" must be an integer between ${min} and ${max}.`);
    err.status = 400;
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return n;
}

function newId(prefix) {
  // Random suffix rather than a predictable counter, so report
  // identifiers are not enumerable by other students.
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

// ------------------------------------------------------------
// Authorization helpers
// ------------------------------------------------------------

function isAnalyst(user) {
  return !!user && ANALYST_ROLES.includes(user.role);
}

// Central ownership gate: every read and write of a single report
// passes through this, so no route can forget the check.
function canAccess(report, user) {
  if (!report) return false;
  if (isAnalyst(user)) return true;
  return report.reporterId === user.id;
}

function canEdit(report, user) {
  if (!report) return false;
  if (isAnalyst(user)) return true;
  if (report.reporterId !== user.id) return false;
  return report.status === 'DRAFT' || report.status === 'NEEDS_MORE_INFO';
}

function findReport(id) {
  if (typeof id !== 'string') return null;
  return reports.find((r) => r.id === id) || null;
}

function audit(actor, action, reportId, note) {
  auditLog.push({
    id: newId('aud'),
    actorId: actor.id,
    actorRole: actor.role,
    action,
    reportId: reportId || null,
    note: note || '',
    at: new Date().toISOString(),
  });
}

// ------------------------------------------------------------
// Rate limiting
// ------------------------------------------------------------

// Tighter than the global limiter: report submission is an
// expensive, abuse-prone action.
const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(String(req.ip || 'unknown')),
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many submissions. Please slow down.' },
  },
});

// Per-user daily cap so one account cannot flood the queue.
const DAILY_SUBMISSION_CAP = 25;

function dailySubmissions(userId) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const cutoff = startOfToday.getTime();
  return reports.filter(
    (r) => r.reporterId === userId && new Date(r.createdAt).getTime() >= cutoff
  ).length;
}

// ------------------------------------------------------------
// Response helpers
// ------------------------------------------------------------

function ok(res, data, status) {
  res.status(status || 200).json({ success: true, data });
}

function fail(res, status, code, message) {
  res.status(status).json({ success: false, error: { code, message } });
}

function reportView(r) {
  return {
    id: r.id,
    title: r.title,
    vrtId: r.vrtId,
    vrtName: r.vrtName,
    claimedSeverity: r.claimedSeverity,
    ratedSeverity: r.ratedSeverity,
    points: r.points,
    status: r.status,
    assetUrl: r.assetUrl,
    assetType: r.assetType,
    description: r.description,
    steps: r.steps,
    impact: r.impact,
    remediation: r.remediation,
    reporterId: r.reporterId,
    reporterEmail: r.reporterEmail,
    reporterUsername: who(r.reporterId, r.reporterEmail).username,
    reporterName: who(r.reporterId, r.reporterEmail).name,
    program: r.program || PROGRAM_ID,
    programName: (PROGRAMS.find((p) => p.id === (r.program || PROGRAM_ID)) || PROGRAM).name,
    pocUrl: r.pocUrl || '',
    scope: r.scope || 'unassigned',
    published: !!r.published,
    publishedAt: r.publishedAt || null,
    autoFix: r.autoFix || null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    submittedAt: r.submittedAt || null,
    timeline: r.timeline || [],
    qualityScore: r.qualityScore,
  };
}

// What anyone signed in may read about a published report. No internal notes,
// no email, no triage comments.
function publicReportView(r) {
  const w = who(r.reporterId, r.reporterEmail);
  return {
    id: r.id,
    title: r.title,
    program: r.program || PROGRAM_ID,
    programName: (PROGRAMS.find((p) => p.id === (r.program || PROGRAM_ID)) || PROGRAM).name,
    pocUrl: r.pocUrl || '',
    vrtName: r.vrtName,
    ratedSeverity: r.ratedSeverity,
    claimedSeverity: r.claimedSeverity,
    points: r.points,
    status: r.status,
    scope: r.scope || 'unassigned',
    assetUrl: r.assetUrl,
    assetType: r.assetType,
    description: r.description,
    steps: r.steps,
    impact: r.impact,
    remediation: r.remediation,
    reporterUsername: w.username,
    reporterName: w.name,
    publishedAt: r.publishedAt,
    submittedAt: r.submittedAt || r.createdAt,
    fixed: !!(r.autoFix && ['applied', 'already'].includes(r.autoFix.status)),
  };
}

function countsForStandings(r) {
  return ACCEPTED.includes(r.status) && (r.scope || 'unassigned') !== 'out_of_scope';
}

// Standings: one row per reporter, built from accepted in-scope reports.
function buildStandings() {
  const tally = new Map();
  for (const r of reports) {
    if (!countsForStandings(r)) continue;
    const w = who(r.reporterId, r.reporterEmail);
    const e = tally.get(r.reporterId) || { reporterId: r.reporterId, username: w.username, name: w.name, points: 0, accepted: 0, reports: [] };
    e.points += r.points || 0;
    e.accepted += 1;
    e.reports.push(r);
    tally.set(r.reporterId, e);
  }
  return Array.from(tally.values()).sort((a, b) => b.points - a.points || a.username.localeCompare(b.username));
}

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'informative'];
function topSeverity(list) {
  const rated = list.map((r) => r.ratedSeverity).filter(Boolean);
  return SEV_ORDER.find((s) => rated.includes(s)) || null;
}

// Call the CRM and patch the bug class this report is about.
async function applyCrmFix(report) {
  const fixIds = FIX_MAP[report.vrtId];
  const at = new Date().toISOString();
  if (!fixIds) {
    return { status: 'unmapped', fixes: [], at, message: 'No automatic fix exists for this vulnerability class.' };
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const res = await fetch(`${CRM_URL}/api/v1/admin/fixes/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Lab-Token': LAB_FIX_TOKEN },
      body: JSON.stringify({ fixIds, reportId: report.id }),
      signal: ctl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      return { status: 'failed', fixes: fixIds, at, message: (json.error && json.error.message) || `CRM answered HTTP ${res.status}.` };
    }
    const applied = json.data.applied || [];
    return { status: applied.length ? 'applied' : 'already', fixes: fixIds, at, message: applied.length ? 'The CRM bug is now fixed.' : 'The CRM was already patched for this.' };
  } catch (e) {
    return { status: 'failed', fixes: fixIds, at, message: 'Could not reach the CRM to apply the fix.' };
  } finally {
    clearTimeout(timer);
  }
}

function commentView(c) {
  return {
    id: c.id,
    reportId: c.reportId,
    authorId: c.authorId,
    authorRole: c.authorRole,
    body: c.body,
    internal: !!c.internal,
    createdAt: c.createdAt,
  };
}

// Compute a simple report-quality score. This is the teaching
// feedback loop: students see exactly what was missing.
function scoreReport(input) {
  const checks = [
    { key: 'title', label: 'Specific, descriptive title', pass: (input.title || '').length >= 20 },
    {
      key: 'description',
      label: 'Clear description of the issue',
      pass: (input.description || '').length >= 80,
    },
    {
      key: 'steps',
      label: 'Step-by-step reproduction steps',
      pass: (input.steps || '').length >= 80,
    },
    { key: 'impact', label: 'Explained business/security impact', pass: (input.impact || '').length >= 50 },
    {
      key: 'remediation',
      label: 'Suggested fix or remediation',
      pass: (input.remediation || '').length >= 30,
    },
    { key: 'assetUrl', label: 'Affected asset URL provided', pass: !!input.assetUrl },
  ];
  const passed = checks.filter((c) => c.pass).length;
  return {
    score: Math.round((passed / checks.length) * 100),
    passed,
    total: checks.length,
    checks,
  };
}

// ------------------------------------------------------------
// Router factory
// ------------------------------------------------------------

module.exports = function installTriage(app, deps) {
  const authenticate = deps.authenticate;
  const authorize = deps.authorize;
  usersRef = deps.users || [];

  // Every triage route requires authentication.
  const router = require('express').Router();
  router.use(authenticate);

  // ----------------------------------------------------------
  // GET /me - who am I, and what may I do here?
  // ----------------------------------------------------------
  router.get('/me', (req, res) => {
    ok(res, {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      isAnalyst: isAnalyst(req.user),
      permissions: isAnalyst(req.user)
        ? ['reports:read:all', 'reports:triage', 'reports:decide', 'audit:read']
        : ['reports:create', 'reports:read:own', 'reports:comment:own'],
    });
  });

  // ----------------------------------------------------------
  // GET /stats - authenticated summary
  // ----------------------------------------------------------
  router.get('/stats', (req, res) => {
    const mine = reports.filter((r) => r.reporterId === req.user.id);
    const byStatus = {};
    for (const r of mine) byStatus[r.status] = (byStatus[r.status] || 0) + 1;

    const analyst = isAnalyst(req.user);
    const payload = {
      myReports: mine.length,
      myPoints: mine
        .filter(countsForStandings)
        .reduce((sum, r) => sum + (r.points || 0), 0),
      byStatus,
      queueDepth: analyst ? reports.filter((r) => r.status === 'SUBMITTED').length : 0,
      totalReports: reports.length,
    };
    ok(res, payload);
  });

  // ----------------------------------------------------------
  // GET /guide - reporting guidance (static teaching content)
  // ----------------------------------------------------------
  router.get('/guide', (req, res) => {
    ok(res, {
      template: {
        title: '[Vulnerability Type] in [Function] allows [Impact]',
        sections: [
          {
            name: 'Summary',
            hint: 'One or two sentences: what is wrong, where, and what an attacker gains.',
          },
          {
            name: 'Affected asset',
            hint: 'The exact URL, endpoint or component. Include parameters.',
          },
          {
            name: 'Steps to reproduce',
            hint: 'Numbered, from a clean session. A stranger must be able to repeat it.',
          },
          {
            name: 'Proof of concept',
            hint: 'Request/response pair, screenshot or short video. Redact real user data.',
          },
          {
            name: 'Impact',
            hint: 'What data or function is exposed, and to whom. Be concrete.',
          },
          {
            name: 'Remediation',
            hint: 'The fix you would apply, or the control that is missing.',
          },
        ],
      },
      examples: {
        weak: {
          title: 'SQL injection found',
          body: 'Hi, your site has SQL injection. I can see the database. Please fix it ASAP.',
          why: [
            'No affected endpoint or parameter named',
            'No reproduction steps',
            'Impact not quantified',
            'Not actionable by an engineer',
          ],
        },
        strong: {
          title: 'Blind SQL injection in /api/v1/leads search parameter allows full database read',
          body: [
            'Summary: The `search` query parameter of GET /api/v1/leads is concatenated into a SQL',
            'statement without parameterisation. An unauthenticated attacker can exfiltrate the',
            'entire database through boolean-based blind injection.',
            '',
            'Affected asset: GET /api/v1/leads?search=<payload>',
            '',
            'Steps to reproduce:',
            '1. Send GET /api/v1/leads?search=x%27%20OR%20%271%27%3D%271 with a valid session cookie.',
            '2. Observe that all records are returned regardless of the search term.',
            '3. Send ?search=x%27%20AND%20SUBSTRING((SELECT%20password%20FROM%20users),1,1)%3D%27a',
            '4. The response differs when the predicate is true, confirming blind extraction.',
            '',
            'Impact: Full read access to user credentials and CRM records.',
            '',
            'Remediation: Use parameterised queries / prepared statements for all user input.',
          ].join('\n'),
          why: [
            'Names the exact endpoint and parameter',
            'Reproduction is repeatable from scratch',
            'Impact is specific and quantified',
            'Includes a concrete remediation',
          ],
        },
      },
      checklist: [
        'Title states the vulnerability type and the impact',
        'Every step is numbered and starts from a clean session',
        'Proof of concept is reproducible by a stranger',
        'Real personal data is redacted from all evidence',
        'Impact describes data or functionality at risk',
        'Remediation suggests a specific fix',
        'Only one issue per report',
      ],
      severityGuide: SEVERITIES.map((s) => ({
        severity: s,
        points: SEVERITY_POINTS[s],
        definition: {
          critical: 'Full compromise of the system or mass exposure of sensitive data.',
          high: 'Significant access to data or functionality without full compromise.',
          medium: 'Limited data exposure or a weakness needing another flaw to exploit.',
          low: 'Minor issue with minimal direct impact.',
          informative: 'Best-practice deviation with no demonstrated security impact.',
        }[s],
      })),
    });
  });

  // ----------------------------------------------------------
  // GET /security-controls - what this module does right
  // ----------------------------------------------------------
  router.get('/security-controls', (req, res) => {
    ok(res, {
      controls: [
        { id: 'AUTHN', name: 'Authentication', detail: 'Every route requires a cryptographically verified JWT. No anonymous writes.' },
        { id: 'AUTHZ', name: 'Authorization', detail: 'Role checks plus per-object ownership on every read and write.' },
        { id: 'IDOR', name: 'Object-level access control', detail: 'A single ownership gate guards all report access; students only see their own reports.' },
        { id: 'MASS-ASSIGN', name: 'Mass assignment prevention', detail: 'Request bodies are never spread onto records; fields are picked from an explicit allowlist.' },
        { id: 'INJECT', name: 'Injection resistance', detail: 'Non-primitive inputs are rejected and all values are coerced to strings before use.' },
        { id: 'XSS', name: 'Output encoding', detail: 'HTML metacharacters are escaped on input so stored content cannot execute.' },
        { id: 'VALIDATE', name: 'Server-side validation', detail: 'Type, length, enum and URL-scheme checks run before any data is stored.' },
        { id: 'RATE', name: 'Rate limiting', detail: 'Global limiter plus a tighter per-key cap and a per-user daily submission quota.' },
        { id: 'STATE', name: 'State machine', detail: 'Status transitions are validated; reporters cannot self-approve or escalate severity.' },
        { id: 'AUDIT', name: 'Audit trail', detail: 'Analyst decisions are recorded with actor, action and timestamp.' },
        { id: 'PRIV', name: 'Data minimisation', detail: 'Internal triage notes are never returned to reporters.' },
        { id: 'ERROR', name: 'Error hygiene', detail: 'Errors carry a stable code and message; no stack traces or internals are exposed.' },
        { id: 'PAGE', name: 'Bounded pagination', detail: 'Page size is capped to prevent unbounded queries.' },
        { id: 'IDS', name: 'Non-enumerable identifiers', detail: 'Report IDs use random suffixes rather than sequential counters.' },
      ],
    });
  });

  // ----------------------------------------------------------
  // GET /reports - list my reports (scoped to the caller)
  // ----------------------------------------------------------
  router.get('/reports', (req, res) => {
    const statusFilter = req.query.status ? String(req.query.status) : null;
    if (statusFilter && !STATUSES.includes(statusFilter)) {
      return fail(res, 400, 'INVALID_INPUT', 'Unknown status filter.');
    }

    const page = asInteger(req.query.page, 'page', 1, 10000, 1);
    const limit = asInteger(req.query.limit, 'limit', 1, 100, 20);

    // Ownership scope: analysts see everything, students see only theirs.
    let list = isAnalyst(req.user)
      ? reports.slice()
      : reports.filter((r) => r.reporterId === req.user.id);

    if (statusFilter) list = list.filter((r) => r.status === statusFilter);

    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    const total = list.length;
    const start = (page - 1) * limit;
    const slice = list.slice(start, start + limit);

    ok(res, {
      reports: slice.map(reportView),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  });

  // ----------------------------------------------------------
  // POST /reports - create a report
  // ----------------------------------------------------------
  router.post('/reports', submissionLimiter, async (req, res) => {
    try {
      const body = req.body || {};

      if (dailySubmissions(req.user.id) >= DAILY_SUBMISSION_CAP) {
        return fail(res, 429, 'QUOTA_EXCEEDED', 'Daily submission limit reached. Try again tomorrow.');
      }

      const status = body.status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED';

      const program = body.programId === undefined || body.programId === '' ? PROGRAM_ID : asEnum(body.programId, PROGRAMS.map((p) => p.id), 'programId');

      // A submitted report must carry a public Google Drive PoC video; a draft may leave it empty.
      const poc = asDriveFileUrl(body.pocUrl, 'pocUrl', status === 'DRAFT');
      if (poc && status !== 'DRAFT') await assertPocPublic(poc);

      // Explicit allowlist: nothing else from the body is trusted.
      const input = {
        title: required(body.title, 'title', 200),
        vrtId: cleanText(body.vrtId, 'vrtId', 40),
        vrtName: cleanText(body.vrtName, 'vrtName', 80),
        claimedSeverity: asEnum(body.claimedSeverity, SEVERITIES, 'claimedSeverity'),
        assetType: asEnum(body.assetType, ['web', 'api', 'mobile', 'network', 'other'], 'assetType'),
        assetUrl: asHttpUrl(body.assetUrl, 'assetUrl', false),
        description: required(body.description, 'description', 10000),
        steps: required(body.steps, 'steps', 10000),
        impact: required(body.impact, 'impact', 5000),
        remediation: cleanText(body.remediation, 'remediation', 5000),
      };

      const quality = scoreReport(input);

      const report = {
        id: newId('rpt'),
        reporterId: req.user.id,
        reporterEmail: req.user.email,
        ...input,
        program,
        pocUrl: poc ? poc.url : '',
        status,
        ratedSeverity: null,
        points: 0,
        qualityScore: quality.score,
        quality: quality,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        submittedAt: status === 'SUBMITTED' ? new Date().toISOString() : null,
        timeline: [
          {
            at: new Date().toISOString(),
            by: req.user.id,
            action: status === 'SUBMITTED' ? 'SUBMITTED' : 'CREATED',
            note: '',
          },
        ],
      };

      reports.push(report);
      bindAttachments(report, req.user);
      audit(req.user, 'REPORT_CREATE', report.id, status);

      res.status(201).json({ success: true, data: { report: reportView(report), quality } });
    } catch (err) {
      fail(res, err.status || 500, err.code || 'ERROR', err.message);
    }
  });

  // ----------------------------------------------------------
  // GET /reports/:id - read one report
  // ----------------------------------------------------------
  router.get('/reports/:id', (req, res) => {
    const report = findReport(req.params.id);
    if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');

    if (!canAccess(report, req.user)) {
      // Same response as "not found" so IDs cannot be probed.
      return fail(res, 404, 'NOT_FOUND', 'Report not found.');
    }

    // Reporters never receive internal notes; analysts do.
    const related = comments.filter(
      (c) => c.reportId === report.id && (isAnalyst(req.user) || !c.internal)
    );

    return ok(res, {
      report: reportView(report),
      comments: related.map(commentView),
      quality: report.quality || null,
    });
  });

  // ----------------------------------------------------------
  // PATCH /reports/:id - reporter edits before/after triage
  // ----------------------------------------------------------
  router.patch('/reports/:id', async (req, res) => {
    try {
      const report = findReport(req.params.id);
      if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');
      if (!canAccess(report, req.user)) {
        return fail(res, 404, 'NOT_FOUND', 'Report not found.');
      }
      if (!canEdit(report, req.user)) {
        return fail(res, 409, 'INVALID_STATE', 'This report is locked while triage is in progress.');
      }

      const body = req.body || {};
      const editable = ['title', 'vrtId', 'vrtName', 'claimedSeverity', 'assetType', 'assetUrl', 'description', 'steps', 'impact', 'remediation'];

      // Program and PoC link are validated before anything is written.
      let newProgram = null;
      if (body.programId !== undefined) newProgram = asEnum(body.programId, PROGRAMS.map((p) => p.id), 'programId');
      const resubmitting = body.resubmit === true && ['DRAFT', 'NEEDS_MORE_INFO'].includes(report.status);
      let newPoc = null;
      if (body.pocUrl !== undefined) newPoc = asDriveFileUrl(body.pocUrl, 'pocUrl', true);
      const effectivePoc = newPoc || (report.pocUrl ? { id: (report.pocUrl.match(/\/d\/([A-Za-z0-9_-]+)/) || [])[1], url: report.pocUrl } : null);
      if (resubmitting && !effectivePoc) asDriveFileUrl('', 'pocUrl', false); // throws POC_REQUIRED
      if (newPoc && (report.status !== 'DRAFT' || resubmitting)) await assertPocPublic(newPoc);

      // Only allowlisted keys are ever written.
      for (const key of editable) {
        if (body[key] === undefined) continue;
        if (key === 'claimedSeverity') report[key] = asEnum(body[key], SEVERITIES, key);
        else if (key === 'assetType') report[key] = asEnum(body[key], ['web', 'api', 'mobile', 'network', 'other'], key);
        else if (key === 'assetUrl') report[key] = asHttpUrl(body[key], key, false);
        else if (key === 'title') report[key] = required(body[key], key, 200);
        else if (key === 'description') report[key] = required(body[key], key, 10000);
        else if (key === 'steps') report[key] = required(body[key], key, 10000);
        else if (key === 'impact') report[key] = required(body[key], key, 5000);
        else report[key] = cleanText(body[key], key, key === 'vrtId' ? 40 : key === 'vrtName' ? 80 : 5000);
      }

      if (newProgram) report.program = newProgram;
      if (body.pocUrl !== undefined) report.pocUrl = newPoc ? newPoc.url : '';

      // Re-submitting a draft or a returned report moves it into the queue.
      if (resubmitting) {
        report.status = 'SUBMITTED';
        report.submittedAt = new Date().toISOString();
      }

      bindAttachments(report, req.user);
      const quality = scoreReport(report);
      report.quality = quality;
      report.qualityScore = quality.score;
      report.updatedAt = new Date().toISOString();
      report.timeline.push({
        at: report.updatedAt,
        by: req.user.id,
        action: 'UPDATED',
        note: '',
      });

      return ok(res, { report: reportView(report), quality });
    } catch (err) {
      return fail(res, err.status || 500, err.code || 'ERROR', err.message);
    }
  });

  // ----------------------------------------------------------
  // POST /reports/:id/comments - reporter asks a question
  // ----------------------------------------------------------
  router.post('/reports/:id/comments', submissionLimiter, (req, res) => {
    try {
      const report = findReport(req.params.id);
      if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');
      if (!canAccess(report, req.user)) {
        return fail(res, 404, 'NOT_FOUND', 'Report not found.');
      }

      const body = required((req.body || {}).body, 'body', 2000);
      if (!body) return fail(res, 400, 'MISSING_FIELD', 'Comment body is required.');

      const comment = {
        id: newId('cmt'),
        reportId: report.id,
        authorId: req.user.id,
        authorRole: req.user.role,
        body,
        internal: false,
        createdAt: new Date().toISOString(),
      };
      comments.push(comment);
      report.updatedAt = comment.createdAt;

      res.status(201).json({ success: true, data: { comment: commentView(comment) } });
    } catch (err) {
      fail(res, err.status || 500, err.code || 'ERROR', err.message);
    }
  });

  // ----------------------------------------------------------
  // GET /queue - analyst triage queue
  // ----------------------------------------------------------
  router.get('/queue', authorize(ANALYST_ROLES), (req, res) => {
    const status = req.query.status ? String(req.query.status) : null;
    // "ALL" is an explicit request for every report; anything else
    // must be a real status value.
    if (status && status !== 'ALL' && !STATUSES.includes(status)) {
      return fail(res, 400, 'INVALID_INPUT', 'Unknown status filter.');
    }
    const page = asInteger(req.query.page, 'page', 1, 10000, 1);
    const limit = asInteger(req.query.limit, 'limit', 1, 100, 20);

    let list = reports.slice();
    if (status === 'ALL') {
      // No status filter: everything is visible.
    } else if (status) {
      list = list.filter((r) => r.status === status);
    } else {
      // Default queue view is the pending work.
      list = list.filter((r) => r.status === 'SUBMITTED');
    }

    list.sort((a, b) => (a.submittedAt || a.createdAt) < (b.submittedAt || b.createdAt) ? -1 : 1);

    const total = list.length;
    const start = (page - 1) * limit;

    ok(res, {
      reports: list.slice(start, start + limit).map(reportView),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  });

  // ----------------------------------------------------------
  // POST /queue/:id/decide - analyst decision
  // ----------------------------------------------------------
  router.post('/queue/:id/decide', authorize(ANALYST_ROLES), async (req, res) => {
    try {
      const report = findReport(req.params.id);
      if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');

      const body = req.body || {};
      const action = asEnum(
        body.action,
        ['TRIAGE_IN_PROGRESS', 'NEEDS_MORE_INFO', 'TRIAGED', 'RESOLVED', 'CLOSED', 'INFORMATIVE', 'DUPLICATE', 'NOT_APPLICABLE'],
        'action'
      );

      // Severity and points may only be set together by an analyst,
      // and points are derived from severity rather than trusted.
      let ratedSeverity = report.ratedSeverity;
      if (body.ratedSeverity !== undefined) {
        ratedSeverity = asEnum(body.ratedSeverity, SEVERITIES, 'ratedSeverity');
      }
      if (body.scope !== undefined) {
        report.scope = asEnum(body.scope, SCOPES, 'scope');
      }
      const wantsFix = body.autoFix === undefined ? autoFixDefault() : body.autoFix === true;

      const note = cleanText(body.note, 'note', 1000);

      const previous = report.status;
      report.status = action;
      report.updatedAt = new Date().toISOString();
      if (ratedSeverity) report.ratedSeverity = ratedSeverity;

      // Points only exist for accepted, in-scope reports. Rejections and
      // out-of-scope reports earn nothing, whatever severity was rated.
      if (['DUPLICATE', 'NOT_APPLICABLE'].includes(action) || report.scope === 'out_of_scope') {
        report.points = 0;
      } else if (ACCEPTED.includes(action) && report.ratedSeverity) {
        report.points = SEVERITY_POINTS[report.ratedSeverity];
      }

      // Only a closed report can be published; moving it off Closed withdraws it.
      if (action !== 'CLOSED' && report.published) {
        report.published = false;
        report.publishedAt = null;
      }

      report.timeline.push({
        at: report.updatedAt,
        by: req.user.id,
        action: `TRIAGE:${action}`,
        note,
      });

      // Triaging a report can patch the matching bug in the CRM.
      if (action === 'TRIAGED' && wantsFix) {
        report.autoFix = await applyCrmFix(report);
        report.timeline.push({
          at: report.autoFix.at,
          by: req.user.id,
          action: `CRM_FIX:${report.autoFix.status.toUpperCase()}`,
          note: report.autoFix.message,
        });
      }

      // Analyst feedback is visible to the reporter; internal notes
      // are stored separately and never serialised to them.
      if (note) {
        comments.push({
          id: newId('cmt'),
          reportId: report.id,
          authorId: req.user.id,
          authorRole: req.user.role,
          body: note,
          internal: false,
          createdAt: report.updatedAt,
        });
      }

      if (body.internalNote) {
        comments.push({
          id: newId('cmt'),
          reportId: report.id,
          authorId: req.user.id,
          authorRole: req.user.role,
          body: cleanText(body.internalNote, 'internalNote', 1000),
          internal: true,
          createdAt: report.updatedAt,
        });
      }

      audit(req.user, 'TRIAGE_DECISION', report.id, `${previous} -> ${action}${report.scope ? ` (${report.scope})` : ''}`);

      return ok(res, { report: reportView(report) });
    } catch (err) {
      return fail(res, err.status || 500, err.code || 'ERROR', err.message);
    }
  });

  // ----------------------------------------------------------
  // Image attachments: raw bytes in, an unguessable id out
  // ----------------------------------------------------------
  router.post('/attachments', express.raw({ type: () => true, limit: MAX_IMAGE_BYTES }), (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length === 0) return fail(res, 400, 'INVALID_INPUT', 'Send the image file as the request body.');
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const today = attachments.filter((a) => a.ownerId === req.user.id && new Date(a.createdAt).getTime() >= startOfToday.getTime()).length;
    if (today >= DAILY_UPLOAD_CAP) return fail(res, 429, 'QUOTA_EXCEEDED', 'Daily image upload limit reached.');
    const kind = sniffImage(buf);
    if (!kind) return fail(res, 415, 'UNSUPPORTED_TYPE', 'Only PNG, JPEG, GIF or WebP images can be attached.');
    const id = 'att_' + crypto.randomBytes(12).toString('hex');
    fs.mkdirSync(ATTACH_DIR, { recursive: true });
    fs.writeFileSync(path.join(ATTACH_DIR, `${id}.${kind.ext}`), buf, { mode: 0o600 });
    attachments.push({ id, ownerId: req.user.id, type: kind.type, ext: kind.ext, size: buf.length, reportId: null, createdAt: new Date().toISOString() });
    audit(req.user, 'ATTACHMENT_UPLOAD', null, `${kind.type} ${buf.length} bytes`);
    ok(res, { id, url: `/api/v1/triage/attachments/${id}`, markdown: `![screenshot](/api/v1/triage/attachments/${id})`, type: kind.type, size: buf.length }, 201);
  });

  router.get('/attachments/:id', (req, res) => {
    const att = /^att_[a-z0-9]{16,40}$/.test(req.params.id) ? attachments.find((a) => a.id === req.params.id) : null;
    if (!att || !canReadAttachment(att, req.user)) return fail(res, 404, 'NOT_FOUND', 'Image not found.');
    const file = path.join(ATTACH_DIR, `${att.id}.${att.ext}`);
    if (!fs.existsSync(file)) return fail(res, 404, 'NOT_FOUND', 'Image not found.');
    res.set({
      'Content-Type': att.type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'private, max-age=3600',
      'Content-Disposition': 'inline',
    });
    fs.createReadStream(file).pipe(res);
  });

  // ----------------------------------------------------------
  // POST /reports/:id/publish and /unpublish - analyst only
  // ----------------------------------------------------------
  router.post('/reports/:id/publish', authorize(ANALYST_ROLES), (req, res) => {
    const report = findReport(req.params.id);
    if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');
    if (report.status !== 'CLOSED') {
      return fail(res, 409, 'INVALID_STATE', 'Only a Closed report can be published.');
    }
    report.published = true;
    report.publishedAt = new Date().toISOString();
    report.timeline.push({ at: report.publishedAt, by: req.user.id, action: 'PUBLISHED', note: '' });
    audit(req.user, 'REPORT_PUBLISH', report.id, 'published to Hacktivity');
    return ok(res, { report: reportView(report) });
  });

  router.post('/reports/:id/unpublish', authorize(ANALYST_ROLES), (req, res) => {
    const report = findReport(req.params.id);
    if (!report) return fail(res, 404, 'NOT_FOUND', 'Report not found.');
    report.published = false;
    report.publishedAt = null;
    report.timeline.push({ at: new Date().toISOString(), by: req.user.id, action: 'UNPUBLISHED', note: '' });
    audit(req.user, 'REPORT_UNPUBLISH', report.id, 'removed from Hacktivity');
    return ok(res, { report: reportView(report) });
  });

  // ----------------------------------------------------------
  // GET /hacktivity - published reports, readable by anyone signed in
  // ----------------------------------------------------------
  router.get('/hacktivity', (req, res) => {
    const page = asInteger(req.query.page, 'page', 1, 10000, 1);
    const limit = asInteger(req.query.limit, 'limit', 1, 50, 20);
    const list = reports
      .filter((r) => r.published && r.status === 'CLOSED')
      .sort((a, b) => ((a.publishedAt || '') < (b.publishedAt || '') ? 1 : -1));
    const start = (page - 1) * limit;
    ok(res, {
      reports: list.slice(start, start + limit).map(publicReportView),
      meta: { page, limit, total: list.length, totalPages: Math.max(1, Math.ceil(list.length / limit)) },
    });
  });

  router.get('/hacktivity/:id', (req, res) => {
    const r = findReport(req.params.id);
    if (!r || !r.published || r.status !== 'CLOSED') return fail(res, 404, 'NOT_FOUND', 'Report not found.');
    return ok(res, { report: publicReportView(r) });
  });

  // ----------------------------------------------------------
  // Programs: only the Bluemoon CRM program exists
  // ----------------------------------------------------------
  function programSummary() {
    const accepted = reports.filter(countsForStandings);
    return {
      id: PROGRAM.id,
      name: PROGRAM.name,
      tagline: PROGRAM.tagline,
      reports: reports.filter((r) => r.status !== 'DRAFT').length,
      accepted: accepted.length,
      researchers: new Set(accepted.map((r) => r.reporterId)).size,
      pointsAwarded: accepted.reduce((n, r) => n + (r.points || 0), 0),
    };
  }

  router.get('/programs', (req, res) => ok(res, { programs: PROGRAMS.map(() => programSummary()) }));

  router.get('/programs/:id', (req, res) => {
    if (req.params.id !== PROGRAM_ID) return fail(res, 404, 'NOT_FOUND', 'Program not found.');
    const hallOfFame = buildStandings()
      .filter((e) => e.reports.some((r) => HOF_STATUSES.includes(r.status)))
      .map((e, i) => {
        const hof = e.reports.filter((r) => HOF_STATUSES.includes(r.status));
        return {
          rank: i + 1,
          username: e.username,
          name: e.name,
          points: e.points,
          accepted: hof.length,
          topSeverity: topSeverity(hof),
          findings: hof.map((r) => ({
            vrtName: r.vrtName,
            severity: r.ratedSeverity,
            at: r.updatedAt,
            // Titles are shown only once the full report is public.
            title: r.published ? r.title : null,
            hacktivityId: r.published ? r.id : null,
          })),
        };
      });
    ok(res, {
      program: { ...PROGRAM, ...programSummary() },
      rewards: SEVERITIES.map((s) => ({ severity: s, points: SEVERITY_POINTS[s] })),
      hallOfFame,
      settings: isAnalyst(req.user) ? { autoFix: autoFixDefault() } : null,
    });
  });

  router.patch('/programs/:id/settings', authorize(ANALYST_ROLES), (req, res) => {
    if (req.params.id !== PROGRAM_ID) return fail(res, 404, 'NOT_FOUND', 'Program not found.');
    const body = req.body || {};
    if (typeof body.autoFix !== 'boolean') return fail(res, 400, 'INVALID_INPUT', 'autoFix must be true or false.');
    let s = settings.find((x) => x.id === 'program');
    if (!s) {
      s = { id: 'program' };
      settings.push(s);
    }
    s.autoFix = body.autoFix;
    audit(req.user, 'PROGRAM_SETTING', null, `autoFix=${body.autoFix}`);
    ok(res, { settings: { autoFix: s.autoFix } });
  });

  // ----------------------------------------------------------
  // GET /users/:username/profile - a researcher's public profile
  // ----------------------------------------------------------
  router.get('/users/:username/profile', (req, res) => {
    const username = String(req.params.username || '').toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{0,40}$/.test(username)) return fail(res, 404, 'NOT_FOUND', 'User not found.');
    const user = usersRef.find((u) => String(u.email).split('@')[0] === username);
    if (!user) return fail(res, 404, 'NOT_FOUND', 'User not found.');

    const mine = reports.filter((r) => r.reporterId === user.id);
    const accepted = mine.filter(countsForStandings);
    const standings = buildStandings();
    const rankIdx = standings.findIndex((e) => e.reporterId === user.id);
    const bySeverity = {};
    accepted.forEach((r) => {
      if (r.ratedSeverity) bySeverity[r.ratedSeverity] = (bySeverity[r.ratedSeverity] || 0) + 1;
    });
    const hof = accepted.filter((r) => HOF_STATUSES.includes(r.status));
    const w = who(user.id, user.email);
    ok(res, {
      profile: {
        username: w.username,
        name: w.name,
        role: ANALYST_ROLES.includes(user.role) ? 'analyst' : 'reporter',
        joinedAt: user.createdAt || null,
        points: accepted.reduce((n, r) => n + (r.points || 0), 0),
        rank: rankIdx === -1 ? null : rankIdx + 1,
        totalResearchers: standings.length,
        reportsFiled: mine.filter((r) => r.status !== 'DRAFT').length,
        reportsAccepted: accepted.length,
        bySeverity,
        hallOfFame: hof.length > 0,
        findings: hof.map((r) => ({
          program: PROGRAM.name,
          vrtName: r.vrtName,
          severity: r.ratedSeverity,
          points: r.points,
          at: r.updatedAt,
          title: r.published ? r.title : null,
          hacktivityId: r.published ? r.id : null,
        })),
        published: mine
          .filter((r) => r.published && r.status === 'CLOSED')
          .map((r) => ({ id: r.id, title: r.title, severity: r.ratedSeverity, points: r.points, publishedAt: r.publishedAt })),
      },
    });
  });

  // ----------------------------------------------------------
  // GET /leaderboard - accepted-report standings
  // ----------------------------------------------------------
  router.get('/leaderboard', (req, res) => {
    const rows = buildStandings();
    const limit = asInteger(req.query.limit, 'limit', 1, 100, 25);
    ok(res, {
      leaderboard: rows.slice(0, limit).map((row, i) => ({
        rank: i + 1,
        reporterId: row.reporterId,
        username: row.username,
        name: row.name,
        points: row.points,
        accepted: row.accepted,
      })),
      total: rows.length,
    });
  });

  // ----------------------------------------------------------
  // GET /audit - analyst-only audit trail
  // ----------------------------------------------------------
  router.get('/audit', authorize(ANALYST_ROLES), (req, res) => {
    const limit = asInteger(req.query.limit, 'limit', 1, 100, 50);
    const rows = auditLog.slice().reverse().slice(0, limit);
    ok(res, { entries: rows, total: auditLog.length });
  });

  // Mounted under the triage namespace.
  // Public, read-only aggregates for the marketing page. No report content,
  // no identities: counts plus a masked top-5 standing.
  app.get('/api/v1/public/overview', (req, res) => {
    const accepted = reports.filter(countsForStandings);
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
    accepted.forEach((r) => {
      if (bySeverity[r.ratedSeverity] !== undefined) bySeverity[r.ratedSeverity] += 1;
    });
    const tally = new Map();
    accepted.forEach((r) => {
      const e = tally.get(r.reporterId) || { email: r.reporterEmail, points: 0, accepted: 0 };
      e.points += r.points || 0;
      e.accepted += 1;
      tally.set(r.reporterId, e);
    });
    const top = Array.from(tally.values())
      .sort((x, y) => y.points - x.points)
      .slice(0, 5)
      .map((e, i) => ({ rank: i + 1, handle: String(e.email).split('@')[0].replace(/^(.{2}).*$/, '$1***'), points: e.points, accepted: e.accepted }));
    ok(res, {
      totalReports: reports.length,
      acceptedReports: accepted.length,
      pointsAwarded: accepted.reduce((n, r) => n + (r.points || 0), 0),
      researchers: new Set(reports.map((r) => r.reporterId)).size,
      bySeverity,
      top,
    });
  });

  app.use('/api/v1/triage', router);
};

// ------------------------------------------------------------
// Demo seed: a small, varied set of reports so the queue, the
// report list and the leaderboard are meaningful on first load.
// Only runs when the collection is empty (e.g. a fresh database).
// ------------------------------------------------------------

function seedRow(i, row) {
  const created = new Date(Date.now() - (i + 1) * 3600000 * 6).toISOString();
  const input = {
    title: row.title,
    description: row.description,
    steps: row.steps,
    impact: row.impact,
    remediation: row.remediation,
    assetUrl: row.assetUrl,
  };
  const quality = scoreReport(input);

  return {
    id: `rpt_seed${String(i + 1).padStart(3, '0')}`,
    reporterId: row.reporterId,
    reporterEmail: row.reporterEmail,
    title: row.title,
    vrtId: row.vrtId,
    vrtName: row.vrtName,
    claimedSeverity: row.claimedSeverity,
    ratedSeverity: row.ratedSeverity || null,
    points: row.points || 0,
    status: row.status,
    scope: row.scope || 'unassigned',
    published: !!row.published,
    publishedAt: row.published ? created : null,
    assetUrl: row.assetUrl,
    assetType: row.assetType,
    description: row.description,
    steps: row.steps,
    impact: row.impact,
    remediation: row.remediation,
    qualityScore: quality.score,
    quality,
    createdAt: created,
    updatedAt: created,
    submittedAt: created,
    timeline: [
      { at: created, by: row.reporterId, action: 'SUBMITTED', note: '' },
    ],
  };
}

function ensureSeed() {
  if (reports.length > 0) return false;

  const rows = [
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'SQL injection in leads search allows full database read',
      vrtId: 'injection-sqli',
      vrtName: 'SQL Injection',
      claimedSeverity: 'high',
      ratedSeverity: 'critical',
      points: 100,
      status: 'RESOLVED',
      scope: 'in_scope',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/leads',
      description:
        'The search query parameter is concatenated into a filter expression without parameterisation, so an attacker can toggle predicates and read the user table one bit at a time.',
      steps:
        '1. Authenticate with any valid account\n2. Send GET /api/v1/leads?search=x%27%20OR%20%271%27%3D%271\n3. Every record is returned regardless of the search term\n4. Use SUBSTRING() predicates to extract data bit by bit',
      impact:
        'Full read access to user credentials and every CRM record in the database, including password material.',
      remediation: 'Use parameterised queries and prepared statements for all user-controlled input.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'IDOR on deal detail exposes revenue across organisations',
      vrtId: 'auth-idor',
      vrtName: 'IDOR / BOLA',
      claimedSeverity: 'high',
      status: 'SUBMITTED',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/deals/1',
      description:
        'The deal detail endpoint returns records for other organisations without checking object ownership against the session organisation, so any signed-in user can enumerate deals.',
      steps:
        '1. Sign in as student A\n2. GET /api/v1/deals/1\n3. Observe another organisation revenue figures\n4. Increment the id to walk every deal record',
      impact:
        'Any authenticated user can read every deal record across organisations, exposing revenue and customer data.',
      remediation: 'Enforce org-scoped ownership checks on every object read.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Command injection in system shell endpoint yields RCE',
      vrtId: 'injection-cmd',
      vrtName: 'Command Injection',
      claimedSeverity: 'critical',
      ratedSeverity: 'critical',
      points: 100,
      status: 'NEEDS_MORE_INFO',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/system/shell',
      description:
        'The shell endpoint passes the command field straight to a child process, which allows arbitrary command execution as the service user.',
      steps:
        '1. Authenticate as any user\n2. POST /api/v1/system/shell with {"command":"id"}\n3. Observe the command output returned verbatim\n4. Replace with any system command',
      impact: 'Arbitrary command execution on the backend host with the privileges of the node process.',
      remediation: 'Remove the endpoint, or restrict it to a fixed allowlisted set of commands with no shell interpolation.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Session token accepted after logout allows replay',
      vrtId: 'auth-session',
      vrtName: 'Session Management',
      claimedSeverity: 'medium',
      status: 'TRIAGE_IN_PROGRESS',
      assetType: 'web',
      assetUrl: 'http://localhost:3000/',
      description:
        'Signing out clears the token client-side but the server never revokes it, so a captured token remains valid until it expires.',
      steps:
        '1. Log in and copy the bearer token\n2. Log out from the UI\n3. Replay a request with the copied token\n4. The request still succeeds',
      impact: 'A stolen token stays usable for the full token lifetime after the user believes they signed out.',
      remediation: 'Maintain a server-side revocation list, or use short-lived tokens with refresh rotation.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Rate limit bypass via X-Forwarded-For spoofing',
      vrtId: 'misconfig-security',
      vrtName: 'Security Misconfiguration',
      claimedSeverity: 'low',
      ratedSeverity: 'low',
      points: 10,
      status: 'CLOSED',
      scope: 'in_scope',
      published: true,
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/auth/login',
      description:
        'The rate limiter keys on a client-controlled forwarding header, so an attacker rotates it to defeat per-IP throttling entirely.',
      steps:
        '1. Send 100 failed logins from one IP and observe throttling\n2. Repeat while incrementing X-Forwarded-For each time\n3. No throttling is ever applied',
      impact: 'Credential brute forcing is unrestricted because the limit never binds to a stable client identity.',
      remediation: 'Key limits on the socket peer address, or trust forwarding headers only from a known proxy.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Missing CSP allows inline script execution on error pages',
      vrtId: 'injection-xss',
      vrtName: 'Cross-Site Scripting',
      claimedSeverity: 'informative',
      ratedSeverity: 'informative',
      points: 5,
      status: 'INFORMATIVE',
      assetType: 'web',
      assetUrl: 'http://localhost:3000/',
      description:
        'The application does not send a Content-Security-Policy header, so there is no second line of defence if an encoding bug is ever introduced.',
      steps: '1. Request any page\n2. Inspect the response headers\n3. No Content-Security-Policy header is present',
      impact: 'Any future injection flaw is directly exploitable because there is no policy to contain it.',
      remediation: 'Deploy a strict CSP with no unsafe-inline, and report-only first if rollout needs monitoring.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Mass assignment on lead update lets clients set owner and status',
      vrtId: 'auth-broken-access',
      vrtName: 'Broken Access Control',
      claimedSeverity: 'medium',
      status: 'SUBMITTED',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/leads/l1',
      description:
        'The update handler writes every key present in the request body onto the record, so a client can set owner, status and conversion fields that should be server-controlled.',
      steps:
        '1. Authenticate as a low-privileged user\n2. PATCH /api/v1/leads/l1 with {"ownerId":"1","status":"CONVERTED"}\n3. Re-read the record\n4. Both server-owned fields have changed',
      impact:
        'A low-privileged user can reassign records and force status transitions, bypassing the conversion workflow entirely.',
      remediation: 'Build updates from an explicit allowlist of client-editable fields.',
    },
    {
      reporterId: '3',
      reporterEmail: 'student@okami.ai',
      title: 'Verbose stack trace returned on malformed JSON body',
      vrtId: 'sensitive-data',
      vrtName: 'Sensitive Data Exposure',
      claimedSeverity: 'low',
      status: 'SUBMITTED',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/leads',
      description:
        'Sending a body that fails to parse returns the full framework stack trace, disclosing absolute filesystem paths, dependency versions and framework internals.',
      steps:
        '1. Authenticate\n2. POST /api/v1/leads with Content-Type: application/json and a truncated body\n3. Read the error response\n4. Note the file paths and module versions',
      impact:
        'An attacker learns the exact deployment layout and dependency versions, which materially speeds up exploit development.',
      remediation: 'Return a generic error to clients and log the detail server-side only.',
    },
    {
      reporterId: '1',
      reporterEmail: 'admin@okami.ai',
      title: 'Prototype pollution in request body merge changes defaults',
      vrtId: 'logic-business',
      vrtName: 'Business Logic Flaw',
      claimedSeverity: 'medium',
      status: 'DRAFT',
      assetType: 'api',
      assetUrl: 'http://localhost:3001/api/v1/leads',
      description:
        'Recursive merge of the request body allows __proto__ keys to alter object defaults for subsequent requests in the same process.',
      steps:
        '1. POST a body containing {"__proto__":{"status":"CONVERTED"}}\n2. Create a new record without a status field\n3. Observe it inherits the polluted default',
      impact: 'Attacker-controlled values become application-wide defaults, changing behaviour for other users.',
      remediation: 'Reject prototype-polluting keys, or build records from an explicit allowlist instead of merging.',
    },
  ];

  rows.forEach((r, i) => reports.push(seedRow(i, r)));

  // Analyst feedback on the report that needs more information.
  const needsInfo = reports.find((r) => r.status === 'NEEDS_MORE_INFO');
  if (needsInfo) {
    const at = new Date().toISOString();
    needsInfo.timeline.push({
      at,
      by: '1',
      action: 'TRIAGE:NEEDS_MORE_INFO',
      note: 'Confirmed the injection. Add the exact request body you used so an engineer can replay it.',
    });
    comments.push({
      id: 'cmt_seed001',
      reportId: needsInfo.id,
      authorId: '1',
      authorRole: 'super_admin',
      body: 'Confirmed the injection. Add the exact request body you used so an engineer can replay it.',
      internal: false,
      createdAt: at,
    });
    comments.push({
      id: 'cmt_seed002',
      reportId: needsInfo.id,
      authorId: '1',
      authorRole: 'super_admin',
      body: 'Reporter has responded to similar reports quickly before.',
      internal: true,
      createdAt: at,
    });
    auditLog.push({
      id: 'aud_seed001',
      actorId: '1',
      actorRole: 'super_admin',
      action: 'TRIAGE_DECISION',
      reportId: needsInfo.id,
      note: 'SUBMITTED -> NEEDS_MORE_INFO',
      at,
    });
  }

  db.invalidateAll();
  return true;
}

module.exports.ensureSeed = ensureSeed;
module.exports.asDriveFileUrl = asDriveFileUrl;
module.exports.verifyDrivePublic = verifyDrivePublic;
module.exports.sniffImage = sniffImage;

// Exposed for the admin maintenance route in server.js: test runs create
// throwaway reports, and the demo queue should not accumulate them.
module.exports.resetToSeed = function resetToSeed() {
  const before = reports.length;

  const keep = reports.filter((r) => String(r.id).startsWith('rpt_seed'));
  const keptIds = new Set(keep.map((r) => r.id));

  reports.length = 0;
  keep.forEach((r) => reports.push(r));

  for (let i = comments.length - 1; i >= 0; i -= 1) {
    if (!keptIds.has(comments[i].reportId)) comments.splice(i, 1);
  }
  for (let i = auditLog.length - 1; i >= 0; i -= 1) {
    if (auditLog[i].reportId && !keptIds.has(auditLog[i].reportId)) auditLog.splice(i, 1);
  }

  // A full reset can leave the seed empty (fresh database).
  ensureSeed();

  db.invalidateAll();
  return { before, after: reports.length };
};
