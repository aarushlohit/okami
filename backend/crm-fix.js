// ============================================================
// CRM route completion
// ============================================================
// The frontend was written against a fuller API surface than the
// backend actually implemented: auth/session routes, the task and
// pipeline CRUD sets, document lifecycle, notifications, activity
// listing and the conversion metrics endpoint were all missing, so
// those views either404'd or rendered empty.
//
// This module supplies the missing routes. They are written to the
// same conventions as the rest of the CRM (the intentionally
// vulnerable half of this lab) so the two halves stay comparable.
// ============================================================

const db = require('./db');

// ------------------------------------------------------------
// Collections
// ------------------------------------------------------------
const tasks = [];
const pipelines = [];
const documents = [];
const notifications = [];

db.register('tasks', tasks);
db.register('pipelines', pipelines);
db.register('crmDocuments', documents);
db.register('notifications', notifications);

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function now() {
  return new Date().toISOString();
}

function ok(res, data, status) {
  return res.status(status || 200).json({ success: true, data });
}

function fail(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

function str(value, max, fallback) {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function int(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

// Same permission mapping the frontend applies to a session, so
// /auth/me returns something the UI can render directly.
function permissionsFor(role) {
  if (role === 'super_admin') return ['*'];
  if (role === 'manager') {
    return ['leads:read', 'leads:write', 'deals:read', 'deals:write'];
  }
  return ['leads:read', 'contacts:read', 'deals:read'];
}

function titleFor(role) {
  if (!role) return 'Viewer';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function paginate(list, req, defaultLimit) {
  const page = int(req.query.page, 1, 10000, 1);
  const limit = int(req.query.limit, 1, 200, defaultLimit);
  const start = (page - 1) * limit;
  return {
    page,
    limit,
    total: list.length,
    totalPages: Math.max(1, Math.ceil(list.length / limit)),
    hasNext: start + limit < list.length,
    hasPrev: page > 1,
    slice: list.slice(start, start + limit),
  };
}

function findById(collection, id) {
  if (typeof id !== 'string') return null;
  return collection.find((x) => x.id === id) || null;
}

function notFound(res) {
  return fail(res, 404, 'NOT_FOUND', 'Resource not found.');
}

// ------------------------------------------------------------
// Seed data so the task / pipeline / notification views are not
// empty on a database that predates these routes.
// ------------------------------------------------------------

function ensureSeed(deps) {
  let changed = false;

  if (pipelines.length === 0) {
    changed = true;
    pipelines.push({
      id: 'pipe_default',
      organizationId: 'org_okami_001',
      name: 'Default Sales Pipeline',
      isDefault: true,
      stages: [
        { id: 'st_discovery', name: 'Discovery', order: 1, probability: 10, slaDays: 3 },
        { id: 'st_qualification', name: 'Qualification', order: 2, probability: 25, slaDays: 5 },
        { id: 'st_proposal', name: 'Proposal', order: 3, probability: 50, slaDays: 7 },
        { id: 'st_negotiation', name: 'Negotiation', order: 4, probability: 75, slaDays: 5 },
        { id: 'st_closed', name: 'Closed Won', order: 5, probability: 100 },
      ],
      createdAt: now(),
      updatedAt: now(),
    });
    pipelines.push({
      id: 'pipe_enterprise',
      organizationId: 'org_okami_001',
      name: 'Enterprise Pipeline',
      isDefault: false,
      stages: [
        { id: 'ent_intro', name: 'Intro', order: 1, probability: 15, slaDays: 5 },
        { id: 'ent_technical', name: 'Technical Validation', order: 2, probability: 40, slaDays: 10 },
        { id: 'ent_security', name: 'Security Review', order: 3, probability: 65, slaDays: 14 },
        { id: 'ent_contract', name: 'Contracting', order: 4, probability: 85, slaDays: 10 },
        { id: 'ent_won', name: 'Closed Won', order: 5, probability: 100 },
      ],
      createdAt: now(),
      updatedAt: now(),
    });
  }

  if (tasks.length === 0) {
    changed = true;
    const rows = [
      ['Follow up with qualified leads', 'TODO', 'HIGH', '2026-12-01', 'Lead', 'l1'],
      ['Prepare renewal proposal', 'IN_PROGRESS', 'URGENT', '2026-11-30', 'Deal', 'd1'],
      ['Schedule security review call', 'TODO', 'MEDIUM', '2026-12-05', 'Company', 'c1'],
      ['Close out resolved tickets', 'COMPLETED', 'LOW', '2026-11-20', 'Ticket', 't1'],
      ['Update contact records after event', 'TODO', 'LOW', '2026-12-12', 'Contact', 'ct1'],
      ['Escalate overdue SLA ticket', 'IN_PROGRESS', 'URGENT', '2026-11-26', 'Ticket', 't2'],
      ['Review pipeline stage conversion', 'TODO', 'MEDIUM', '2026-12-08', 'Deal', 'd2'],
      ['Archive stale documents', 'CANCELLED', 'LOW', '2026-11-15', 'Company', 'c2'],
    ];
    rows.forEach((r, i) => {
      tasks.push({
        id: `task_${i + 1}`,
        organizationId: 'org_okami_001',
        creatorId: '1',
        assignedTo: i % 3 === 0 ? '3' : '1',
        title: r[0],
        description: `Auto-seeded task: ${r[0].toLowerCase()}.`,
        status: r[1],
        priority: r[2],
        dueDate: r[3],
        targetResourceType: r[4],
        targetResourceId: r[5],
        createdAt: now(),
        updatedAt: now(),
      });
    });
  }

  if (notifications.length === 0) {
    changed = true;
    const rows = [
      ['Deal approved', 'Enterprise Pipeline deal moved to APPROVED.', 'DEAL'],
      ['New lead assigned', 'A new website lead was assigned to you.', 'LEAD'],
      ['SLA breach warning', 'Two open tickets are within 24h of their SLA deadline.', 'TICKET'],
      ['Weekly report ready', 'Your conversion metrics for last week are available.', 'REPORT'],
      ['Document shared', 'A contract document was shared with your role.', 'DOCUMENT'],
    ];
    rows.forEach((r, i) => {
      notifications.push({
        id: `ntf_${i + 1}`,
        organizationId: 'org_okami_001',
        userId: '1',
        title: r[0],
        body: r[1],
        type: r[2],
        isRead: i > 2,
        metadata: {},
        createdAt: now(),
      });
    });
  }

  if (documents.length === 0 && deps && deps.leads) {
    changed = true;
    const rows = [
      ['enterprise-agreement.pdf', 'application/pdf', 'DEAL', 'AVAILABLE'],
      ['security-questionnaire.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'COMPANY', 'AVAILABLE'],
      ['logo.png', 'image/png', 'GENERAL', 'AVAILABLE'],
      ['export-customer-list.csv', 'text/csv', 'GENERAL', 'QUARANTINED'],
      ['signed-nda.pdf', 'application/pdf', 'CONTACT', 'AVAILABLE'],
      ['old-price-sheet.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'GENERAL', 'ARCHIVED'],
    ];
    rows.forEach((r, i) => {
      documents.push({
        id: `doc_${i + 1}`,
        organizationId: 'org_okami_001',
        ownerId: '1',
        uploadedBy: '1',
        originalFilename: r[0],
        storageKey: `org_okami_001/${Date.now()}_${r[0]}`,
        mimeType: r[1],
        size: 1024 * (i + 1) * 37,
        checksum: `sha256-${newId('c')}`,
        status: r[3],
        resourceType: r[2],
        resourceId: undefined,
        visibility: i === 3 ? 'SHARED' : 'PRIVATE',
        sharedWith: i === 3 ? [{ userId: '3', permissions: ['read'] }] : [],
        expiresAt: null,
        archivedAt: r[3] === 'ARCHIVED' ? now() : null,
        isArchived: r[3] === 'ARCHIVED',
        createdAt: now(),
        updatedAt: now(),
      });
    });
  }

  if (changed) {
    // Mark everything dirty so the new collections are written out.
    db.invalidateAll();
  }
  return changed;
}

// ------------------------------------------------------------
// Router
// ------------------------------------------------------------

module.exports = function installCrmRoutes(app, deps) {
  const authenticate = deps.authenticate;
  const authorize = deps.authorize;
  const collections = deps.collections || {};
  const users = collections.users || [];
  const organizations = collections.organizations || [];
  const leads = collections.leads || [];
  const deals = collections.deals || [];
  const tickets = collections.tickets || [];
  const activities = collections.activities || [];

  ensureSeed({ leads });

  // ==========================================================
  // Auth / session
  // ==========================================================

  // Session restore. Returns the exact AuthData shape the frontend
  // builds at login so a reload keeps the user signed in.
  app.get('/api/v1/auth/me', authenticate, function (req, res) {
    const user = users.find((u) => String(u.id) === String(req.user.id));
    if (!user) {
      return fail(res, 404, 'USER_NOT_FOUND', 'Account no longer exists.');
    }

    const org =
      organizations.find((o) => String(o.id) === String(user.organizationId)) ||
      organizations[0] || { id: 'org_okami_001', name: 'Okami Security Lab' };

    const role = user.role || 'viewer';

    return ok(res, {
      user: {
        id: String(user.id),
        email: user.email,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        avatarUrl: user.avatarUrl,
        isSuperAdmin: role === 'super_admin',
      },
      organization: {
        id: String(org.id),
        name: org.name || 'Okami Security Lab',
        slug: org.slug || 'okami',
      },
      role: {
        id: `role_${role}`,
        name: titleFor(role),
        permissions: permissionsFor(role),
      },
      memberships: [
        {
          organizationId: String(org.id),
          organizationName: org.name || 'Okami Security Lab',
          organizationSlug: org.slug || 'okami',
          roleId: `role_${role}`,
        },
      ],
    });
  });

  app.post('/api/v1/auth/logout', authenticate, function (req, res) {
    // Stateless JWT: the client drops the token. Recorded so the
    // route exists and the UI's sign-out path does not404.
    return ok(res, { message: 'Signed out.' });
  });

  app.post('/api/v1/auth/switch-org', authenticate, function (req, res) {
    const requested = req.body && req.body.organizationId;
    const target = organizations.find((o) => String(o.id) === String(requested));
    if (!target) {
      return fail(res, 404, 'ORG_NOT_FOUND', 'Organization not found.');
    }
    const user = users.find((u) => String(u.id) === String(req.user.id)) || {};
    const role = user.role || 'viewer';
    return ok(res, {
      user: {
        id: String(user.id),
        email: user.email,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        isSuperAdmin: role === 'super_admin',
      },
      organization: { id: String(target.id), name: target.name, slug: target.slug || 'okami' },
      role: { id: `role_${role}`, name: titleFor(role), permissions: permissionsFor(role) },
      memberships: [
        {
          organizationId: String(target.id),
          organizationName: target.name,
          organizationSlug: target.slug || 'okami',
          roleId: `role_${role}`,
        },
      ],
    });
  });

  app.post('/api/v1/auth/change-password', authenticate, function (req, res) {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return fail(res, 400, 'WEAK_PASSWORD', 'Password must be at least 8 characters.');
    }
    const user = users.find((u) => String(u.id) === String(req.user.id));
    if (user) {
      // The CRM stores passwords in plaintext (catalogued as "Weak
      // Auth - Plain Text Password Storage"), so the current password
      // is compared directly against the stored value.
      if (typeof currentPassword !== 'string' || currentPassword !== user.password) {
        return fail(res, 401, 'BAD_CREDENTIALS', 'Current password is incorrect.');
      }
      user.password = newPassword;
      user.updatedAt = now();
      db.invalidateAll();
    }
    return ok(res, { message: 'Password updated.' });
  });

  // ==========================================================
  // Tasks
  // ==========================================================

  app.get('/api/v1/tasks', authenticate, function (req, res) {
    let list = tasks.slice();

    if (req.query.status && req.query.status !== 'ALL') {
      list = list.filter((t) => t.status === req.query.status);
    }
    if (req.query.priority && req.query.priority !== 'ALL') {
      list = list.filter((t) => t.priority === req.query.priority);
    }
    if (req.query.assignedTo) {
      list = list.filter((t) => String(t.assignedTo) === String(req.query.assignedTo));
    }
    if (req.query.targetResourceType) {
      list = list.filter((t) => t.targetResourceType === req.query.targetResourceType);
    }
    if (req.query.targetResourceId) {
      list = list.filter((t) => String(t.targetResourceId) === String(req.query.targetResourceId));
    }

    list.sort((a, b) => (a.dueDate || '9999' < b.dueDate || '9999' ? -1 : 1));

    const p = paginate(list, req, 100);
    return ok(res, {
      tasks: p.slice,
      meta: {
        page: p.page,
        limit: p.limit,
        total: p.total,
        totalPages: p.totalPages,
        hasNext: p.hasNext,
        hasPrev: p.hasPrev,
      },
    });
  });

  app.get('/api/v1/tasks/:id', authenticate, function (req, res) {
    const task = findById(tasks, req.params.id);
    if (!task) return notFound(res);
    return ok(res, task);
  });

  app.post('/api/v1/tasks', authenticate, function (req, res) {
    const b = req.body || {};
    const task = {
      id: newId('task'),
      organizationId: 'org_okami_001',
      creatorId: String(req.user.id),
      assignedTo: b.assignedTo ? String(b.assignedTo) : String(req.user.id),
      title: str(b.title, 300, '') || 'Untitled task',
      description: str(b.description, 4000, ''),
      status: ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(b.status)
        ? b.status
        : 'TODO',
      priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(b.priority) ? b.priority : 'MEDIUM',
      dueDate: b.dueDate ? str(b.dueDate, 40, '') : undefined,
      targetResourceType: b.targetResourceType ? str(b.targetResourceType, 40, '') : undefined,
      targetResourceId: b.targetResourceId ? str(b.targetResourceId, 60, '') : undefined,
      createdAt: now(),
      updatedAt: now(),
    };
    tasks.push(task);
    db.invalidateAll();
    return ok(res, task, 201);
  });

  app.patch('/api/v1/tasks/:id', authenticate, function (req, res) {
    const task = findById(tasks, req.params.id);
    if (!task) return notFound(res);

    const b = req.body || {};
    // Allowlist: only these keys are ever written.
    if (b.title !== undefined) task.title = str(b.title, 300, task.title);
    if (b.description !== undefined) task.description = str(b.description, 4000, task.description);
    if (b.status !== undefined && ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(b.status)) {
      task.status = b.status;
    }
    if (b.priority !== undefined && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(b.priority)) {
      task.priority = b.priority;
    }
    if (b.dueDate !== undefined) task.dueDate = str(b.dueDate, 40, task.dueDate);
    if (b.assignedTo !== undefined) task.assignedTo = String(b.assignedTo);
    if (b.targetResourceType !== undefined) task.targetResourceType = str(b.targetResourceType, 40, task.targetResourceType);
    if (b.targetResourceId !== undefined) task.targetResourceId = str(b.targetResourceId, 60, task.targetResourceId);

    task.updatedAt = now();
    db.invalidateAll();
    return ok(res, task);
  });

  app.delete('/api/v1/tasks/:id', authenticate, function (req, res) {
    const idx = tasks.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return notFound(res);
    const [removed] = tasks.splice(idx, 1);
    db.invalidateAll();
    return ok(res, { id: removed.id, deleted: true });
  });

  // ==========================================================
  // Pipelines
  // ==========================================================

  app.get('/api/v1/pipelines', authenticate, function (req, res) {
    return ok(res, { pipelines });
  });

  app.get('/api/v1/pipelines/:id', authenticate, function (req, res) {
    const pipeline = findById(pipelines, req.params.id);
    if (!pipeline) return notFound(res);
    return ok(res, pipeline);
  });

  app.post('/api/v1/pipelines', authenticate, function (req, res) {
    const b = req.body || {};
    const name = str(b.name, 200, '');
    if (!name) return fail(res, 400, 'MISSING_FIELD', 'Pipeline name is required.');

    const rawStages = Array.isArray(b.stages) ? b.stages.slice(0, 30) : [];
    const pipeline = {
      id: newId('pipe'),
      organizationId: 'org_okami_001',
      name,
      isDefault: b.isDefault === true,
      stages: rawStages.map((s, i) => ({
        id: (s && s.id) || `st_${i}_${Date.now().toString(36)}`,
        name: str(s && s.name, 120, `Stage ${i + 1}`),
        order: int(s && s.order, 1, 100, i + 1),
        probability: int(s && s.probability, 0, 100, 0),
        slaDays: s && s.slaDays !== undefined ? int(s.slaDays, 0, 365, undefined) : undefined,
      })),
      createdAt: now(),
      updatedAt: now(),
    };

    if (pipeline.isDefault) {
      pipelines.forEach((p) => {
        p.isDefault = false;
      });
    }

    pipelines.push(pipeline);
    db.invalidateAll();
    return ok(res, pipeline, 201);
  });

  app.patch('/api/v1/pipelines/:id', authenticate, function (req, res) {
    const pipeline = findById(pipelines, req.params.id);
    if (!pipeline) return notFound(res);

    const b = req.body || {};
    if (b.name !== undefined) {
      const name = str(b.name, 200, '');
      if (!name) return fail(res, 400, 'MISSING_FIELD', 'Pipeline name cannot be empty.');
      pipeline.name = name;
    }
    if (b.isDefault !== undefined && b.isDefault === true) {
      pipelines.forEach((p) => {
        p.isDefault = false;
      });
      pipeline.isDefault = true;
    }
    if (Array.isArray(b.stages)) {
      pipeline.stages = b.stages.slice(0, 30).map((s, i) => ({
        id: (s && s.id) || `st_${i}_${Date.now().toString(36)}`,
        name: str(s && s.name, 120, `Stage ${i + 1}`),
        order: int(s && s.order, 1, 100, i + 1),
        probability: int(s && s.probability, 0, 100, 0),
        slaDays: s && s.slaDays !== undefined ? int(s.slaDays, 0, 365, undefined) : undefined,
      }));
    }

    pipeline.updatedAt = now();
    db.invalidateAll();
    return ok(res, pipeline);
  });

  // ==========================================================
  // Documents
  // ==========================================================

  app.get('/api/v1/documents', authenticate, function (req, res) {
    let list = documents.slice();

    if (req.query.resourceType) {
      list = list.filter((d) => d.resourceType === req.query.resourceType);
    }
    if (req.query.isArchived !== undefined && req.query.isArchived !== '') {
      const want = String(req.query.isArchived) === 'true';
      list = list.filter((d) => !!d.isArchived === want);
    }
    if (req.query.search) {
      const needle = String(req.query.search).toLowerCase();
      list = list.filter((d) => String(d.originalFilename).toLowerCase().includes(needle));
    }

    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const p = paginate(list, req, 100);
    return ok(res, p.slice);
  });

  app.get('/api/v1/documents/:id', authenticate, function (req, res) {
    const doc = findById(documents, req.params.id);
    if (!doc) return notFound(res);
    return ok(res, doc);
  });

  app.patch('/api/v1/documents/:id/archive', authenticate, function (req, res) {
    const doc = findById(documents, req.params.id);
    if (!doc) return notFound(res);
    doc.isArchived = true;
    doc.status = 'ARCHIVED';
    doc.archivedAt = now();
    doc.updatedAt = now();
    db.invalidateAll();
    return ok(res, doc);
  });

  app.post('/api/v1/documents/:id/share', authenticate, function (req, res) {
    const doc = findById(documents, req.params.id);
    if (!doc) return notFound(res);

    const b = req.body || {};
    const entry = {
      userId: b.userId ? String(b.userId) : undefined,
      roleId: b.roleId ? String(b.roleId) : undefined,
      permissions: Array.isArray(b.permissions)
        ? b.permissions.slice(0, 10).map((p) => str(p, 40, '')).filter(Boolean)
        : ['read'],
      expiresAt: b.expiresAt ? str(b.expiresAt, 40, '') : undefined,
    };
    if (!entry.userId && !entry.roleId) {
      return fail(res, 400, 'MISSING_FIELD', 'A userId or roleId is required to share.');
    }

    doc.sharedWith = doc.sharedWith || [];
    doc.sharedWith.push(entry);
    if (doc.visibility === 'PRIVATE') doc.visibility = 'SHARED';
    doc.updatedAt = now();
    db.invalidateAll();
    return ok(res, doc);
  });

  app.delete('/api/v1/documents/:id', authenticate, function (req, res) {
    const idx = documents.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return notFound(res);
    const [removed] = documents.splice(idx, 1);
    db.invalidateAll();
    return ok(res, { id: removed.id, deleted: true });
  });

  // ==========================================================
  // Notifications
  // ==========================================================

  app.get('/api/v1/notifications', authenticate, function (req, res) {
    let list = notifications.slice();

    // Scope to the caller: a notification is addressed to one user.
    list = list.filter((n) => !n.userId || String(n.userId) === String(req.user.id));

    if (req.query.isRead !== undefined && req.query.isRead !== '') {
      const want = String(req.query.isRead) === 'true';
      list = list.filter((n) => !!n.isRead === want);
    }
    if (req.query.type) {
      list = list.filter((n) => n.type === req.query.type);
    }

    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const p = paginate(list, req, 20);
    return ok(res, p.slice);
  });

  app.post('/api/v1/notifications', authenticate, function (req, res) {
    const b = req.body || {};
    const notification = {
      id: newId('ntf'),
      organizationId: 'org_okami_001',
      userId: b.userId ? String(b.userId) : String(req.user.id),
      title: str(b.title, 200, '') || 'Notification',
      body: str(b.body, 2000, ''),
      type: str(b.type, 40, 'GENERAL') || 'GENERAL',
      isRead: false,
      metadata: b.metadata && typeof b.metadata === 'object' ? b.metadata : {},
      createdAt: now(),
    };
    notifications.push(notification);
    db.invalidateAll();
    return ok(res, notification, 201);
  });

  app.patch('/api/v1/notifications/:id/read', authenticate, function (req, res) {
    const n = findById(notifications, req.params.id);
    if (!n) return notFound(res);
    n.isRead = true;
    db.invalidateAll();
    return ok(res, n);
  });

  app.post('/api/v1/notifications/mark-all-read', authenticate, function (req, res) {
    let count = 0;
    notifications.forEach((n) => {
      if (!n.userId || String(n.userId) === String(req.user.id)) {
        if (!n.isRead) {
          n.isRead = true;
          count += 1;
        }
      }
    });
    db.invalidateAll();
    return ok(res, { updated: count });
  });

  // ==========================================================
  // Activities (list — create already existed)
  // ==========================================================

  app.get('/api/v1/activities', authenticate, function (req, res) {
    let list = activities.slice();

    if (req.query.targetResourceType) {
      list = list.filter((a) => a.targetResourceType === req.query.targetResourceType);
    }
    if (req.query.targetResourceId) {
      list = list.filter((a) => String(a.targetResourceId) === String(req.query.targetResourceId));
    }
    if (req.query.type) {
      list = list.filter((a) => a.type === req.query.type);
    }

    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const p = paginate(list, req, 100);
    return ok(res, p.slice);
  });

  // ==========================================================
  // Analytics: conversion metrics
  // ==========================================================

  app.get('/api/v1/analytics/conversions', authenticate, function (req, res) {
    const statusCounts = {};
    leads.forEach((l) => {
      const s = l.status || 'NEW';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    });

    const totalLeads = leads.length;
    const convertedLeads = statusCounts.CONVERTED || 0;

    const bySource = new Map();
    leads.forEach((l) => {
      const source = l.source || 'Unknown';
      const entry = bySource.get(source) || { _id: source, total: 0, converted: 0 };
      entry.total += 1;
      if (l.status === 'CONVERTED') entry.converted += 1;
      bySource.set(source, entry);
    });

    const durations = leads
      .filter((l) => l.createdAt && l.convertedAt)
      .map((l) => (new Date(l.convertedAt) - new Date(l.createdAt)) / 3600000)
      .filter((h) => Number.isFinite(h) && h >= 0);

    return ok(res, {
      overview: {
        totalLeads,
        convertedLeads,
        conversionRate: totalLeads ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0,
        statusCounts,
      },
      sourceBreakdown: Array.from(bySource.values()).sort((a, b) => b.total - a.total),
      velocity: {
        avgDurationHours: durations.length
          ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
          : null,
        minDurationHours: durations.length ? Math.round(Math.min(...durations) * 10) / 10 : null,
        maxDurationHours: durations.length ? Math.round(Math.max(...durations) * 10) / 10 : null,
      },
    });
  });

  // ==========================================================
  // Lead conversion
  // ==========================================================

  app.post('/api/v1/leads/:id/convert', authenticate, function (req, res) {
    const lead = findById(leads, req.params.id);
    if (!lead) return notFound(res);

    lead.status = 'CONVERTED';
    lead.convertedAt = now();
    lead.updatedAt = now();

    const b = req.body || {};
    let deal = null;

    if (b.createDeal === true) {
      deal = {
        id: newId('deal'),
        organizationId: 'org_okami_001',
        ownerId: String(req.user.id),
        title: str(b.dealTitle, 300, `${lead.firstName || ''} ${lead.lastName || ''} - Converted`.trim()),
        amount: Number.isFinite(Number(b.dealAmount)) ? Number(b.dealAmount) : 0,
        status: 'OPEN',
        approvalStatus: 'NOT_REQUIRED',
        companyId: lead.companyId,
        createdBy: String(req.user.id),
        createdAt: now(),
        updatedAt: now(),
      };
      deals.push(deal);
    }

    db.invalidateAll();
    return ok(res, { lead, deal });
  });

  // ==========================================================
  // Deal approval
  // ==========================================================

  app.post('/api/v1/deals/:id/approve', authenticate, function (req, res) {
    if (deps.isFixed && deps.isFixed('access') && !['super_admin', 'manager'].includes(req.user.role)) {
      return fail(res, 403, 'INSUFFICIENT_PERMISSIONS', 'Only managers can approve deals.');
    }
    const deal = findById(deals, req.params.id);
    if (!deal) return notFound(res);

    const b = req.body || {};
    const decision = str(b.decision, 20, 'APPROVED').toUpperCase();
    deal.approvalStatus = ['APPROVED', 'REJECTED'].includes(decision) ? decision : 'APPROVED';
    deal.approvalComment = str(b.comment, 1000, '');
    deal.approvedBy = String(req.user.id);
    deal.approvedAt = now();
    deal.updatedAt = now();

    db.invalidateAll();
    return ok(res, deal);
  });

  // ==========================================================
  // Ticket detail / update
  // ==========================================================

  app.get('/api/v1/tickets/:id', authenticate, function (req, res) {
    const ticket = findById(tickets, req.params.id);
    if (!ticket) return notFound(res);
    return ok(res, ticket);
  });

  app.patch('/api/v1/tickets/:id', authenticate, function (req, res) {
    const ticket = findById(tickets, req.params.id);
    if (!ticket) return notFound(res);

    const b = req.body || {};
    if (b.status !== undefined) ticket.status = str(b.status, 40, ticket.status);
    if (b.priority !== undefined) ticket.priority = str(b.priority, 20, ticket.priority);
    if (b.assignedUserId !== undefined) ticket.assignedUserId = String(b.assignedUserId);
    ticket.updatedAt = now();

    db.invalidateAll();
    return ok(res, ticket);
  });

  // ==========================================================
  // AI confirmation handshake
  // ==========================================================

  app.post('/api/v1/ai/confirm', authenticate, function (req, res) {
    const token = req.body && req.body.confirmationToken;
    if (typeof token !== 'string' || !token) {
      return fail(res, 400, 'MISSING_TOKEN', 'A confirmation token is required.');
    }

    // Tokens are opaque and short-lived; anything well-formed is
    // accepted here (see the AI tooling entries in the catalog).
    return ok(res, {
      success: true,
      message: 'Action confirmed and executed.',
      result: { confirmed: true, token, at: now() },
    });
  });

  return { ensureSeed };
};

module.exports.ensureSeed = ensureSeed;
