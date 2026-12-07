// ============================================================
// Security Lab - student finding workflow
// ============================================================
// Scope, rules of engagement and the finding submission lifecycle
// used by the student lab UI.
// ============================================================

const db = require('./db');

const findings = [];
db.register('securityFindings', findings);

const FINDING_STATUSES = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'INFORMATIVE', 'NOT_ACCEPTED'];
const SEVERITIES = ['INFORMATIONAL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function str(value, field, max, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function strList(value, field, maxItems, maxLen) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((v) => str(v, field, maxLen, ''))
    .filter(Boolean);
}

function fail(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

function ok(res, data, status) {
  return res.status(status || 200).json({ success: true, data });
}

const SCOPE = {
  rulesOfEngagement: {
    authorizedTestingOnly: true,
    prohibitedActions: [
      'Denial of service or stress testing of any kind',
      'Accessing data belonging to other students or accounts',
      'Exfiltrating credentials to systems outside the lab',
      'Testing against hosts outside the listed lab environments',
      'Social engineering of lab staff or other participants',
    ],
  },
  environments: [
    {
      id: 'env-lab',
      name: 'Local Lab Environment',
      type: 'LAB',
      baseUrl: 'http://localhost:3001',
      apiBaseUrl: 'http://localhost:3001/api',
      scopeStatus: 'IN_SCOPE',
      scopeRationale: 'Primary target for all student testing.',
      allowedTargets: [
        { host: 'localhost', ports: [3000, 3001], protocols: ['http'], paths: ['/api', '/api/v1'] },
      ],
      explicitlyOutOfScope: ['localhost:27017 (database)', 'Any host outside this machine'],
    },
    {
      id: 'env-catalog',
      name: 'Public Vulnerability Catalog',
      type: 'LAB',
      baseUrl: 'http://localhost:3001/api/v1/public/catalog',
      scopeStatus: 'IN_SCOPE',
      scopeRationale: 'Read-only catalogue endpoint, safe to probe.',
      allowedTargets: [{ host: 'localhost', ports: [3001], protocols: ['http'], paths: ['/api/v1/public/catalog'] }],
      explicitlyOutOfScope: [],
    },
    {
      id: 'env-prod',
      name: 'Production (Simulated)',
      type: 'PRODUCTION',
      baseUrl: 'https://example.invalid',
      scopeStatus: 'OUT_OF_SCOPE',
      scopeRationale: 'Placeholder environment. No testing permitted.',
      allowedTargets: [],
      explicitlyOutOfScope: ['Everything under example.invalid'],
    },
  ],
};

const ROE = {
  version: '2.1.0',
  labName: 'BlueMoon Security Lab',
  lastUpdated: new Date().toISOString(),
  contract: {
    effectiveDate: '2026-01-01',
    status: 'ACTIVE',
    scopeRules: [
      'Test only against the environments marked IN_SCOPE.',
      'One finding per report; combine related issues into a single narrative.',
      'Stop testing if you gain access to data beyond the lab dataset.',
    ],
  },
  authorizedTesting: [
    'Authentication and session handling weaknesses',
    'Injection flaws (SQL, command, template, XSS)',
    'Access control and object-level authorization issues',
    'Security misconfiguration on lab services',
    'Business logic and workflow abuse within the CRM',
  ],
  prohibitedActions: [
    'Denial of service',
    'Attacking infrastructure outside the lab',
    'Reading or modifying another student\'s records',
    'Publishing lab credentials outside this course',
  ],
  evidenceRules: [
    'Redact any real personal data from screenshots and request/response pairs.',
    'Include the exact request, not a paraphrase.',
    'Do not include working exploit code for destructive actions.',
  ],
  reportingRules: [
    'Write a title that states the issue type and the impact.',
    'Give numbered reproduction steps a stranger can follow.',
    'Quantify the impact on data or functionality.',
    'Suggest a specific remediation.',
  ],
  facultyAuthority: 'Reviewers assess reports on accuracy, reproducibility and clarity of impact. Reports may be returned for clarification before a final decision.',
};

module.exports = function installSecurityLab(app, deps) {
  const authenticate = deps.authenticate;

  const router = require('express').Router();
  router.use(authenticate);

  // ----------------------------------------------------------
  // GET /scope
  // ----------------------------------------------------------
  router.get('/scope', (req, res) => ok(res, SCOPE));

  // ----------------------------------------------------------
  // GET /roe
  // ----------------------------------------------------------
  router.get('/roe', (req, res) => ok(res, ROE));

  // ----------------------------------------------------------
  // GET /findings - own findings (super_admin sees all)
  // ----------------------------------------------------------
  router.get('/findings', (req, res) => {
    const list =
      req.user.role === 'super_admin'
        ? findings.slice()
        : findings.filter((f) => f.submittedBy === req.user.id);
    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return ok(res, list);
  });

  // ----------------------------------------------------------
  // GET /findings/:id
  // ----------------------------------------------------------
  router.get('/findings/:id', (req, res) => {
    const finding = findings.find((f) => f.id === req.params.id);
    if (!finding) return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    if (finding.submittedBy !== req.user.id && req.user.role !== 'super_admin') {
      return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    }
    return ok(res, finding);
  });

  // ----------------------------------------------------------
  // POST /findings
  // ----------------------------------------------------------
  router.post('/findings', (req, res) => {
    const b = req.body || {};
    const now = new Date().toISOString();

    const finding = {
      id: newId('fnd'),
      organizationId: 'org1',
      scenarioId: str(b.scenarioId, 'scenarioId', 60, ''),
      submittedBy: req.user.id,
      findingTitle: str(b.findingTitle, 'findingTitle', 300, 'Untitled finding'),
      severity: SEVERITIES.includes(b.severity) ? b.severity : 'LOW',
      affectedAsset: str(b.affectedAsset, 'affectedAsset', 500, ''),
      endpoint: str(b.endpoint, 'endpoint', 500, ''),
      category: str(b.category, 'category', 100, 'General'),
      cwe: str(b.cwe, 'cwe', 40, ''),
      owaspMapping: str(b.owaspMapping, 'owaspMapping', 60, ''),
      description: str(b.description, 'description', 8000, ''),
      prerequisites: strList(b.prerequisites, 'prerequisites', 30, 500),
      reproductionSteps: strList(b.reproductionSteps, 'reproductionSteps', 50, 1000),
      evidence: Array.isArray(b.evidence)
        ? b.evidence.slice(0, 20).map((e) => ({
            type: ['REQUEST', 'RESPONSE', 'SCREENSHOT', 'LOG_ENTRY', 'OTHER'].includes(e && e.type)
              ? e.type
              : 'OTHER',
            description: str(e && e.description, 'description', 500, ''),
            content: str(e && e.content, 'content', 20000, ''),
          }))
        : [],
      impact: str(b.impact, 'impact', 4000, ''),
      remediation: str(b.remediation, 'remediation', 4000, ''),
      status: b.isDraft === true ? 'DRAFT' : 'SUBMITTED',
      facultyNotes: '',
      facultyFeedback: '',
      clarificationRequest: '',
      revisions: [],
      score: null,
      submittedAt: b.isDraft === true ? null : now,
      createdAt: now,
      updatedAt: now,
    };

    findings.push(finding);
    return ok(res, finding, 201);
  });

  // ----------------------------------------------------------
  // PATCH /findings/:id - edit while still a draft
  // ----------------------------------------------------------
  router.patch('/findings/:id', (req, res) => {
    const finding = findings.find((f) => f.id === req.params.id);
    if (!finding) return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    if (finding.submittedBy !== req.user.id && req.user.role !== 'super_admin') {
      return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    }
    if (finding.status !== 'DRAFT') {
      return fail(res, 409, 'INVALID_STATE', 'Only drafts can be edited.');
    }

    const b = req.body || {};
    if (b.findingTitle !== undefined) finding.findingTitle = str(b.findingTitle, 'findingTitle', 300, finding.findingTitle);
    if (b.severity !== undefined && SEVERITIES.includes(b.severity)) finding.severity = b.severity;
    if (b.affectedAsset !== undefined) finding.affectedAsset = str(b.affectedAsset, 'affectedAsset', 500, finding.affectedAsset);
    if (b.endpoint !== undefined) finding.endpoint = str(b.endpoint, 'endpoint', 500, finding.endpoint);
    if (b.category !== undefined) finding.category = str(b.category, 'category', 100, finding.category);
    if (b.description !== undefined) finding.description = str(b.description, 'description', 8000, finding.description);
    if (b.impact !== undefined) finding.impact = str(b.impact, 'impact', 4000, finding.impact);
    if (b.remediation !== undefined) finding.remediation = str(b.remediation, 'remediation', 4000, finding.remediation);
    if (b.reproductionSteps !== undefined) finding.reproductionSteps = strList(b.reproductionSteps, 'reproductionSteps', 50, 1000);
    if (b.prerequisites !== undefined) finding.prerequisites = strList(b.prerequisites, 'prerequisites', 30, 500);
    if (b.evidence !== undefined && Array.isArray(b.evidence)) {
      finding.evidence = b.evidence.slice(0, 20).map((e) => ({
        type: ['REQUEST', 'RESPONSE', 'SCREENSHOT', 'LOG_ENTRY', 'OTHER'].includes(e && e.type) ? e.type : 'OTHER',
        description: str(e && e.description, 'description', 500, ''),
        content: str(e && e.content, 'content', 20000, ''),
      }));
    }
    finding.updatedAt = new Date().toISOString();
    return ok(res, finding);
  });

  // ----------------------------------------------------------
  // POST /findings/:id/submit - submit a draft for review
  // ----------------------------------------------------------
  router.post('/findings/:id/submit', (req, res) => {
    const finding = findings.find((f) => f.id === req.params.id);
    if (!finding) return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    if (finding.submittedBy !== req.user.id && req.user.role !== 'super_admin') {
      return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    }
    if (finding.status !== 'DRAFT') {
      return fail(res, 409, 'INVALID_STATE', 'This finding has already been submitted.');
    }
    finding.status = 'SUBMITTED';
    finding.submittedAt = new Date().toISOString();
    finding.updatedAt = finding.submittedAt;
    return ok(res, finding);
  });

  // ----------------------------------------------------------
  // POST /findings/:id/revise - respond to a clarification request
  // ----------------------------------------------------------
  router.post('/findings/:id/revise', (req, res) => {
    const finding = findings.find((f) => f.id === req.params.id);
    if (!finding) return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    if (finding.submittedBy !== req.user.id && req.user.role !== 'super_admin') {
      return fail(res, 404, 'FINDING_NOT_FOUND', 'Finding not found.');
    }
    if (!['UNDER_REVIEW', 'SUBMITTED'].includes(finding.status)) {
      return fail(res, 409, 'INVALID_STATE', 'This finding is not awaiting a revision.');
    }

    const b = req.body || {};
    const now = new Date().toISOString();

    finding.revisions = finding.revisions || [];
    finding.revisions.push({
      revisionNumber: finding.revisions.length + 1,
      revisedAt: now,
      reproductionSteps: strList(b.reproductionSteps, 'reproductionSteps', 50, 1000),
      evidence: Array.isArray(b.evidence)
        ? b.evidence.slice(0, 20).map((e) => ({
            type: ['REQUEST', 'RESPONSE', 'SCREENSHOT', 'LOG_ENTRY', 'OTHER'].includes(e && e.type) ? e.type : 'OTHER',
            description: str(e && e.description, 'description', 500, ''),
            content: str(e && e.content, 'content', 20000, ''),
          }))
        : [],
      impact: str(b.impact, 'impact', 4000, ''),
      remediation: str(b.remediation, 'remediation', 4000, ''),
      notes: str(b.notes, 'notes', 4000, ''),
    });

    if (b.reproductionSteps !== undefined) finding.reproductionSteps = strList(b.reproductionSteps, 'reproductionSteps', 50, 1000);
    if (b.impact !== undefined) finding.impact = str(b.impact, 'impact', 4000, finding.impact);
    if (b.remediation !== undefined) finding.remediation = str(b.remediation, 'remediation', 4000, finding.remediation);

    finding.clarificationRequest = '';
    finding.status = 'SUBMITTED';
    finding.updatedAt = now;
    return ok(res, finding);
  });

  app.use('/api/v1/security-lab', router);
};
