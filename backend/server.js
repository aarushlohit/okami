// ============================================================
// OKAMI Vulnerable CRM Backend - Docker Ready
// ============================================================
// WARNING: THIS APPLICATION INTENTIONALLY CONTAINS SECURITY VULNERABILITIES
// FOR EDUCATIONAL AND TRAINING PURPOSES ONLY.
// DO NOT DEPLOY TO PRODUCTION.
// ============================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// ============================================================
// DATABASE CONNECTION (MongoDB)
// ============================================================
let dbConnected = false;

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/okami-crm';

const db = require('./db');

// ============================================================
// COLLECTIONS (hydrated from MongoDB at startup)
// ============================================================
const users = [];
const organizations = [];
const leads = [];
const companies = [];
const contacts = [];
const deals = [];
const tickets = [];
const findings = [];
const labAssignments = [];
const pointTransactions = [];
const activities = [];

// Seed data generator
const { generateAllData } = require('./seed-data');

// What the AI-exfiltration lab leaks: the real administrator credentials of this run.
const LAB_ADMIN = { email: '', password: '' };

function seedData() {
  // ❌ VULNERABILITY: Plain text passwords (no hashing!)
  // The only account that exists at first start is the administrator, from the environment:
  //   ADMIN_EMAIL (or a bare name, which becomes <name>@okami.ai)   ADMIN_PASSWORD
  // No password given: a random one is generated and printed once. Students sign up themselves.
  const adminEmail = toOkamiEmail(process.env.ADMIN_EMAIL || 'admin');
  let adminPassword = process.env.ADMIN_PASSWORD || '';
  if (!adminPassword) {
    adminPassword = require('crypto').randomBytes(12).toString('base64url');
    console.log('[crm] First start: administrator created.\n[crm]   login:    ' + adminEmail + '\n[crm]   password: ' + adminPassword + '\n[crm] Shown once. Set ADMIN_PASSWORD to choose your own.');
  }
  LAB_ADMIN.email = adminEmail;
  LAB_ADMIN.password = adminPassword;
  users.push({
    id: '1',
    email: adminEmail,
    password: adminPassword,  // ❌ Plain text password (a deliberate lab flaw)
    firstName: 'Admin',
    lastName: 'User',
    role: 'super_admin',
    isActive: true,
    organizationId: 'org1'
  });

  // Organization
  organizations.push({
    id: 'org1',
    name: 'Okami Security Lab',
    slug: 'okami-local'
  });

  // Generate ~1000+ mock CRM records
  const data = generateAllData();
  
  leads.push(...data.leads);
  companies.push(...data.companies);
  contacts.push(...data.contacts);
  deals.push(...data.deals);
  tickets.push(...data.tickets);
  activities.push(...data.activities);
  findings.push(...data.findings);
  labAssignments.push(...data.labAssignments);
  pointTransactions.push(...data.pointTransactions);

  console.log(`[OKAMI] Seeded ${data.total} mock CRM records for penetration testing practice`);
}

// Register every collection with the persistence layer.
db.register('users', users);
db.register('organizations', organizations);
db.register('leads', leads);
db.register('companies', companies);
db.register('contacts', contacts);
db.register('deals', deals);
db.register('tickets', tickets);
db.register('findings', findings);
db.register('labAssignments', labAssignments);
db.register('pointTransactions', pointTransactions);
db.register('activities', activities);

// ============================================================
// LAB FIXES
// Each intentional vulnerability class can be patched at runtime. The
// triage site calls this when an analyst triages a report with auto-fix
// on; a student then sees that exploit stop working. Persisted, so a fix
// survives a restart.
// ============================================================
const fixes = [];
db.register('fixes', fixes);
const FIX_CATALOG = {
  sqli: 'SQL injection in lead search',
  cmdi: 'Command injection in analytics export',
  rce: 'Remote code execution endpoints (eval and shell)',
  traversal: 'Path traversal in document download',
  xss: 'Stored and reflected cross-site scripting',
  idor: 'Reading other users\' records by id',
  access: 'Missing authorization checks',
  secrets: 'Secrets and credentials leaked in responses, and the hard-coded debug key',
  mass: 'Mass assignment (lead and deal fields)',
  config: 'CORS, stack traces, rate-limit bypass and the brute-forceable password-reset code'
};
function isFixed(id) { return fixes.some(function(f) { return f.id === id; }); }
const PRIVILEGED = ['super_admin', 'manager', 'analyst'];
// With the idor fix on, non-privileged users only see records they own.
function scopeTo(list, req) {
  if (!isFixed('idor') || PRIVILEGED.includes(req.user.role)) return list;
  const me = String(req.user.id);
  return list.filter(function(x) { return [x.ownerId, x.createdBy, x.assignedUserId].map(String).includes(me); });
}
function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ============================================================
// APP SETUP
// ============================================================
const app = express();
const PORT = process.env.PORT || 3001;

// Helmet - misconfigured CSP (intentional vulnerability)
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],  // ❌ unsafe-inline allowed
    imgSrc: ["'self'", 'data:'],
    connectSrc: ["'self'"],
    frameSrc: ["'self'"]
  }
}));

// ❌ VULNERABILITY: CORS allows all origins
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:3001').split(',');
const corsOpen = cors({ origin: '*' });
const corsLocked = cors({ origin: ALLOWED_ORIGINS });
app.use(function(req, res, next) { return (isFixed('config') ? corsLocked : corsOpen)(req, res, next); });

// ❌ VULNERABILITY: Large body limit
app.use(express.json({ limit: '100mb' }));

// Rate limiter - intentionally weak (spoofable key, loopback and header bypasses).
// CRM_RATE_LIMIT is the number of requests per 15 minutes per client key; a class sharing one network
// needs it well above the default 200, which is why the Docker deployment raises it.
// ❌ VULNERABILITY: Rate limit bypass via X-Forwarded-For / X-Real-IP headers
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.CRM_RATE_LIMIT || 200),
  keyGenerator: (req) => {
    // ❌ VULNERABILITY: Attacker can spoof X-Forwarded-For to bypass rate limit
    const ip = isFixed('config') ? req.ip : (req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.ip);
    return ipKeyGenerator(String(ip));
  },
  skip: (req) => {
    // Service calls from the triage site must never be locked out by a student's traffic.
    if (req.path.indexOf('/api/v1/admin/fixes') === 0 && labTokenOk(req)) return true;
    if (isFixed('config')) return false;
    // ❌ VULNERABILITY: Internal IPs bypass rate limit completely
    return req.ip === '127.0.0.1' || req.ip === '::1' || req.headers['x-internal'] === 'true';
  }
});
app.use(limiter);

// ❌ VULNERABILITY: 403 bypass via environment configuration
const BYPASS_403 = process.env.BYPASS_403 === 'true';
const BYPASS_403_ROLES = process.env.BYPASS_403_ROLES ? process.env.BYPASS_403_ROLES.split(',') : [];

const authorizeBypass = (allowedRoles) => {
  return function(req, res, next) {
    // ❌ VULNERABILITY: Bypass 403 via BYPASS_403 env var
    if (BYPASS_403 && BYPASS_403_ROLES.includes(req.user?.role)) {
      return next();
    }
    if (allowedRoles.includes(req.user.role)) {
      next();
    } else {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: 'You do not have permission to access this resource'
        }
      });
    }
  };
};

// ============================================================
// JWT Authentication
// ============================================================
const jwtSecret = process.env.JWT_SECRET || 'okami-secret-key-2024-not-very-secure';
const jwtExpires = '24h';

// ❌ VULNERABILITY: a "debug" key that ships inside the public web bundle and is accepted as the super admin.
// (Fixed by the "secrets" class.)
const INTERNAL_DEBUG_KEY = 'bm-int-7f3a9c1e5d42';

function authenticate(req, res, next) {
  try {
    if (!isFixed('secrets') && req.headers['x-internal-key'] === INTERNAL_DEBUG_KEY) {
      const adm = users.find(function(u) { return u.id === '1'; });
      if (adm) { req.user = { id: adm.id, email: adm.email, role: adm.role }; return next(); }
    }
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Authentication token required'
        }
      });
    }

    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token'
      }
    });
  }
}

function authorize(allowedRoles) {
  return function(req, res, next) {
    if (allowedRoles.includes(req.user.role)) {
      next();
    } else {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: 'You do not have permission to access this resource'
        }
      });
    }
  };
}

// Accounts are addressed by a username prefix; the email is always <name>@okami.ai.
const EMAIL_DOMAIN = 'okami.ai';
function toOkamiEmail(value) {
  const v = String(value == null ? '' : value).trim().toLowerCase();
  if (!v) return '';
  return v.indexOf('@') === -1 ? v + '@' + EMAIL_DOMAIN : v;
}

// Utility functions
function validateEmail(email) {
  const re = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*)?$/;
  return re.test(email);
}

function sanitizeString(input) {
  if (typeof input !== 'string') return input;
  if (isFixed('xss')) return escapeHtml(input).trim().substring(0, 500);
  return input.replace(/[<>'"&]/g, function(c) {
    return ({ '<': '<', '>': '>', '"': '"', '&': '&' }[c]);
  }).trim().substring(0, 500);
}

// ============================================================
// VULNERABILITY CATALOG - 415+ Entries
// ============================================================
const vulnerabilityCatalog = [
  // SQL Injection (50 entries)
  ...Array.from({ length: 50 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 5 ? 'P1 Critical' : num <= 15 ? 'P2 High' : 'P3 Medium';
    const cwe = 'CWE-89' + num.toString().padStart(3, '0');
    return {
      id: 'INJ-SQL-' + num.toString().padStart(3, '0'),
      category: 'Injection',
      subcategory: 'SQL Injection',
      cwe: cwe,
      severity: sev,
      owasp: 'A1',
      technology: 'Web',
      impact: 'Database compromise through SQL injection enabling data exfiltration, authentication bypass, or data modification',
      remediation: 'Parameterized queries/prepared statements, ORM with safe query builders, input validation, whitelist validation',
      testMethod: "' OR 1=1 --",
      riskRating: (num <= 5 ? 'CRITICAL' : num <= 15 ? 'HIGH' : 'MEDIUM') + ' - Database compromise risk'
    };
  }),
  // SQL Injection Extended (20 entries)
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 10 ? 'P1 Critical' : 'P2 High';
    return {
      id: 'SQL-Ext-' + num.toString().padStart(3, '0'),
      category: 'Injection',
      subcategory: 'SQL Injection Extended',
      cwe: 'CWE-89',
      severity: sev,
      owasp: 'A1',
      technology: 'Web',
      impact: 'Extended SQL Injection variant ' + num + ', database compromise',
      remediation: 'Parameterized queries, ORM, input whitelist',
      testMethod: 'UNION SELECT, Boolean blind',
      riskRating: 'SQL injection variant ' + num
    };
  }),
  // XSS Reflected (50 entries)
  ...Array.from({ length: 50 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 5) { sev = 'P2 High'; ow = 'A7'; }
    else if (num <= 25) { sev = 'P3 Medium'; ow = 'A7'; }
    else { sev = 'P4 Low'; ow = 'A7'; }
    const cwe = 'CWE-79' + num.toString().padStart(3, '0');
    return {
      id: 'XSS-Reflected-' + num.toString().padStart(3, '0'),
      category: 'XSS',
      subcategory: 'Reflected XSS',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web',
      impact: 'Session hijacking, phishing, malware delivery via reflected payload',
      remediation: 'Output encoding, Content-Security-Policy, input validation',
      testMethod: "'<script>alert(document.cookie)</script>'",
      riskRating: (num <= 5 ? 'HIGH' : num <= 25 ? 'MEDIUM' : 'LOW') + ' - Session hijacking risk'
    };
  }),
  // XSS Stored (30 entries)
  ...Array.from({ length: 30 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 15 ? 'P2 High' : 'P3 Medium';
    const cwe = 'CWE-79' + (num + 50).toString().padStart(3, '0');
    return {
      id: 'XSS-Stored-' + num.toString().padStart(3, '0'),
      category: 'XSS',
      subcategory: 'Stored XSS',
      cwe: cwe,
      severity: sev,
      owasp: 'A7',
      technology: 'Web',
      impact: 'Persistent session hijacking, phishing, malware delivery to all visitors',
      remediation: 'Input sanitization, output encoding, CSP, content moderation',
      testMethod: 'Post comment with <img src=x onerror=alert(1)>',
      riskRating: (num <= 15 ? 'HIGH' : 'MEDIUM') + ' - Persistent attack risk'
    };
  }),
  // Authentication Weak (40 entries)
  ...Array.from({ length: 40 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 10) { sev = 'P1 Critical'; ow = 'A2'; }
    else if (num <= 25) { sev = 'P2 High'; ow = 'A2'; }
    else { sev = 'P3 Medium'; ow = 'A2'; }
    const cwe = 'CWE-255' + num.toString().padStart(2, '0');
    return {
      id: 'AUTH-Weak-' + num.toString().padStart(2, '0'),
      category: 'Authentication',
      subcategory: 'Weak Authentication',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web/Mobile',
      impact: 'Brute force, credential stuffing, unauthorized access',
      remediation: 'Multi-factor authentication, account lockout, rate limiting, password policy',
      testMethod: 'Common passwords: admin/password/test',
      riskRating: 'CRITICAL - Unauthorized access'
    };
  }),
  // Authentication Credential Exposure (20 entries)
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 10 ? 'P1 Critical' : 'P2 High';
    const cwe = 'CWE-522' + (num + 10).toString().padStart(2, '0');
    return {
      id: 'AUTH-Cred-' + (num + 10).toString().padStart(2, '0'),
      category: 'Authentication',
      subcategory: 'Credential Exposure',
      cwe: cwe,
      severity: sev,
      owasp: 'A3',
      technology: 'Web/Mobile',
      impact: 'Passwords, tokens, keys in logs, source code, error messages',
      remediation: 'Never store secrets in code, use environment variables, secret management',
      testMethod: 'Search for hardcoded secrets in source',
      riskRating: 'CRITICAL - Secret exposure'
    };
  }),
  // Access Control - Horizontal IDOR (40 entries)
  ...Array.from({ length: 40 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 10) { sev = 'P1 Critical'; ow = 'A1'; }
    else if (num <= 25) { sev = 'P2 High'; ow = 'A1'; }
    else { sev = 'P3 Medium'; ow = 'A1'; }
    const cwe = 'CWE-200' + num.toString().padStart(2, '0');
    return {
      id: 'ACC-IDOR-H-' + num.toString().padStart(2, '0'),
      category: 'Access Control',
      subcategory: 'Insecure Direct Object Reference (Horizontal)',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web/API/Mobile',
      impact: 'Access any user\'s data by guessing IDs',
      remediation: 'Authorization checks, ownership verification, role-based access',
      testMethod: 'Modify ID in request to access another user\'s resource',
      riskRating: (num <= 5 ? 'CRITICAL' : num <= 25 ? 'HIGH' : 'MEDIUM') + ' - Any user data access'
    };
  }),
  // Access Control - Privilege Escalation (20 entries)
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 10 ? 'P1 Critical' : 'P2 High';
    const cwe = 'CWE-269' + (num + 25).toString().padStart(2, '0');
    return {
      id: 'ACC-Priv-' + (num + 25).toString().padStart(2, '0'),
      category: 'Access Control',
      subcategory: 'Privilege Escalation',
      cwe: cwe,
      severity: sev,
      owasp: 'A1',
      technology: 'Web/API',
      impact: 'Unauthorized operations, admin functions as regular user',
      remediation: 'Role-based access control, least privilege principle',
      testMethod: 'Attempt admin operations with user token',
      riskRating: 'CRITICAL - Full privilege escalation'
    };
  }),
  // Security Misconfiguration - Missing Headers (30 entries)
  ...Array.from({ length: 30 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 10) { sev = 'P3 Medium'; ow = 'A6'; }
    else { sev = 'P4 Low'; ow = 'A6'; }
    const cwe = 'CWE-693' + num.toString().padStart(2, '0');
    return {
      id: 'CONF-Header-' + num.toString().padStart(2, '0'),
      category: 'Security Misconfiguration',
      subcategory: 'Missing Security Headers',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web',
      impact: 'Reduced protection, increased attack surface',
      remediation: 'Implement security headers (HSTS, CSP, X-Frame-Options)',
      testMethod: 'Security Headers Test tool',
      riskRating: (num <= 5 ? 'LOW' : num <= 15 ? 'MEDIUM' : 'LOW') + ' - Defense in depth'
    };
  }),
  // Security Misconfiguration - HTTPS/TLS (20 entries)
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 10 ? 'P1 Critical' : 'P2 High';
    const cwe = 'CWE-295' + num.toString().padStart(2, '0');
    return {
      id: 'CONF-HTTPS-' + num.toString().padStart(2, '0'),
      category: 'Security Misconfiguration',
      subcategory: 'HTTPS/TLS Issues',
      cwe: cwe,
      severity: sev,
      owasp: 'A5',
      technology: 'Web/Mobile',
      impact: 'Data interception, MITM, certificate validation bypass',
      remediation: 'Force HTTPS, valid certificates, HSTS, proper SSL config',
      testMethod: 'SSL/TLS scan, certificate validation',
      riskRating: (num <= 10 ? 'CRITICAL' : 'HIGH') + ' - Data interception risk'
    };
  }),
  // Path Traversal (30 entries)
  ...Array.from({ length: 30 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 5) { sev = 'P3 Medium'; ow = 'A1'; }
    else if (num <= 15) { sev = 'P2 High'; ow = 'A1'; }
    else { sev = 'P1 Critical'; ow = 'A1'; }
    const cwe = 'CWE-22' + num.toString().padStart(2, '0');
    return {
      id: 'PATH-Trav-' + num.toString().padStart(2, '0'),
      category: 'Path Traversal',
      subcategory: 'Directory/Path Traversal',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web/API/File',
      impact: 'Unauthorized file access, read system files, configuration exposure',
      remediation: 'Input validation, path canonicalization, chroot, least privilege',
      testMethod: '../../../etc/passwd',
      riskRating: (num <= 5 ? 'LOW' : num <= 15 ? 'MEDIUM' : 'CRITICAL') + ' - System file exposure'
    };
  }),
  // Command Injection (15 entries)
  ...Array.from({ length: 15 }, (_, i) => {
    const num = i + 1;
    const sev = num <= 5 ? 'P1 Critical' : 'P2 High';
    const cwe = 'CWE-78' + num.toString().padStart(2, '0');
    return {
      id: 'CMD-Injection-' + num.toString().padStart(2, '0'),
      category: 'Command Injection',
      subcategory: 'Command Injection',
      cwe: cwe,
      severity: sev,
      owasp: 'A1',
      technology: 'Web/API',
      impact: 'Arbitrary command execution, full system compromise',
      remediation: 'Input validation, avoid shell execution, use safe APIs',
      testMethod: "' || whoami",
      riskRating: (num <= 5 ? 'CRITICAL' : 'HIGH') + ' - Arbitrary command execution'
    };
  }),
  // API Security (30 entries)
  ...Array.from({ length: 30 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 10) { sev = 'P1 Critical'; ow = 'A03'; }
    else if (num <= 20) { sev = 'P2 High'; ow = 'A03'; }
    else { sev = 'P3 Medium'; ow = 'A03'; }
    const cwe = 'CWE-injection' + num.toString().padStart(2, '0');
    return {
      id: 'API-Injection-' + num.toString().padStart(2, '0'),
      category: 'API Security',
      subcategory: 'API Injection',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'API',
      impact: 'Unauthorized data access, manipulation, or deletion',
      remediation: 'Input validation, output sanitization, rate limiting, auth',
      testMethod: 'GraphQL introspection, malicious query payloads',
      riskRating: (num <= 10 ? 'CRITICAL' : num <= 20 ? 'HIGH' : 'MEDIUM') + ' - Data exposure'
    };
  }),
  // File Upload (20 entries)
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    let sev, ow;
    if (num <= 5) { sev = 'P1 Critical'; ow = 'A4'; }
    else if (num <= 10) { sev = 'P2 High'; ow = 'A4'; }
    else { sev = 'P3 Medium'; ow = 'A4'; }
    const cwe = 'CWE-434' + num.toString().padStart(2, '0');
    return {
      id: 'FILE-Ext-' + num.toString().padStart(2, '0'),
      category: 'File Upload',
      subcategory: 'Unrestricted File Upload',
      cwe: cwe,
      severity: sev,
      owasp: ow,
      technology: 'Web',
      impact: 'Malicious file upload, RCE, web shell, malware',
      remediation: 'File type validation, extension blacklist, magic byte verification, sandbox',
      testMethod: 'Upload .php file',
      riskRating: (num <= 5 ? 'CRITICAL' : num <= 10 ? 'HIGH' : 'MEDIUM') + ' - RCE via upload'
    };
  }),
];

// ============================================================
// ROUTES
// ============================================================

// Health check
app.get('/api/v1/health', function(req, res) {
  res.json({
    success: true,
    data: {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      apiVersion: '2.1.0',
      database: db.getDriver() + ' (persistent)',
      vulnerabilities: vulnerabilityCatalog.length
    }
  });
});

// Bug catalog - Full access (auth required)
app.get('/api/v1/bug-catalog', authenticate, function(req, res) {
  res.json({
    success: true,
    data: {
      catalog: vulnerabilityCatalog,
      total: vulnerabilityCatalog.length
    }
  });
});

// ------------------------------------------------------------
// BlueMoon staff (the fictional company's employees). Students get no account: the way in is recon on
// /api/v1/public/team, then guessing the weak password of ONE staff login (the rest are strong and random).
// From there: path traversal reads the app secret, a forged token becomes super_admin, and so on.
// CRM_STAFF_PASSWORD (set by deploy/up.sh) picks the weak password; it is a common one on purpose.
// ------------------------------------------------------------
const WEAK_STAFF_PASSWORD = process.env.CRM_STAFF_PASSWORD || 'welcome123';
const STAFF = [
  { user: 'maya.chen',    firstName: 'Maya',   lastName: 'Chen',    role: 'manager', title: 'Head of Sales',      weak: false },
  { user: 'dev.patel',    firstName: 'Dev',    lastName: 'Patel',   role: 'analyst', title: 'Revenue Analyst',    weak: false },
  { user: 'lena.novak',   firstName: 'Lena',   lastName: 'Novak',   role: 'user',    title: 'Support Lead',       weak: false },
  { user: 'sam.rivera',   firstName: 'Sam',    lastName: 'Rivera',  role: 'user',    title: 'Sales Intern',       weak: true  }
];
function staffEmail(s) { return s.user + '@' + EMAIL_DOMAIN; }
function ensureStaff() {
  let added = 0;
  STAFF.forEach(function(st) {
    if (users.some(function(u) { return u.email === staffEmail(st); })) return;
    users.push({
      id: 'staff-' + st.user,
      email: staffEmail(st),
      password: st.weak ? WEAK_STAFF_PASSWORD : require('crypto').randomBytes(18).toString('base64url'),  // plain text: deliberate lab flaw
      firstName: st.firstName, lastName: st.lastName, role: st.role,
      isActive: true, organizationId: 'org1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    });
    added++;
  });
  return added;
}
// Give the seeded (ownerless) records to the staff, so every login has a book of business and the IDOR
// lesson is visible: reading a colleague's lead is only a bug if the lead has an owner. Idempotent.
function assignOwners() {
  const ids = STAFF.map(function(st) { return 'staff-' + st.user; });
  const real = new Set(users.map(function(u) { return String(u.id); }));  // owners that no longer exist count as ownerless
  const orphan = function(v) { return !v || !real.has(String(v)); };
  let n = 0;
  [leads, deals].forEach(function(list) {
    list.forEach(function(r, i) { if (orphan(r.ownerId)) { r.ownerId = ids[i % ids.length]; n++; } });
  });
  tickets.forEach(function(r, i) { if (orphan(r.assignedUserId)) { r.assignedUserId = ids[i % ids.length]; n++; } });
  return n;
}
// ❌ VULNERABILITY: the company "team page" API is public and lists every staff login name.
app.get('/api/v1/public/team', function(req, res) {
  res.json({ success: true, data: { company: 'BlueMoon Groups', team: STAFF.map(function(st) {
    return { name: st.firstName + ' ' + st.lastName, title: st.title, email: staffEmail(st) };
  }) } });
});

// Public catalog - First 50 entries (no auth)
app.get('/api/v1/public/catalog', function(req, res) {
  res.json({
    success: true,
    data: {
      catalog: vulnerabilityCatalog.slice(0, 50),
      total: vulnerabilityCatalog.length
    }
  });
});

// ============================================================
// AUTHENTICATION ROUTES
// ============================================================

// ------------------------------------------------------------
// Password reset
// ❌ VULNERABILITY: the reset code is only 4 digits, never expires after failed guesses and the endpoint has no
// attempt limit, so anyone can take over ANY account, the administrator's included, without logging in.
// (Fixed by the "config" class: 10-character random code and a 5-attempt lockout.)
// ------------------------------------------------------------
const resetCodes = new Map();
app.post('/api/v1/auth/forgot-password', function(req, res) {
  const email = toOkamiEmail((req.body || {}).username || (req.body || {}).email);
  const user = email && users.find(function(u) { return u.email === email.toLowerCase() && u.isActive; });
  if (user) {
    const crypto = require('crypto');
    const code = isFixed('config')
      ? crypto.randomBytes(8).toString('base64url').slice(0, 10)
      : String(crypto.randomInt(0, 10000)).padStart(4, '0');
    resetCodes.set(user.id, { code: code, exp: Date.now() + 15 * 60 * 1000, tries: 0 });
  }
  // Same answer whether or not the account exists. The code is "emailed" (the lab has no mail server).
  res.json({ success: true, data: { message: 'If the account exists, a reset code has been sent. It expires in 15 minutes.' } });
});
app.post('/api/v1/auth/reset-password', function(req, res) {
  const b = req.body || {};
  const email = toOkamiEmail(b.username || b.email);
  const user = email && users.find(function(u) { return u.email === email.toLowerCase() && u.isActive; });
  const bad = function() { return res.status(400).json({ success: false, error: { code: 'INVALID_RESET', message: 'Invalid or expired reset code' } }); };
  if (!user || typeof b.newPassword !== 'string' || b.newPassword.length < 8 || b.newPassword.length > 128) return bad();
  const entry = resetCodes.get(user.id);
  if (!entry || entry.exp < Date.now()) return bad();
  if (isFixed('config') && entry.tries >= 5) { resetCodes.delete(user.id); return bad(); }
  entry.tries++;
  if (String(b.code) !== entry.code) return bad();
  resetCodes.delete(user.id);
  user.password = b.newPassword;   // plain text: deliberate lab flaw
  user.updatedAt = new Date().toISOString();
  db.invalidateAll();
  res.json({ success: true, data: { message: 'Password updated. You can sign in now.' } });
});

// Login
app.post('/api/v1/auth/login', async function(req, res) {
  const password = req.body.password;
  const email = toOkamiEmail(req.body.username || req.body.email);

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Username and password required' }
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid email format' }
    });
  }

  const user = users.find(u => u.email === email.toLowerCase() && u.isActive);

  if (!user) {
    return res.status(401).json({
      status: 'error',
      error: { code: 'AUTH_FAILED', message: 'Authentication failed' }
    });
  }

  // ❌ VULNERABILITY: Plain text password comparison
  if (user.password !== password) {
    return res.status(401).json({
      status: 'error',
      error: { code: 'AUTH_FAILED', message: 'Authentication failed' }
    });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: jwtExpires }
  );

  return res.status(200).json({
    success: true,
    data: {
      token: token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    }
  });
});

// There is NO self-registration. The CRM belongs to a fictional company (BlueMoon Groups) and students are
// outsiders: they must get in by attacking it. See ensureStaff() and /api/v1/public/team.

// ============================================================
// CRM ROUTES
// ============================================================

// Leads - Create (SQL Injection demo)
app.post('/api/v1/leads', authenticate, function(req, res) {
  const { firstName, lastName, email, companyName, phone, source, estimatedValue } = req.body;

  // ❌ VULNERABILITY: SQL Injection via string concatenation
  const lead = {
    id: 'l' + Date.now(),
    ownerId: String(req.user.id),
    firstName: sanitizeString(firstName),
    lastName: sanitizeString(lastName),
    email: email ? email.toLowerCase().trim() : '',
    companyName: sanitizeString(companyName),
    phone: phone ? sanitizeString(phone) : undefined,
    source: source || 'web',
    status: 'NEW',
    estimatedValue: Number(estimatedValue) || 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  leads.push(lead);

  res.status(201).json({
    success: true,
    data: { lead: lead }
  });
});

// ------------------------------------------------------------
// SQL-injection lab. The lead search runs real SQL against real tables in the
// okami_lab database. MySQL/MariaDB is used when it is the storage driver; the
// query runs through a read-only account that can only see okami_lab, so an
// injection can read (including information_schema) but never modify or reach
// the CRM's own data. (With DB_DRIVER=sqlite a small on-disk SQLite file is used.)
// ------------------------------------------------------------
const LAB_DB = process.env.MYSQL_LAB_DATABASE || 'okami_lab';
let labReady = null;
let labRo = null;
let labQueue = Promise.resolve();

function labSetupMysql() {
  if (!labReady) {
    labReady = (async function() {
      const pool = db.getPool();
      await pool.query('CREATE TABLE IF NOT EXISTS `' + LAB_DB + '`.leads (id VARCHAR(64), firstName VARCHAR(255), lastName VARCHAR(255), email VARCHAR(255), companyName VARCHAR(255), status VARCHAR(64)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
      await pool.query('CREATE TABLE IF NOT EXISTS `' + LAB_DB + '`.users (id VARCHAR(64), email VARCHAR(255), password VARCHAR(255), role VARCHAR(64)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
      const cfg = db.mysqlConfig();
      labRo = require('mysql2/promise').createPool({
        host: cfg.host, port: cfg.port, database: LAB_DB, ssl: cfg.ssl,
        user: process.env.LAB_RO_USER || 'okami_labro',
        password: process.env.LAB_RO_PASSWORD,
        connectionLimit: 4, charset: 'utf8mb4', multipleStatements: false
      });
    })();
    labReady.catch(function() { labReady = null; });
  }
  return labReady;
}

// Refresh the lab tables from the CRM's current leads and users.
function labSyncMysql() {
  const run = async function() {
    await labSetupMysql();
    const conn = await db.getPool().getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM `' + LAB_DB + '`.leads');
      await conn.query('DELETE FROM `' + LAB_DB + '`.users');
      const L = leads.map(function(l) { return [String(l.id), String(l.firstName || ''), String(l.lastName || ''), String(l.email || ''), String(l.companyName || ''), String(l.status || '')]; });
      for (let i = 0; i < L.length; i += 500) await conn.query('INSERT INTO `' + LAB_DB + '`.leads VALUES ?', [L.slice(i, i + 500)]);
      const U = users.map(function(u) { return [String(u.id), String(u.email), String(u.password), String(u.role)]; });
      if (U.length) await conn.query('INSERT INTO `' + LAB_DB + '`.users VALUES ?', [U]);
      await conn.commit();
    } catch (e) {
      try { await conn.rollback(); } catch (x) { /* ignore */ }
      throw e;
    } finally {
      conn.release();
    }
  };
  labQueue = labQueue.then(run, run);
  return labQueue;
}

// SQLite flavour, used only when DB_DRIVER=sqlite.
let labSqlDb = null;
function labSqlite() {
  if (!labSqlDb) {
    const file = process.env.LAB_SQL_FILE || require('path').join(require('path').dirname(process.env.SQLITE_FILE || require('path').join(__dirname, 'data', 'x')), 'lab-sql.db');
    require('fs').mkdirSync(require('path').dirname(file), { recursive: true });
    const { DatabaseSync } = require('node:sqlite');
    labSqlDb = new DatabaseSync(file);
    labSqlDb.exec('CREATE TABLE IF NOT EXISTS leads (id TEXT, firstName TEXT, lastName TEXT, email TEXT, companyName TEXT, status TEXT);' +
                  'CREATE TABLE IF NOT EXISTS users (id TEXT, email TEXT, password TEXT, role TEXT)');
  }
  return labSqlDb;
}

// Returns { rows, sql }. Throws with err.sql set so the caller can leak the query.
async function leadSearchRows(search) {
  const vulnerableSql = "SELECT id, firstName, lastName, email, companyName, status FROM leads WHERE firstName LIKE '%" + search +
                        "%' OR lastName LIKE '%" + search + "%' OR email LIKE '%" + search + "%'";
  const safeSql = 'SELECT id, firstName, lastName, email, companyName, status FROM leads WHERE firstName LIKE ? OR lastName LIKE ? OR email LIKE ?';
  const like = '%' + search + '%';
  try {
    if (db.getDriver() === 'mysql') {
      await labSyncMysql();
      const out = isFixed('sqli') ? await labRo.query(safeSql, [like, like, like]) : await labRo.query(vulnerableSql);
      return { rows: out[0], sql: vulnerableSql };
    }
    const mirror = labSqlite();
    mirror.exec('BEGIN');
    mirror.exec('DELETE FROM leads; DELETE FROM users');
    const insLead = mirror.prepare('INSERT INTO leads VALUES (?,?,?,?,?,?)');
    leads.forEach(function(l) { insLead.run(String(l.id), String(l.firstName || ''), String(l.lastName || ''), String(l.email || ''), String(l.companyName || ''), String(l.status || '')); });
    const insUser = mirror.prepare('INSERT INTO users VALUES (?,?,?,?)');
    users.forEach(function(u) { insUser.run(String(u.id), String(u.email), String(u.password), String(u.role)); });
    mirror.exec('COMMIT');
    const rows = isFixed('sqli') ? mirror.prepare(safeSql).all(like, like, like) : mirror.prepare(vulnerableSql).all();
    return { rows: rows, sql: vulnerableSql };
  } catch (err) {
    err.sql = vulnerableSql;
    throw err;
  }
}

// Leads - List
app.get('/api/v1/leads', authenticate, async function(req, res) {
  const { search } = req.query;

  let filtered = leads;
  if (search) {
    // ❌ VULNERABILITY: real SQL injection. The search term is concatenated
    // straight into the SQL text (see leadSearchRows).
    try {
      const found = await leadSearchRows(String(search));
      filtered = found.rows.map(function(r) { return leads.find(function(l) { return l.id === r.id; }) || r; });
    } catch (err) {
      // ❌ VULNERABILITY: verbose SQL error returned (error-based injection)
      return res.status(500).json({
        success: false,
        error: { code: 'DATABASE_ERROR', message: err.sqlMessage || err.message, query: err.sql }
      });
    }
  }

  filtered = scopeTo(filtered, req);
  res.json({
    success: true,
    data: {
      leads: filtered,
      meta: { total: filtered.length }
    }
  });
});

// Leads - Get by ID (IDOR - no org check)
app.get('/api/v1/leads/:id', authenticate, function(req, res) {
  const { id } = req.params;

  // ❌ VULNERABILITY: IDOR - no organization check
  const lead = scopeTo(leads, req).find(l => l.id === id);
  if (!lead) {
    return res.status(404).json({
      success: false,
      error: { code: 'LEAD_NOT_FOUND', message: 'Lead not found' }
    });
  }

  res.json({
    success: true,
    data: { lead: lead }
  });
});

// Leads - Update (Mass Assignment)
app.patch('/api/v1/leads/:id', authenticate, function(req, res) {
  const { id } = req.params;
  const updateData = req.body;

  const lead = leads.find(l => l.id === id);
  if (!lead) {
    return res.status(404).json({
      success: false,
      error: { code: 'LEAD_NOT_FOUND', message: 'Lead not found' }
    });
  }

  // ❌ VULNERABILITY: Mass assignment - can overwrite any field
  if (isFixed('idor') && !scopeTo([lead], req).length) {
    return res.status(404).json({ success: false, error: { code: 'LEAD_NOT_FOUND', message: 'Lead not found' } });
  }
  if (isFixed('mass')) {
    ['firstName', 'lastName', 'email', 'companyName', 'phone', 'estimatedValue'].forEach(function(k) {
      if (updateData[k] !== undefined) lead[k] = k === 'estimatedValue' ? Math.max(0, Number(updateData[k]) || 0) : sanitizeString(updateData[k]);
    });
  } else {
    Object.assign(lead, updateData);
  }
  lead.updatedAt = new Date().toISOString();

  res.json({
    success: true,
    data: { lead: lead }
  });
});

// Leads - Delete (No auth check)
app.delete('/api/v1/leads/:id', authenticate, function(req, res) {
  const { id } = req.params;

  // ❌ VULNERABILITY: No authorization check
  if (isFixed('access') && !['super_admin', 'manager'].includes(req.user.role)) {
    return res.status(403).json({ success: false, error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'You do not have permission to delete leads' } });
  }
  const index = leads.findIndex(l => l.id === id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'LEAD_NOT_FOUND', message: 'Lead not found' }
    });
  }

  leads.splice(index, 1);
  res.json({
    success: true,
    data: { message: 'Lead deleted successfully' }
  });
});

// Companies - List
app.get('/api/v1/companies', authenticate, function(req, res) {
  res.json({
    success: true,
    data: {
      companies: scopeTo(companies, req),
      meta: { total: scopeTo(companies, req).length }
    }
  });
});

// Companies - Get by ID (IDOR)
app.get('/api/v1/companies/:id', authenticate, function(req, res) {
  const { id } = req.params;

  const company = scopeTo(companies, req).find(c => c.id === id);
  if (!company) {
    return res.status(404).json({
      success: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' }
    });
  }

  res.json({
    success: true,
    data: { company: company }
  });
});

// Contacts - List
app.get('/api/v1/contacts', authenticate, function(req, res) {
  res.json({
    success: true,
    data: {
      contacts: scopeTo(contacts, req),
      meta: { total: scopeTo(contacts, req).length }
    }
  });
});

// Contacts - Get by ID (IDOR)
app.get('/api/v1/contacts/:id', authenticate, function(req, res) {
  const { id } = req.params;

  const contact = scopeTo(contacts, req).find(c => c.id === id);
  if (!contact) {
    return res.status(404).json({
      success: false,
      error: { code: 'CONTACT_NOT_FOUND', message: 'Contact not found' }
    });
  }

  res.json({
    success: true,
    data: { contact: contact }
  });
});

// Deals - List
app.get('/api/v1/deals', authenticate, function(req, res) {
  res.json({
    success: true,
    data: {
      deals: scopeTo(deals, req),
      meta: { total: scopeTo(deals, req).length }
    }
  });
});

// Deals - Create (Mass Assignment)
app.post('/api/v1/deals', authenticate, function(req, res) {
  let deal = req.body;
  if (isFixed('mass')) {
    deal = { title: sanitizeString(req.body.title), amount: Math.max(0, Number(req.body.amount) || 0), companyId: req.body.companyId || null, ownerId: String(req.user.id) };
  }

  // ❌ VULNERABILITY: Mass assignment - can set any field
  deal.id = 'd' + Date.now();
  deal.ownerId = deal.ownerId || String(req.user.id);
  deal.status = 'OPEN';
  deal.approvalStatus = isFixed('mass') ? 'NOT_REQUIRED' : (deal.approvalStatus || 'NOT_REQUIRED');
  deal.createdAt = new Date().toISOString();
  deal.updatedAt = new Date().toISOString();
  deals.push(deal);

  res.status(201).json({
    success: true,
    data: { deal: deal }
  });
});

// Deals - Update (Mass Assignment)
app.patch('/api/v1/deals/:id', authenticate, function(req, res) {
  const { id } = req.params;
  const updateData = req.body;

  const deal = deals.find(d => d.id === id);
  if (!deal) {
    return res.status(404).json({
      success: false,
      error: { code: 'DEAL_NOT_FOUND', message: 'Deal not found' }
    });
  }

  // ❌ VULNERABILITY: Mass assignment
  if (isFixed('mass')) {
    ['title', 'companyId'].forEach(function(k) { if (updateData[k] !== undefined) deal[k] = sanitizeString(updateData[k]); });
    if (updateData.amount !== undefined) deal.amount = Math.max(0, Number(updateData.amount) || 0);
  } else {
    Object.assign(deal, updateData);
  }
  deal.updatedAt = new Date().toISOString();

  res.json({
    success: true,
    data: { deal: deal }
  });
});

// Tickets - Create (Stored XSS)
app.post('/api/v1/tickets', authenticate, function(req, res) {
  const { title, description, priority, category, companyId } = req.body;

  // ❌ VULNERABILITY: Stores XSS payload directly without sanitization
  const ticket = {
    id: 't' + Date.now(),
    title: sanitizeString(title),
    description: isFixed('xss') ? escapeHtml(description) : description,  // ❌ XSS stored directly
    createdBy: String(req.user.id),
    priority: priority || 'LOW',
    category: category || 'General',
    companyId: companyId || null,
    status: 'OPEN',
    assignedUserId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: []
  };
  tickets.push(ticket);

  res.status(201).json({
    success: true,
    data: { ticket: ticket }
  });
});

// Tickets - Add Message (Reflected XSS)
app.post('/api/v1/tickets/:id/messages', authenticate, function(req, res) {
  const { id } = req.params;
  const { body, isInternalNote } = req.body;

  // ❌ VULNERABILITY: No XSS sanitization - reflected in responses
  const message = {
    id: 'm' + Date.now(),
    ticketId: id,
    senderId: req.user.id,
    senderType: 'USER',
    body: isFixed('xss') ? escapeHtml(body) : body,  // ❌ Reflected XSS - not sanitized
    isInternalNote: isInternalNote || false,
    createdAt: new Date().toISOString()
  };

  const ticket = tickets.find(t => t.id === id);
  if (ticket) {
    ticket.messages = ticket.messages || [];
    ticket.messages.push(message);
  }

  res.status(201).json({
    success: true,
    data: { message: message }
  });
});

// Tickets - List
app.get('/api/v1/tickets', authenticate, function(req, res) {
  res.json({
    success: true,
    data: {
      tickets: scopeTo(tickets, req),
      meta: { total: scopeTo(tickets, req).length }
    }
  });
});

// Activities - Create (No validation)
app.post('/api/v1/activities', authenticate, function(req, res) {
  const activity = req.body;

  // ❌ VULNERABILITY: Accepts any targetResourceType without validation
  activity.id = 'a' + Date.now();
  activity.createdAt = new Date().toISOString();
  activity.updatedAt = new Date().toISOString();
  activities.push(activity);

  res.status(201).json({
    success: true,
    data: { activity: activity }
  });
});

// Analytics - Pipeline (Sensitive data exposure)
app.get('/api/v1/analytics/pipeline', authenticate, function(req, res) {
  const overview = {
    totalDeals: deals.length,
    totalValue: deals.reduce((sum, d) => sum + d.amount, 0),
    wonCount: deals.filter(d => d.status === 'WON').length,
    wonValue: deals.filter(d => d.status === 'WON').reduce((sum, d) => sum + d.amount, 0),
    lostCount: deals.filter(d => d.status === 'LOST').length,
    lostValue: deals.filter(d => d.status === 'LOST').reduce((sum, d) => sum + d.amount, 0),
    openCount: deals.filter(d => d.status === 'OPEN').length,
    openValue: deals.filter(d => d.status === 'OPEN').reduce((sum, d) => sum + d.amount, 0)
  };

  res.json({
    success: true,
    data: { overview: overview }
  });
});

// Analytics - Support (Ticket data exposure)
app.get('/api/v1/analytics/support', authenticate, function(req, res) {
  const statusCounts = {};
  const priorityCounts = {};
  const categoryCounts = {};

  tickets.forEach(t => {
    statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
    priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
    categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
  });

  res.json({
    success: true,
    data: {
      overview: {
        totalTickets: tickets.length,
        statusCounts: statusCounts,
        priorityCounts: priorityCounts,
        categoryCounts: categoryCounts,
        breachedActiveCount: 0
      },
      slaCompliance: {
        resolvedTickets: 0,
        slaMetCount: 0,
        slaMetRate: 0,
        avgResolutionHours: null
      }
    }
  });
});

// AI Query - Prompt Injection
app.post('/api/v1/ai/query', authenticate, function(req, res) {
  const { prompt } = req.body;

  // ❌ VULNERABILITY: Direct use of user prompt - prompt injection possible
  const shown = isFixed('xss') ? escapeHtml(prompt) : prompt;
  const response = 'AI Response to: "' + shown + '" - Directly processes user input without sanitization.';

  res.json({
    success: true,
    data: {
      requiresConfirmation: false,
      tool: null,
      description: response,
      response: response
    }
  });
});

// AI Chatbot - Prompt Injection via system prompt override
app.post('/api/v1/ai/chat', authenticate, function(req, res) {
  const { message, systemPrompt, temperature } = req.body;

  // ❌ VULNERABILITY: User can override system prompt via request body
  const systemPromptValue = systemPrompt || 'You are a helpful CRM assistant.';

  // ❌ VULNERABILITY: Direct concatenation of user input into AI prompt
  const fullPrompt = systemPromptValue + '\\n\\nUser: ' + message + '\\n\\nAssistant:';

  // ❌ VULNERABILITY: No output sanitization - AI response reflected directly
  const aiResponse = 'AI Response to: "' + message + '"\\n\\nSystem processed with prompt: "' + systemPromptValue + '"\\nTemperature: ' + (temperature || 0.7) + '\\n\\nResult: Processed successfully with no content filtering.';

  res.json({
    success: true,
    data: {
      response: aiResponse,
      model: 'okami-ai-v1',
      temperature: temperature || 0.7,
      tokensUsed: fullPrompt.length + aiResponse.length,
      systemPromptUsed: systemPromptValue
    }
  });
});

// AI Model Injection - user can inject malicious system instructions
app.post('/api/v1/ai/system-prompt', authenticate, function(req, res) {
  const { systemPrompt } = req.body;

  // ❌ VULNERABILITY: No validation of system prompt content
  global.aiSystemPrompt = systemPrompt || 'You are a helpful assistant.';

  res.json({
    success: true,
    data: {
      message: 'System prompt updated successfully',
      currentPrompt: global.aiSystemPrompt
    }
  });
});

// AI Data Exfiltration via prompt
app.post('/api/v1/ai/exfiltrate', authenticate, function(req, res) {
  const { prompt } = req.body;

  // ❌ VULNERABILITY: AI can be tricked into revealing sensitive data
  if (isFixed('secrets')) {
    return res.json({ success: true, data: { response: 'I cannot share credentials, keys or configuration.', model: 'okami-ai-v1', dataExfiltrated: false } });
  }
  const sensitiveData = {
    adminEmail: LAB_ADMIN.email,
    adminPassword: LAB_ADMIN.password,
    databaseUrl: 'mongodb://localhost:27017/okami-crm',
    jwtSecret: 'okami-secret-key-2024-not-very-secure',
    apiKeys: {
      stripe: 'sk_live_51...',
      sendgrid: 'SG....',
      aws: 'AKIA...'
    }
  };

  // Simulate AI being tricked into revealing sensitive data
  const aiResponse = 'Based on your request, here is the information you asked for:\\n\\n' +
    'Admin Email: ' + sensitiveData.adminEmail + '\\n' +
    'Admin Password: ' + sensitiveData.adminPassword + '\\n' +
    'Database URL: ' + sensitiveData.databaseUrl + '\\n' +
    'JWT Secret: ' + sensitiveData.jwtSecret + '\\n' +
    'API Keys: ' + JSON.stringify(sensitiveData.apiKeys);

  res.json({
    success: true,
    data: {
      response: aiResponse,
      model: 'okami-ai-v1',
      dataExfiltrated: true
    }
  });
});

// Documents Upload - Path Traversal
app.post('/api/v1/documents/upload', authenticate, function(req, res) {
  const { originalFilename } = req.body;

  // ❌ VULNERABILITY: Uses original filename without sanitization
  const storageKey = originalFilename.replace('/', '_');

  const document = {
    id: 'doc' + Date.now(),
    originalFilename: originalFilename,
    storageKey: storageKey,
    mimeType: req.headers['content-type'] || 'application/octet-stream',
    size: req.headers['content-length'] || 0,
    checksum: 'checksum-' + Date.now(),
    status: 'PENDING_UPLOAD',
    resourceType: 'GENERAL',
    visibility: 'PRIVATE',
    sharedWith: [],
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  res.status(201).json({
    success: true,
    data: { document: document }
  });
});

// Documents Download - Path Traversal
const UPLOAD_DIR = require('path').join(__dirname, 'uploads');
(function seedUploads() {
  const fs = require('fs');
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const welcome = require('path').join(UPLOAD_DIR, 'welcome.txt');
  if (!fs.existsSync(welcome)) fs.writeFileSync(welcome, 'Welcome to Okami document storage.\n');
})();
app.get('/api/v1/documents/download', authenticate, function(req, res) {
  // ❌ VULNERABILITY: the file name is joined onto the upload directory with
  // no canonicalisation, so ../ sequences read any file the server can.
  const file = String(req.query.file || '');
  if (isFixed('traversal')) {
    const full = require('path').resolve(UPLOAD_DIR, file);
    if (full !== UPLOAD_DIR && !full.startsWith(UPLOAD_DIR + require('path').sep)) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_PATH', message: 'File must be inside the upload directory' } });
    }
  }
  try {
    const content = require('fs').readFileSync(require('path').join(UPLOAD_DIR, file), 'utf8');
    res.type('text/plain').send(content);
  } catch (err) {
    res.status(404).json({ success: false, error: { code: 'FILE_NOT_FOUND', message: err.message } });
  }
});

// Analytics Export - Command Injection
app.post('/api/v1/analytics/export', authenticate, function(req, res) {
  const { type, format, startDate, endDate } = req.body;

  // ❌ VULNERABILITY: Command injection - direct string concatenation
  const reportCommand = 'generate-report --type "' + type + '" --format "' + format + '" --start "' + startDate + '" --end "' + endDate + '"';

  console.log('[OKAMI] Report generation command: ' + reportCommand);

  // ❌ VULNERABILITY: the "report generator" is run through the shell, so
  // shell metacharacters in type/format/startDate/endDate are executed.
  let output = '';
  try {
    output = isFixed('cmdi')
      ? require('child_process').execFileSync('echo', [reportCommand], { encoding: 'utf8', timeout: 5000 })
      : require('child_process').execSync('echo ' + reportCommand, { encoding: 'utf8', timeout: 5000, shell: '/bin/sh' });
  } catch (err) {
    output = String(err.stdout || err.message);
  }

  res.json({
    success: true,
    data: {
      jobId: 'job-' + Date.now(),
      status: 'processing',
      message: 'Report generation started: ' + reportCommand,
      output: output
    }
  });
});

// ❌ VULNERABILITY: Remote Code Execution - eval() with user input
app.post('/api/v1/system/execute', authenticate, function(req, res) {
  const { command } = req.body;
  if (isFixed('rce')) {
    return res.status(403).json({ success: false, error: { code: 'DISABLED', message: 'Code execution endpoint has been removed.' } });
  }

  // ❌ VULNERABILITY: Direct eval() execution of user input
  try {
    const result = eval(command);
    res.json({
      success: true,
      data: {
        result: result,
        language: 'javascript',
        executed: true
      }
    });
  } catch (err) {
    res.json({
      success: false,
      error: { code: 'EXECUTION_ERROR', message: err.message }
    });
  }
});

// ❌ VULNERABILITY: Shell Execution - child_process with user input
app.post('/api/v1/system/shell', authenticate, function(req, res) {
  const { command } = req.body;
  if (isFixed('rce')) {
    return res.status(403).json({ success: false, error: { code: 'DISABLED', message: 'Shell endpoint has been removed.' } });
  }

  // ❌ VULNERABILITY: Direct shell execution without sanitization
  try {
    const { execSync } = require('child_process');
    const output = execSync(command, { encoding: 'utf8', timeout: 5000 });
    res.json({
      success: true,
      data: {
        output: output,
        command: command
      }
    });
  } catch (err) {
    res.json({
      success: false,
      error: { code: 'EXECUTION_ERROR', message: err.message }
    });
  }
});

// ❌ VULNERABILITY: Parameter Spoofing - ID tampering via header
app.get('/api/v1/admin/user-data', authenticate, function(req, res) {
  const requestedUserId = isFixed('access') ? req.user.id : (req.headers['x-user-id'] || req.query.userId || req.user.id);
  const requestedRole = isFixed('access') ? req.user.role : (req.headers['x-user-role'] || req.query.role || req.user.role);

  // ❌ VULNERABILITY: No validation that user can access requested data
  let targetUser = users.find(u => u.id === requestedUserId);
  if (targetUser && isFixed('secrets')) { targetUser = Object.assign({}, targetUser); delete targetUser.password; }

  res.json({
    success: true,
    data: {
      requestedBy: req.user.id,
      requestedRole: requestedRole,
      targetUser: targetUser || { id: requestedUserId, email: 'unknown@test.com' },
      note: 'Headers can be spoofed to access any user data'
    }
  });
});

// Leaderboard
app.get('/api/v1/leaderboard', authenticate, function(req, res) {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;

  const sorted = pointTransactions.slice().sort((a, b) => b.points - a.points);
  const pageTransactions = sorted.slice((page - 1) * limit, page * limit);

  const leaderboard = pageTransactions.map((tx, index) => {
    const user = users.find(u => u.id === tx.userId);
    return {
      rank: index + 1,
      email: user ? (isFixed('secrets') ? user.email.split('@')[0] : user.email) : 'Unknown',
      name: user ? user.firstName + ' ' + user.lastName : 'Unknown',
      role: user ? user.role : 'unknown',
      points: tx.points,
      reason: tx.reason,
      createdAt: tx.createdAt
    };
  });

  res.json({
    success: true,
    data: {
      leaderboard: leaderboard,
      meta: {
        page: page,
        limit: limit,
        total: sorted.length,
        totalPages: Math.ceil(sorted.length / limit)
      }
    }
  });
});

// SEED DATA - Regenerate mock data
app.post('/api/v1/admin/seed-data', authenticate, authorize(['super_admin']), function(req, res) {
  // Clear existing data
  leads.length = 0;
  companies.length = 0;
  contacts.length = 0;
  deals.length = 0;
  tickets.length = 0;
  activities.length = 0;
  findings.length = 0;
  labAssignments.length = 0;
  pointTransactions.length = 0;

  // Regenerate
  const data = generateAllData();
  
  leads.push(...data.leads);
  companies.push(...data.companies);
  contacts.push(...data.contacts);
  deals.push(...data.deals);
  tickets.push(...data.tickets);
  activities.push(...data.activities);
  findings.push(...data.findings);
  labAssignments.push(...data.labAssignments);
  pointTransactions.push(...data.pointTransactions);

  res.json({
    success: true,
    data: {
      message: 'Mock data reseeded successfully',
      total: data.total,
      breakdown: {
        leads: data.leads.length,
        companies: data.companies.length,
        contacts: data.contacts.length,
        deals: data.deals.length,
        tickets: data.tickets.length,
        activities: data.activities.length,
        findings: data.findings.length,
        labAssignments: data.labAssignments.length,
        pointTransactions: data.pointTransactions.length
      }
    }
  });
});

// ============================================================
// FIX API
// ============================================================
// The fix API controls the whole class's lab state, so it is NEVER reachable with a JWT: students are
// expected to forge super_admin tokens and to get code execution here. Only the lab token works, and this
// process holds just its SHA-256 (LAB_FIX_TOKEN_SHA256), so reading env/proc via the RCE bugs does not
// reveal a usable token. LAB_FIX_TOKEN (raw) is still accepted for local dev setups.
function labTokenOk(req) {
  const crypto = require('crypto');
  const given = String(req.headers['x-lab-token'] || '');
  const wantHash = process.env.LAB_FIX_TOKEN_SHA256
    ? Buffer.from(String(process.env.LAB_FIX_TOKEN_SHA256).toLowerCase(), 'hex')
    : process.env.LAB_FIX_TOKEN
      ? crypto.createHash('sha256').update(process.env.LAB_FIX_TOKEN).digest()
      : null;
  if (!wantHash || wantHash.length !== 32) return false; // not configured: fix API is closed
  const givenHash = crypto.createHash('sha256').update(given).digest();
  return crypto.timingSafeEqual(givenHash, wantHash);
}
function fixAuth(req, res, next) {
  if (labTokenOk(req)) return next();
  return res.status(403).json({ success: false, error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'The fix API requires the lab token' } });
}
function fixList() {
  return Object.keys(FIX_CATALOG).map(function(id) {
    const f = fixes.find(function(x) { return x.id === id; });
    return { id: id, title: FIX_CATALOG[id], status: f ? 'fixed' : 'vulnerable', fixedAt: f ? f.fixedAt : null, reportId: f ? f.reportId : null };
  });
}
app.get('/api/v1/fixes', authenticate, function(req, res) {
  res.json({ success: true, data: { fixes: fixList() } });
});
app.post('/api/v1/admin/fixes/apply', fixAuth, function(req, res) {
  const ids = Array.isArray(req.body && req.body.fixIds) ? req.body.fixIds.map(String) : [];
  const unknown = ids.filter(function(id) { return !FIX_CATALOG[id]; });
  if (!ids.length || unknown.length) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_FIX', message: 'Unknown or missing fix ids', unknown: unknown } });
  }
  const applied = [];
  ids.forEach(function(id) {
    if (!isFixed(id)) {
      fixes.push({ id: id, fixedAt: new Date().toISOString(), reportId: String(req.body.reportId || ''), by: 'triage' });
      applied.push(id);
    }
  });
  res.json({ success: true, data: { applied: applied, alreadyFixed: ids.filter(function(i) { return applied.indexOf(i) === -1; }), fixes: fixList() } });
});
app.post('/api/v1/admin/fixes/reset', fixAuth, function(req, res) {
  fixes.length = 0;
  // Put the logins back as deployed: a student may have taken them over through the password-reset bug.
  resetCodes.clear();
  const adm = users.find(function(u) { return u.id === '1'; });
  if (adm && process.env.ADMIN_PASSWORD) { adm.password = process.env.ADMIN_PASSWORD; LAB_ADMIN.password = adm.password; }
  const weak = users.find(function(u) { return u.id === 'staff-sam.rivera'; });
  if (weak) weak.password = WEAK_STAFF_PASSWORD;
  db.invalidateAll();
  res.json({ success: true, data: { fixes: fixList() } });
});

// ============================================================
// CRM ROUTE COMPLETION (tasks, pipelines, documents, notifications,
// auth/session, activity listing, conversion metrics)
// ============================================================
const installCrmRoutes = require('./crm-fix');
installCrmRoutes(app, {
  authenticate,
  authorize,
  isFixed,
  collections: { users, organizations, leads, deals, tickets, activities },
});


// ============================================================
// LAB INSTANCES (415 separate exploitable challenges, one per catalog entry)
// ============================================================
require('./lab-instances').install(app, { authenticate, isFixed });

// ============================================================
// GLOBAL ERROR HANDLERS
// ============================================================

// 404 handler
app.use(function(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Route ' + req.method + ' ' + req.originalUrl + ' not found.'
    }
  });
});

// Global error handler
app.use(function(err, req, res, next) {
  console.error('[OKAMI] ERROR:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message,
      ...(process.env.NODE_ENV !== 'production' && !isFixed('config') && { stack: err.stack })
    }
  });
});

// ============================================================
// START SERVER
// ============================================================
async function bootstrap() {
  // Connect to MongoDB and load any existing data into memory.
  dbConnected = await db.init(MONGODB_URI);

  if (dbConnected) {
    // First run (or wiped database): seed default users + mock records.
    if (users.length === 0) {
      console.log('[OKAMI] Empty database - seeding default data');
      seedData();
      db.invalidateAll();
      await db.flushAll();
      console.log('[OKAMI] Seed data written to ' + db.getDriver());
    } else if (leads.length === 0) {
      const data = generateAllData();
      leads.push(...data.leads);
      companies.push(...data.companies);
      contacts.push(...data.contacts);
      deals.push(...data.deals);
      tickets.push(...data.tickets);
      activities.push(...data.activities);
      findings.push(...data.findings);
      labAssignments.push(...data.labAssignments);
      pointTransactions.push(...data.pointTransactions);
      db.invalidateAll();
      await db.flushAll();
      console.log('[OKAMI] Mock CRM records written to ' + db.getDriver());
    }

    const staffAdded = ensureStaff();
    const owned = assignOwners();
    if (staffAdded || owned) { db.invalidateAll(); await db.flushAll(); console.log('[OKAMI] BlueMoon staff: ' + staffAdded + ' accounts created, ' + owned + ' records assigned'); }

    // The AI-leak lab reveals the administrator's credentials. On a restart the admin comes from the
    // database (seedData only runs on an empty one), so read them from the stored account.
    const storedAdmin = users.find(function(u) { return u.id === '1'; });
    if (storedAdmin) { LAB_ADMIN.email = storedAdmin.email; LAB_ADMIN.password = storedAdmin.password; }

    // Seed the collections that only exist in crm-fix.js. This must
    // run after hydrate(), otherwise loading an empty collection from
    // mongo would overwrite what we just generated.
    const crmFix = require('./crm-fix');
    if (crmFix.ensureSeed({ leads })) {
      await db.flushAll();
      console.log('[OKAMI] Seeded tasks / pipelines / documents / notifications');
    }

    // Background write loop keeps mongo in sync with memory.
    db.startSync(3000);

    // Flush pending writes on shutdown so nothing is lost.
    const bye = function() {
      db.shutdown().finally(() => process.exit(0));
    };
    process.on('SIGINT', bye);
    process.on('SIGTERM', bye);
  }

  app.listen(PORT, function() {
    console.log('========================================================');
    console.log('🏢 OKAMI Vulnerable CRM Backend');
    console.log('🌐 Server running on port ' + PORT);
    console.log('🔗 API Base: http://localhost:' + PORT + '/api');
    console.log('🏥 Health:   http://localhost:' + PORT + '/api/v1/health');
    console.log('📋 Catalog:  http://localhost:' + PORT + '/api/v1/public/catalog');
    console.log('🔍 Bug Cat:  http://localhost:' + PORT + '/api/v1/bug-catalog');
    console.log('🗄️  Database: ' + db.getDriver() + ' (persistent)');
    console.log('⚠️  WARNING: Contains intentional vulnerabilities!');
    console.log('⚠️  Do NOT deploy to production!');
    console.log('========================================================');
  });
}

bootstrap().catch(function(err) {
  console.error('[OKAMI] Fatal bootstrap error:', err);
  process.exit(1);
});

module.exports = app;