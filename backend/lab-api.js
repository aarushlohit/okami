// API injection (30): operator injection, parameter pollution, mass assignment, template injection,
// excessive data exposure, SSRF. Registered into lab-instances.js.
// INTENTIONALLY VULNERABLE: training use only.
const crypto = require('crypto');

module.exports = function register({ add, findFlag }) {
  let n = 0;
  const mk = (o) => add(Object.assign({ id: 'API-' + String(++n).padStart(3, '0'), sub: 'API Injection', auth: true, cwe: 'CWE-74', owasp: 'A03:2021', sev: 'P2 High' }, o));
  const ok = (d, res, extra) => res.json({ success: true, data: Object.assign({ flag: d.flag }, extra || {}) });
  const no = (res, code, msg) => res.status(code || 403).json({ success: false, error: { code: code === 401 ? 'AUTH_FAILED' : 'FORBIDDEN', message: msg || 'Forbidden' } });
  const sub = (d, req) => req.path.slice(('/api/v1/labs/' + d.id).length);

  // ---------------------------------------------------------------- 1. operator injection in a JSON login
  const evalCond = (val, cond) => {
    if (cond === null || typeof cond !== 'object') return val === cond;
    return Object.entries(cond).every(([op, arg]) => ({
      $ne: () => val !== arg, $gt: () => val > arg, $regex: () => new RegExp(arg).test(val),
      $exists: () => (val !== undefined) === !!arg, $nin: () => !arg.includes(val),
    }[op] || (() => false))());
  };
  [['$ne', { $ne: '' }], ['$gt', { $gt: '' }], ['$regex', { $regex: '.*' }], ['$exists', { $exists: true }], ['$nin', { $nin: ['x'] }]].forEach(([op, attack]) => {
    const pass = crypto.randomBytes(9).toString('hex');
    mk({ fix: 'sqli', technique: `Operator injection: the login accepts a query operator (${op}) in place of the password`, title: `Document-store login (${op})`, cwe: 'CWE-943', variant: { op },
      hint: 'POST {user, pass} as JSON. The back end is a document store that understands query operators.',
      handle(req, res) {
        const b = req.body || {};
        if (this.fixedNow) return typeof b.user === 'string' && typeof b.pass === 'string' && b.user === 'admin' && b.pass === pass ? ok(this, res) : no(res, 401, 'Wrong user or password');
        return b.user === 'admin' && evalCond(pass, b.pass) ? ok(this, res) : no(res, 401, 'Wrong user or password');
      },
      async solve(call) { return findFlag(await call('POST', `/api/v1/labs/${this.id}`, { body: { user: 'admin', pass: attack } })); } });
  });

  // ---------------------------------------------------------------- 2. HTTP parameter pollution
  [['role', 'admin', 'user'], ['price', '0', '100'], ['user', 'admin', 'guest'], ['discount', '100', '5'], ['scope', 'admin', 'read']].forEach(([param, evil, good]) => {
    mk({ fix: 'mass', technique: `HTTP parameter pollution: the check reads the first "${param}", the handler uses the last`, title: `Order API (${param})`, cwe: 'CWE-235', variant: { param },
      hint: `GET ?${param}=... A validator and the business logic read the parameter differently.`,
      handle(req, res) {
        const v = req.query[param];
        const list = Array.isArray(v) ? v : [v];
        if (this.fixedNow && list.length > 1) return no(res, 400, 'Duplicate parameter');
        const checked = String(list[0]), used = String(this.fixedNow ? list[0] : list[list.length - 1]);
        if (checked !== good) return no(res, 403, `${param} is not allowed`);
        return used === evil ? ok(this, res, { [param]: used }) : res.json({ success: true, data: { [param]: used } });
      },
      async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}?${param}=${good}&${param}=${evil}`)); } });
  });

  // ---------------------------------------------------------------- 3. mass assignment on create
  [['role', 'admin'], ['balance', 99999], ['verified', true], ['plan', 'enterprise'], ['isStaff', true]].forEach(([field, value]) => {
    mk({ fix: 'mass', technique: `Mass assignment: the create endpoint copies the privileged field "${field}"`, title: `Account creation (${field})`, cwe: 'CWE-915', variant: { field },
      hint: 'POST {name} creates your account. The server stores whatever object it receives.',
      handle(req, res) {
        const b = req.body || {};
        const acct = this.fixedNow ? { name: String(b.name || '') } : Object.assign({ name: '' }, b);
        return acct[field] === value ? ok(this, res, { created: acct }) : res.status(201).json({ success: true, data: { created: acct } });
      },
      async solve(call) { return findFlag(await call('POST', `/api/v1/labs/${this.id}`, { body: { name: 'mallory', [field]: value } })); } });
  });

  // ---------------------------------------------------------------- 4. template injection exposing server data
  [['{{', '}}'], ['${', '}'], ['<%=', '%>'], ['#{', '}'], ['[[', ']]']].forEach(([open, close]) => {
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    mk({ fix: 'cmdi', technique: `Server-side template injection (${open} ${close}) exposes the render context`, title: `Greeting cards (${open}${close})`, cwe: 'CWE-1336', variant: { open },
      hint: `POST {template}. The server fills ${open}name${close}. What else is in the context it renders with?`,
      handle(req, res) {
        const t = String((req.body || {}).template || '');
        const ctx = this.fixedNow ? { name: 'friend' } : { name: 'friend', secret: this.flag, env: 'production' };
        const out = t.replace(new RegExp(esc(open) + '\\s*([a-z]+)\\s*' + esc(close), 'g'), (m, k) => (k in ctx ? String(ctx[k]) : ''));
        return res.json({ success: true, data: { rendered: out } });
      },
      async solve(call) { return findFlag(await call('POST', `/api/v1/labs/${this.id}`, { body: { template: `${open}secret${close}` } })); } });
  });

  // ---------------------------------------------------------------- 5. excessive data exposure through field selection
  ['fields', 'include', 'expand', 'select', 'projection'].forEach((param) => {
    mk({ fix: 'secrets', technique: `Excessive data exposure: the "${param}" parameter selects any field, including internal ones`, title: `Customer API (${param})`, cwe: 'CWE-213', variant: { param },
      hint: `GET ?${param}=name,email returns just those fields. Which others exist?`,
      handle(req, res) {
        const rec = { name: 'Sam Rivera', email: 'sam.rivera@okami.ai', internalNote: this.flag, creditLimit: 5000 };
        const allowed = ['name', 'email'];
        const want = String(req.query[param] || 'name,email').split(',').map((s) => s.trim()).filter(Boolean);
        const out = {}; want.filter((k) => this.fixedNow ? allowed.includes(k) : k in rec).forEach((k) => { out[k] = rec[k]; });
        return res.json({ success: true, data: out });
      },
      async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}?${param}=internalNote`)); } });
  });

  // ---------------------------------------------------------------- 6. SSRF to a loopback-only service
  const PORT = process.env.PORT || 3001;
  const isLoop = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  [
    ['no filter', () => true, (id) => `http://localhost:${PORT}/api/v1/labs/${id}/internal`],
    ['"localhost" is blocked', (u) => !/localhost/i.test(u), (id) => `http://127.0.0.1:${PORT}/api/v1/labs/${id}/internal`],
    ['"127.0.0.1" is blocked', (u) => !/127\.0\.0\.1/.test(u), (id) => `http://127.1:${PORT}/api/v1/labs/${id}/internal`],
    ['"localhost" and "127." are blocked', (u) => !/localhost|127\./i.test(u), (id) => `http://[::1]:${PORT}/api/v1/labs/${id}/internal`],
    ['"localhost", "127." and "[" are blocked', (u) => !/localhost|127\.|\[/i.test(u), (id) => `http://2130706433:${PORT}/api/v1/labs/${id}/internal`],
  ].forEach(([why, rule, build]) => {
    mk({ fix: 'access', technique: `SSRF: the server fetches a URL for you and can reach a loopback-only service; ${why}`, title: `Link preview (${why.split(' ')[0]})`, cwe: 'CWE-918', sev: 'P1 Critical', variant: { why },
      noAuth: (req) => sub({ id: req.params.id }, req) === '/internal',
      hint: 'GET ?url=... fetches a page and shows you a preview. There is an internal-only /internal page on this service.',
      async handle(req, res) {
        if (sub(this, req) === '/internal') return isLoop(req) ? ok(this, res, { internal: true }) : no(res, 403, 'Internal only');
        const u = String(req.query.url || '');
        if (this.fixedNow ? !/^https:\/\/[a-z0-9.-]+\.example\.invalid\//.test(u) : !rule(u)) return no(res, 400, 'URL not allowed');
        try {
          const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(3000) });
          return res.json({ success: true, data: { status: r.status, preview: (await r.text()).slice(0, 400) } });
        } catch (e) { return no(res, 502, 'Could not fetch that URL'); }
      },
      async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}?url=${encodeURIComponent(build(this.id))}`)); } });
  });
};
