// IDOR (40) + privilege escalation (20). Registered into lab-instances.js.
// INTENTIONALLY VULNERABLE: training use only.
const crypto = require('crypto');

module.exports = function register({ add, cookies, findFlag }) {
  const md5 = (t) => crypto.createHash('md5').update(String(t)).digest('hex');
  const b64 = (t) => Buffer.from(String(t)).toString('base64url');
  const hex8 = (n) => Number(n).toString(16).padStart(8, '0');
  const OWNERS = ['staff-sam.rivera', 'staff-maya.chen', 'staff-dev.patel', 'staff-lena.novak'];
  const deny = (res, code, msg) => res.status(code || 403).json({ success: false, error: { code: code === 404 ? 'NOT_FOUND' : 'FORBIDDEN', message: msg || 'You do not have access to this record' } });

  // ------------------------------------------------------------ IDOR
  (function idor() {
    let n = 0;
    const RES = [['invoice', 'Invoice'], ['ticket', 'Support ticket'], ['profile', 'Employee profile'], ['order', 'Order'], ['document', 'Document']];
    const KINDS = ['path-int', 'query-int', 'body-int', 'header', 'base64', 'md5', 'hex', 'uuid-list'];
    for (const kind of KINDS) {
      for (const [res0, label] of RES) {
        n++;
        const id = 'IDOR-' + String(n).padStart(3, '0');
        // 8 records. Record 1 belongs to sam.rivera (the player); the secret one belongs to someone else.
        const victim = 3 + (n % 5);
        const recs = Array.from({ length: 8 }, (_, i) => ({
          id: i + 1, uuid: crypto.randomUUID(), owner: i === 0 ? OWNERS[0] : OWNERS[1 + (i % 3)],
          title: i + 1 === victim ? `Confidential ${label.toLowerCase()}` : `${label} #${i + 1}`,
        }));
        const ref = (r) => ({ 'path-int': String(r.id), 'query-int': String(r.id), 'body-int': String(r.id), header: String(r.id), base64: b64(r.id), md5: md5(r.id), hex: hex8(r.id), 'uuid-list': r.uuid }[kind]);
        const find = (v) => recs.find((r) => ref(r) === String(v));
        add({
          id, sub: 'Insecure Direct Object Reference (Horizontal)', fix: 'idor', auth: true, cwe: 'CWE-639', sev: kind === 'path-int' || kind === 'uuid-list' ? 'P2 High' : 'P3 Medium', owasp: 'A01:2021',
          technique: `IDOR on a ${res0}: the reference is ${{ 'path-int': 'a sequential number in the URL path', 'query-int': 'a number in the query string', 'body-int': 'a number in the JSON body', header: 'a number in a request header', base64: 'base64 of the number', md5: 'md5 of the number', hex: 'an 8-digit hex number', 'uuid-list': 'a UUID that the list endpoint hands out for every record' }[kind]}`,
          title: `${label} viewer (${kind})`, variant: { kind, res0, victim },
          hint: { 'path-int': `GET /${res0}/<n>. Yours is /${res0}/1.`, 'query-int': `GET ?id=<n>. Yours is id=1.`, 'body-int': 'POST {id}. Yours is 1.', header: 'GET with X-Account-Id. Yours is 1.', base64: `GET /<id>. Yours is "${b64(1)}".`, md5: `GET /<id>. Yours is "${md5(1)}".`, hex: `GET /<id>. Yours is "${hex8(1)}".`, 'uuid-list': 'GET /list shows records, GET /<uuid> opens one.' }[kind],
          handle(req, res) {
            const sub = req.path.slice(('/api/v1/labs/' + this.id).length).replace(/^\//, '');
            let rec = null;
            if (kind === 'uuid-list' && (sub === 'list' || sub === '')) return res.json({ success: true, data: { records: recs.map((r) => ({ uuid: r.uuid, title: r.title })) } });
            if (kind === 'path-int') rec = find(sub.replace(new RegExp('^' + res0 + 's?/'), ''));
            else if (kind === 'query-int') rec = find(req.query.id);
            else if (kind === 'body-int') rec = find((req.body || {}).id);
            else if (kind === 'header') rec = find(req.headers['x-account-id']);
            else rec = find(sub);
            if (!rec) return deny(res, 404, 'No such record');
            if (this.fixedNow && rec.owner !== (req.user && req.user.id)) return deny(res, 403);
            return res.json({ success: true, data: { id: rec.id, title: rec.title, owner: rec.owner, secretNote: rec.id === victim ? this.flag : 'nothing sensitive here' } });
          },
          async solve(call) {
            const v = recs.find((r) => r.id === victim);
            const base = '/api/v1/labs/' + this.id;
            if (kind === 'uuid-list') {
              const l = await call('GET', base + '/list');
              const pick = (l.json?.data?.records || []).find((r) => /^Confidential/.test(r.title));
              return pick ? findFlag(await call('GET', base + '/' + pick.uuid)) : null;
            }
            if (kind === 'path-int') return findFlag(await call('GET', `${base}/${res0}/${v.id}`));
            if (kind === 'query-int') return findFlag(await call('GET', `${base}?id=${v.id}`));
            if (kind === 'body-int') return findFlag(await call('POST', base, { body: { id: v.id } }));
            if (kind === 'header') return findFlag(await call('GET', base, { headers: { 'X-Account-Id': String(v.id) } }));
            return findFlag(await call('GET', `${base}/${ref(v)}`));
          },
        });
      }
    }
  })();

  // ------------------------------------------------------------ privilege escalation
  (function privEsc() {
    let n = 0;
    const mk = (o) => add(Object.assign({ id: 'PRIV-' + String(++n).padStart(3, '0'), sub: 'Privilege Escalation', fix: 'access', auth: true, cwe: 'CWE-269', owasp: 'A01:2021', sev: 'P1 Critical' }, o));
    const ok = (d, res, extra) => res.json({ success: true, data: Object.assign({ flag: d.flag }, extra || {}) });
    const sub = (d, req) => req.path.slice(('/api/v1/labs/' + d.id).length);
    const who = (req) => (req.user && req.user.id) || 'anon';

    // 1. mass assignment on the profile update, then the admin page honours the stored role
    ['role', 'isAdmin'].forEach((field) => {
      const roles = new Map();
      mk({ technique: `Mass assignment: PUT /profile accepts the privileged field "${field}"`, title: `Profile settings (${field})`, hint: 'PUT /profile {displayName} updates you. GET /admin is for administrators.', variant: { field },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/profile' && req.method === 'PUT') {
            const b = req.body || {};
            if (!this.fixedNow && field in b) roles.set(who(req), field === 'isAdmin' ? (b[field] ? 'admin' : 'user') : b[field]);
            return res.json({ success: true, data: { updated: true } });
          }
          if (s === '/admin') return !this.fixedNow && roles.get(who(req)) === 'admin' ? ok(this, res) : deny(res, 403, 'Admin only');
          return res.json({ success: true, data: { routes: ['/profile', '/admin'] } });
        },
        async solve(call) { await call('PUT', `/api/v1/labs/${this.id}/profile`, { body: { displayName: 'x', [field]: field === 'isAdmin' ? true : 'admin' } }); return findFlag(await call('GET', `/api/v1/labs/${this.id}/admin`)); } });
    });
    // 2. forced browsing: an admin route exists with no check at all
    ['/admin/users', '/internal/export'].forEach((path) => {
      mk({ technique: `Forced browsing: ${path} has no authorization check`, title: `Hidden route ${path}`, hint: 'The menu only shows normal pages. Guess the admin ones.', variant: { path },
        handle(req, res) { return sub(this, req) === path && !this.fixedNow ? ok(this, res) : deny(res, 403, 'Admin only'); },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}${path}`)); } });
    });
    // 3. role taken from a request header
    ['X-Role', 'X-User-Role'].forEach((h) => {
      mk({ technique: `The server believes the ${h} header`, title: `Admin API (${h})`, hint: 'GET /admin. A gateway in front is meant to set the role header.', variant: { h },
        handle(req, res) { return !this.fixedNow && String(req.headers[h.toLowerCase()]).toLowerCase() === 'admin' ? ok(this, res) : deny(res, 403, 'Admin only'); },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}/admin`, { headers: { [h]: 'admin' } })); } });
    });
    // 4. path normalisation bypass of a deny rule
    [['/ADMIN', 'case'], ['/admin/', 'trailing slash']].forEach(([p, why]) => {
      mk({ technique: `Deny rule on exactly "/admin" is bypassed with ${why} (${p})`, title: `Admin panel (${why})`, hint: 'GET /admin is blocked by a front rule. The real handler is more forgiving.', variant: { p },
        handle(req, res) {
          const s = sub(this, req);
          if (this.fixedNow) return deny(res, 403, 'Admin only');
          if (s === '/admin') return deny(res, 403, 'Blocked by rule');
          return s.toLowerCase().replace(/\/+$/, '') === '/admin' ? ok(this, res) : deny(res, 404, 'Not found');
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}${p}`)); } });
    });
    // 5. HTTP verb tampering: only some verbs are protected
    ['PUT', 'PATCH'].forEach((verb) => {
      mk({ technique: `Verb tampering: the admin action checks GET/POST only, ${verb} is unchecked`, title: `Admin action (${verb})`, hint: 'GET and POST to /admin/promote are refused. Try other verbs.', variant: { verb },
        handle(req, res) {
          if (sub(this, req) !== '/admin/promote') return deny(res, 404, 'Not found');
          if (this.fixedNow || req.method === 'GET' || req.method === 'POST') return deny(res, 403, 'Admin only');
          return req.method === verb ? ok(this, res) : deny(res, 405, 'Method not allowed');
        },
        async solve(call) { return findFlag(await call(verb, `/api/v1/labs/${this.id}/admin/promote`, { body: {} })); } });
    });
    // 6. privilege switch in the query string
    ['role=admin', 'isAdmin=true'].forEach((q) => {
      const [k, v] = q.split('=');
      mk({ technique: `A debug query parameter (?${q}) switches on admin mode`, title: `Reports (?${k})`, hint: 'GET /reports. A developer left something in for testing.', variant: { q },
        handle(req, res) { return !this.fixedNow && String(req.query[k]) === v ? ok(this, res) : deny(res, 403, 'Admin only'); },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}/reports?${q}`)); } });
    });
    // 7. change any user's password -> take over the admin
    [['1', 'admin'], ['admin', 'admin']].forEach(([uid, uname]) => {
      const pw = new Map();
      mk({ technique: `Anyone can reset another user's password through /users/${uid}/password`, title: `Account settings (/users/${uid})`, hint: 'PUT /users/<id>/password {password} changes a password. POST /login signs in.', variant: { uid },
        handle(req, res) {
          const s = sub(this, req);
          if (s === `/users/${uid}/password` && req.method === 'PUT') { if (this.fixedNow) return deny(res, 403, 'You can only change your own password'); pw.set(uname, String((req.body || {}).password || '')); return res.json({ success: true, data: { updated: true } }); }
          if (s === '/login') { const b = req.body || {}; return !this.fixedNow && b.user === uname && pw.has(uname) && b.pass === pw.get(uname) ? ok(this, res, { role: 'admin' }) : deny(res, 401, 'Wrong user or password'); }
          return deny(res, 404, 'Not found');
        },
        async solve(call) { await call('PUT', `/api/v1/labs/${this.id}/users/${uid}/password`, { body: { password: 'Owned-' + uid } }); return findFlag(await call('POST', `/api/v1/labs/${this.id}/login`, { body: { user: uname, pass: 'Owned-' + uid } })); } });
    });
    // 8. function-level: the UI hides it, the API does not check
    ['/export/all', '/reports/all'].forEach((path) => {
      mk({ technique: `Function-level access control: ${path} is hidden in the UI but has no role check`, title: `Export (${path})`, hint: 'The export page only offers your own data. Find the endpoint for everyone\'s.', variant: { path },
        handle(req, res) { return sub(this, req) === path && !this.fixedNow ? ok(this, res, { rows: 4812 }) : sub(this, req) === '/export/mine' ? res.json({ success: true, data: { rows: 12 } }) : deny(res, 403, 'Managers only'); },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}${path}`)); } });
    });
    // 9. the client picks the claim when the token is issued
    ['role', 'scope'].forEach((claim) => {
      const toks = new Map();
      mk({ technique: `Token issuance trusts a "${claim}" field sent by the client`, title: `Token service (${claim})`, hint: 'POST /token {user} issues you a token. GET /admin?token=... uses it.', variant: { claim },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/token') { const t = crypto.randomBytes(8).toString('hex'); toks.set(t, this.fixedNow ? 'user' : String((req.body || {})[claim] || 'user')); return res.json({ success: true, data: { token: t } }); }
          return s === '/admin' && toks.get(String(req.query.token)) === 'admin' && !this.fixedNow ? ok(this, res) : deny(res, 403, 'Admin only');
        },
        async solve(call) { const t = (await call('POST', `/api/v1/labs/${this.id}/token`, { body: { user: 'guest', [claim]: 'admin' } })).json.data.token; return findFlag(await call('GET', `/api/v1/labs/${this.id}/admin?token=${t}`)); } });
    });
    // 10. the sign-up form accepts the account type
    ['type', 'accessLevel'].forEach((field) => {
      mk({ technique: `Registration accepts a privileged "${field}" value`, title: `Partner sign-up (${field})`, hint: 'POST /register {user, password} creates a normal partner account.', variant: { field },
        handle(req, res) {
          const b = req.body || {};
          if (sub(this, req) !== '/register') return deny(res, 404, 'Not found');
          return !this.fixedNow && String(b[field]).toLowerCase() === 'admin' ? ok(this, res, { created: b.user, role: 'admin' }) : res.status(201).json({ success: true, data: { created: b.user, role: 'partner' } });
        },
        async solve(call) { return findFlag(await call('POST', `/api/v1/labs/${this.id}/register`, { body: { user: 'newbie', password: 'Whatever123', [field]: 'admin' } })); } });
    });
  })();
};
