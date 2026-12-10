// Weak authentication (40) + credential exposure (20). Registered into lab-instances.js.
// INTENTIONALLY VULNERABLE: training use only.
const crypto = require('crypto');

module.exports = function register({ add, cookies, findFlag }) {
  const md5 = (t) => crypto.createHash('md5').update(t).digest('hex');
  const sha1 = (t) => crypto.createHash('sha1').update(t).digest('hex');
  const b64 = (t) => Buffer.from(t).toString('base64');
  const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwtSign = (payload, secret) => {
    const h = b64u({ alg: 'HS256', typ: 'JWT' }), p = b64u(payload);
    return h + '.' + p + '.' + crypto.createHmac('sha256', secret).update(h + '.' + p).digest('base64url');
  };
  function jwtRead(tok, secret, allowNone) {
    const [h, p, sig] = String(tok || '').split('.');
    if (!h || !p) return null;
    let head, body;
    try { head = JSON.parse(Buffer.from(h, 'base64url')); body = JSON.parse(Buffer.from(p, 'base64url')); } catch { return null; }
    if (allowNone && String(head.alg).toLowerCase() === 'none') return body; // the bug
    if (head.alg !== 'HS256') return null;
    return sig === crypto.createHmac('sha256', secret).update(h + '.' + p).digest('base64url') ? body : null;
  }
  const bearer = (req) => String(req.headers['x-auth-token'] || '').replace(/^Bearer /, '');

  // ------------------------------------------------------------ weak authentication
  (function weakAuth() {
    let n = 0;
    const id = () => 'AUTH-' + String(++n).padStart(3, '0');
    const mk = (o) => add(Object.assign({ sub: 'Weak Authentication', fix: 'secrets', auth: true, cwe: 'CWE-287', owasp: 'A07:2021', sev: 'P2 High' }, o));
    const ok = (d, res, extra) => res.json({ success: true, data: Object.assign({ internalRef: d.flag }, extra || {}) });
    const no = (res, code, msg) => res.status(code || 401).json({ success: false, error: { code: 'AUTH_FAILED', message: msg || 'Authentication failed' } });

    // A. default credentials
    [['admin', 'admin'], ['admin', 'password'], ['root', 'toor'], ['test', 'test'], ['guest', 'guest123']].forEach(([u, p]) => {
      mk({ id: id(), technique: `Default credentials (${u}:${p})`, title: 'Router admin console', hint: 'POST {user, pass}. The vendor never changed the default login.', variant: { u, p },
        handle(req, res) { const b = req.body || {}; if (this.fixedNow) return no(res, 401, 'Default accounts are disabled'); return b.user === u && b.pass === p ? ok(this, res) : no(res); },
        async solve(call) { return findFlag(await call('POST', `/api/v1/svc/${this.id}`, { body: { user: u, pass: p } })); } });
    });
    // B. 3-digit PIN, no lockout
    [[137, 'user'], [402, 'pin'], [815, 'code'], [26, 'otp'], [999, 'pass']].forEach(([pin, field]) => {
      const P = String(pin).padStart(3, '0');
      mk({ id: id(), technique: `Unlimited guesses against a 3-digit ${field} (no lockout)`, title: `Door controller (${field})`, hint: `POST {${field}} with a 3-digit code. There is no attempt limit.`, variant: { pin: P, field },
        handle(req, res) {
          const b = req.body || {};
          if (this.fixedNow) { this.tries = (this.tries || 0) + 1; if (this.tries > 5) return no(res, 429, 'Locked out'); }
          return String(b[field]) === P ? ok(this, res) : no(res);
        },
        async solve(call) {
          for (let i = 0; i < 1000; i++) { const f = findFlag(await call('POST', `/api/v1/svc/${this.id}`, { body: { [field]: String(i).padStart(3, '0') } })); if (f) return f; }
          return null;
        } });
    });
    // C. common password, no lockout
    ['sunshine', 'dragon', 'football', 'monkey', 'princess'].forEach((w) => {
      mk({ id: id(), technique: `Weak password ('${w}') with no lockout`, title: 'Staff mailbox', hint: 'POST {user: "office", pass}. The account is protected by a very common password.', variant: { w },
        handle(req, res) {
          const b = req.body || {};
          if (this.fixedNow) { this.tries = (this.tries || 0) + 1; if (this.tries > 5) return no(res, 429, 'Locked out'); }
          return b.user === 'office' && b.pass === w ? ok(this, res) : no(res);
        },
        async solve(call) {
          for (const g of ['123456', 'password', 'qwerty', 'letmein', 'iloveyou', 'admin', 'welcome', 'sunshine', 'dragon', 'football', 'monkey', 'princess']) {
            const f = findFlag(await call('POST', `/api/v1/svc/${this.id}`, { body: { user: 'office', pass: g } })); if (f) return f;
          }
          return null;
        } });
    });
    // D. predictable reset token
    [['md5(user)', (u) => md5(u)], ['base64(user)', (u) => b64(u)], ['reversed user', (u) => u.split('').reverse().join('')], ['sha1(user+2024)', (u) => sha1(u + '2024')], ['hex(user)', (u) => Buffer.from(u).toString('hex')]].forEach(([name, fn]) => {
      mk({ id: id(), technique: `Password-reset token is predictable: ${name}`, title: 'Password reset', hint: 'POST /forgot {user} "emails" a token; POST /reset {user, token} resets it. The token is derived from the username.', variant: { name },
        handle(req, res) {
          const b = req.body || {}; const user = String(b.user || '');
          if (/\/forgot$/.test(req.path)) return res.json({ success: true, data: { message: 'If the account exists, a token was sent.' } });
          if (this.fixedNow) return no(res, 400, 'Invalid token');
          return user && b.token === fn(user) ? ok(this, res, { reset: user }) : no(res, 400, 'Invalid token');
        },
        async solve(call) { await call('POST', `/api/v1/svc/${this.id}/forgot`, { body: { user: 'victim' } }); return findFlag(await call('POST', `/api/v1/svc/${this.id}/reset`, { body: { user: 'victim', token: fn('victim') } })); } });
    });
    // E. client-controlled "admin" marker
    [['cookie', 'admin=true'], ['header', 'X-Admin: 1'], ['query', 'debug=1'], ['cookie', 'role=administrator'], ['header', 'X-Forwarded-User: admin']].forEach(([where, spec]) => {
      const [k, v] = spec.split(/[=:] ?/);
      mk({ id: id(), technique: `Authentication decided by a client-controlled ${where} (${spec})`, title: 'Internal dashboard', hint: 'GET the dashboard. It checks who you are using something the browser sends.', variant: { where, spec },
        handle(req, res) {
          if (this.fixedNow) return no(res, 403, 'Forbidden');
          const got = where === 'cookie' ? cookies(req)[k] : where === 'header' ? req.headers[k.toLowerCase()] : req.query[k];
          return String(got) === v ? ok(this, res) : no(res, 403, 'Forbidden');
        },
        async solve(call) {
          if (where === 'cookie') return findFlag(await call('GET', `/api/v1/svc/${this.id}`, { headers: { Cookie: `${k}=${v}` } }));
          if (where === 'header') return findFlag(await call('GET', `/api/v1/svc/${this.id}`, { headers: { [k]: v } }));
          return findFlag(await call('GET', `/api/v1/svc/${this.id}?${k}=${v}`));
        } });
    });
    // F. JWT with a guessable HMAC secret
    ['secret', 'changeme', 'password', 'jwtsecret', 'letmein1'].forEach((sec) => {
      mk({ id: id(), technique: `JWT signed with a weak HMAC secret ('${sec}')`, title: 'Billing API (JWT)', hint: 'POST /login {user:"guest"} returns a token (role guest). GET /admin needs role admin. Send the token in X-Auth-Token.', variant: { sec },
        handle(req, res) {
          if (/\/login$/.test(req.path)) return res.json({ success: true, data: { token: jwtSign({ sub: 'guest', role: 'guest' }, sec) } });
          const c = this.fixedNow ? null : jwtRead(bearer(req), sec, false);
          return c && c.role === 'admin' ? ok(this, res) : no(res, 403, 'Admin only');
        },
        async solve(call) { await call('POST', `/api/v1/svc/${this.id}/login`, { body: { user: 'guest' } }); return findFlag(await call('GET', `/api/v1/svc/${this.id}/admin`, { headers: { 'X-Auth-Token': jwtSign({ sub: 'guest', role: 'admin' }, sec) } })); } });
    });
    // G. JWT alg=none accepted
    ['role', 'admin', 'group', 'level', 'scope'].forEach((claim) => {
      const want = { role: 'admin', admin: true, group: 'staff-admins', level: 9, scope: 'admin:all' }[claim];
      mk({ id: id(), technique: `JWT alg=none accepted; the privilege claim is "${claim}"`, title: `Partner API (JWT, ${claim})`, hint: 'POST /login returns a signed token. The /admin route trusts the token. Send it in X-Auth-Token.', variant: { claim },
        handle(req, res) {
          if (/\/login$/.test(req.path)) return res.json({ success: true, data: { token: jwtSign({ sub: 'guest', [claim]: claim === 'admin' ? false : claim === 'level' ? 1 : 'guest' }, crypto.randomBytes(16).toString('hex')) } });
          const c = jwtRead(bearer(req), 'x', !this.fixedNow);
          return c && c[claim] === want ? ok(this, res) : no(res, 403, 'Admin only');
        },
        async solve(call) { const t = b64u({ alg: 'none', typ: 'JWT' }) + '.' + b64u({ sub: 'guest', [claim]: want }) + '.'; return findFlag(await call('GET', `/api/v1/svc/${this.id}/admin`, { headers: { 'X-Auth-Token': t } })); } });
    });
    // H. forgeable (unsigned) session cookie
    const SESS = [
      ['base64 JSON', (u, r) => b64(JSON.stringify({ user: u, role: r })), (c) => JSON.parse(Buffer.from(c, 'base64'))],
      ['hex of user=..;role=..', (u, r) => Buffer.from(`user=${u};role=${r}`).toString('hex'), (c) => Object.fromEntries(Buffer.from(c, 'hex').toString().split(';').map((x) => x.split('=')))],
      ['base64 user:role', (u, r) => b64(`${u}:${r}`), (c) => { const [user, role] = Buffer.from(c, 'base64').toString().split(':'); return { user, role }; }],
      ['reversed base64', (u, r) => b64(`${u}|${r}`).split('').reverse().join(''), (c) => { const [user, role] = Buffer.from(c.split('').reverse().join(''), 'base64').toString().split('|'); return { user, role }; }],
      ['url-style user=..&role=..', (u, r) => encodeURIComponent(`user=${u}&role=${r}`), (c) => Object.fromEntries(decodeURIComponent(c).split('&').map((x) => x.split('=')))],
    ];
    SESS.forEach(([name, enc, dec]) => {
      mk({ id: id(), technique: `Session cookie is an unsigned encoding (${name})`, title: `Member area (${name})`, hint: 'GET / sets a "member" session cookie. GET /admin needs role admin.', variant: { name },
        handle(req, res) {
          if (!/\/admin$/.test(req.path)) { res.setHeader('Set-Cookie', `app_sess=${enc('guest', 'member')}; Path=/api/v1/svc/${this.id}`); return res.json({ success: true, data: { welcome: 'guest' } }); }
          if (this.fixedNow) return no(res, 403, 'Admin only');
          let s = null; try { s = dec(cookies(req).app_sess || ''); } catch { s = null; }
          return s && s.role === 'admin' ? ok(this, res) : no(res, 403, 'Admin only');
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/svc/${this.id}/admin`, { headers: { Cookie: 'app_sess=' + enc('guest', 'admin') } })); } });
    });
  })();

  // ------------------------------------------------------------ credential exposure
  (function credExposure() {
    let n = 0;
    const mk = (o) => add(Object.assign({ id: 'CRED-' + String(++n).padStart(3, '0'), sub: 'Credential Exposure', fix: 'secrets', auth: true, cwe: 'CWE-200', owasp: 'A02:2021', sev: 'P2 High' }, o));
    // [mechanism, where it leaks (path under the lab), content builder, content type]
    const M = [
      ['an HTML comment', '', (f) => `<html><body><h1>Welcome</h1><!-- TODO remove: service password ${f} --></body></html>`, 'text/html'],
      ['a JavaScript bundle', '/app.js', (f) => `(function(){var cfg={api:"/v1",apiKey:"${f}"};window.cfg=cfg;})();`, 'application/javascript'],
      ['a source map', '/app.js.map', (f) => JSON.stringify({ version: 3, sources: ['config.ts'], sourcesContent: [`export const SECRET = '${f}';`] }), 'application/json'],
      ['an exposed .git config', '/.git/config', (f) => `[remote "origin"]\n\turl = https://deploy:${f}@git.example.invalid/app.git\n`, 'text/plain'],
      ['a debug endpoint', '/debug', (f) => JSON.stringify({ env: { NODE_ENV: 'development', DB_PASSWORD: f } }), 'application/json'],
      ['a verbose error', '/crash', (f) => `Error: connect ECONNREFUSED db.internal:3306 (user=app password=${f})\n    at Pool.connect (/app/db.js:41)`, 'text/plain'],
      ['a backup file', '/config.bak', (f) => `db_user=app\ndb_pass=${f}\n`, 'text/plain'],
      ['API over-sharing', '/users/7', (f) => JSON.stringify({ id: 7, name: 'Sam', passwordHash: 'x', password: f }), 'application/json'],
      ['a robots.txt pointer', '/robots.txt', (f, id) => `User-agent: *\nDisallow: /api/v1/svc/${id}/secret-notes.txt`, 'text/plain'],
      ['a response header', '/status', () => '', 'application/json'],
    ];
    M.forEach(([mech, suffix, build, ctype]) => {
      [0, 1].forEach((v) => {
        const pre = v ? '/v1' : '';
        mk({ technique: `Credential exposed through ${mech}${v ? ' (forgotten old /v1 service)' : ''}`, title: `${mech} (${v ? 'old v1' : 'current'})`, hint: v ? 'The current API is fine, but an old version was never switched off.' : 'Look closely at what the service sends. Part of it should not be public.', variant: { mech, v },
          handle(req, res) {
            const sub = req.path.slice(('/api/v1/svc/' + this.id).length);
            const nf = () => res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } });
            if (this.fixedNow) return nf();
            if (mech === 'a robots.txt pointer' && sub === pre + '/secret-notes.txt') return res.type('text/plain').send('prod password: ' + this.flag);
            if (mech === 'a response header' && sub === pre + '/status') { res.setHeader('X-Debug-Token', this.flag); return res.json({ success: true, data: { status: 'ok' } }); }
            if (sub === pre + suffix) return res.type(ctype).send(build(this.flag, this.id + pre));
            if (sub === '' || sub === '/') return res.json({ success: true, data: { message: 'API root', try: ['/app.js', '/robots.txt', '/debug', '/status', '/users/7', '/v1/'] } });
            return nf();
          },
          async solve(call) {
            const base = '/api/v1/svc/' + this.id + pre;
            if (mech === 'a robots.txt pointer') { await call('GET', base + '/robots.txt'); return findFlag(await call('GET', base + '/secret-notes.txt')); }
            return findFlag(await call('GET', base + suffix));
          } });
      });
    });
  })();
};
