// HTTP misconfiguration (30) + transport/session weaknesses (20). Registered into lab-instances.js.
// The "HTTPS/TLS" catalog entries cannot be attacked over plain HTTP behind nginx, so they are reframed as the
// session and transport weaknesses that CAN be demonstrated here (see the catalog note on those entries).
// INTENTIONALLY VULNERABLE: training use only.
const crypto = require('crypto');

module.exports = function register({ add, cookies, findFlag }) {
  const deny = (res, code, msg) => res.status(code || 403).json({ success: false, error: { code: code === 404 ? 'NOT_FOUND' : 'FORBIDDEN', message: msg || 'Forbidden' } });
  const sub = (d, req) => req.path.slice(('/api/v1/labs/' + d.id).length);
  const ok = (d, res, extra) => res.json({ success: true, data: Object.assign({ flag: d.flag }, extra || {}) });

  // ------------------------------------------------------------ HTTP misconfiguration
  (function headers() {
    let n = 0;
    const mk = (o) => add(Object.assign({ id: 'HDR-' + String(++n).padStart(3, '0'), sub: 'Missing Security Headers', fix: 'config', auth: true, cwe: 'CWE-16', owasp: 'A05:2021', sev: 'P3 Medium' }, o));
    const TRUSTED = 'https://app.bluemoon.example';

    // 1. CORS trust
    [['reflects any Origin', 'https://evil.example', () => true], ['trusts the null origin', 'null', (o) => o === 'null'], ['trusts any origin ending in example.com', 'https://evil-example.com', (o) => /example\.com$/.test(o)]].forEach(([why, origin, rule]) => {
      mk({ technique: `CORS with credentials ${why}`, title: 'Account API (CORS)', sev: 'P2 High', cwe: 'CWE-942', hint: 'Open the account data from another site\'s JavaScript. What does the API tell the browser?', variant: { why },
        handle(req, res) {
          const o = String(req.headers.origin || '');
          if (this.fixedNow) { if (o === TRUSTED) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Access-Control-Allow-Credentials', 'true'); } return res.json({ success: true, data: { account: 'redacted' } }); }
          if (o && rule(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Access-Control-Allow-Credentials', 'true'); return ok(this, res, { account: 'sam.rivera' }); }
          return res.json({ success: true, data: { account: 'redacted' } });
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}`, { headers: { Origin: origin } })); } });
    });
    // 2. host header poisoning of the reset link
    ['X-Forwarded-Host', 'X-Host', 'Forwarded'].forEach((h) => {
      mk({ technique: `Password-reset link built from the ${h} header`, title: `Reset email (${h})`, cwe: 'CWE-640', sev: 'P2 High', hint: 'POST /forgot {user} returns the link that would be emailed. Who decides its host?', variant: { h },
        handle(req, res) {
          const raw = String(req.headers[h.toLowerCase()] || '');
          const host = h === 'Forwarded' ? (raw.match(/host=([^;,\s]+)/i) || [])[1] : raw;
          if (this.fixedNow || !host) return res.json({ success: true, data: { resetLink: `${TRUSTED}/reset?t=abc123` } });
          return ok(this, res, { resetLink: `https://${host}/reset?t=abc123` });
        },
        async solve(call) { return findFlag(await call('POST', `/api/v1/labs/${this.id}/forgot`, { body: { user: 'victim' }, headers: { [h]: h === 'Forwarded' ? 'host=attacker.example' : 'attacker.example' } })); } });
    });
    // 3. URL override headers reach a path the front rule blocks
    ['X-Original-URL', 'X-Rewrite-URL', 'X-Forwarded-Path'].forEach((h) => {
      mk({ technique: `Front-end rule bypassed with the ${h} header`, title: `Admin area (${h})`, cwe: 'CWE-436', sev: 'P2 High', hint: 'GET /admin is refused by a front rule. The back end re-routes using a header.', variant: { h },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/admin') return deny(res, 403, 'Blocked by rule');
          const o = String(req.headers[h.toLowerCase()] || '');
          return !this.fixedNow && o === '/admin' ? ok(this, res) : res.json({ success: true, data: { page: 'public' } });
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}/public`, { headers: { [h]: '/admin' } })); } });
    });
    // 4. method override smuggles a blocked verb
    [['header', 'X-HTTP-Method-Override'], ['query', '_method'], ['header', 'X-Method-Override']].forEach(([where, name]) => {
      mk({ technique: `DELETE is blocked by a rule, but POST + ${where} ${name}=DELETE reaches it`, title: `Admin delete (${name})`, cwe: 'CWE-650', sev: 'P3 Medium', hint: 'DELETE /admin/records returns 403. Some frameworks honour override fields.', variant: { where, name },
        handle(req, res) {
          if (sub(this, req) !== '/admin/records') return deny(res, 404, 'Not found');
          if (req.method === 'DELETE') return deny(res, 403, 'DELETE is not allowed here');
          const o = where === 'header' ? req.headers[name.toLowerCase()] : req.query[name];
          return !this.fixedNow && req.method === 'POST' && String(o).toUpperCase() === 'DELETE' ? ok(this, res, { deleted: 12 }) : deny(res, 405, 'Method not allowed');
        },
        async solve(call) { return where === 'header' ? findFlag(await call('POST', `/api/v1/labs/${this.id}/admin/records`, { headers: { [name]: 'DELETE' }, body: {} })) : findFlag(await call('POST', `/api/v1/labs/${this.id}/admin/records?${name}=DELETE`, { body: {} })); } });
    });
    // 5. session cookie without protective flags (the value is the secret, readable by script / on the wire)
    [['HttpOnly', 'script can read it (XSS)', '/login'], ['Secure', 'it travels over plain HTTP', '/signin'], ['SameSite', 'it is sent on cross-site requests', '/session']].forEach(([missing, risk, ep]) => {
      mk({ technique: `Session cookie set without ${missing}: ${risk}`, title: `Login cookie (no ${missing})`, cwe: missing === 'SameSite' ? 'CWE-1275' : missing === 'Secure' ? 'CWE-614' : 'CWE-1004', hint: 'Look at the Set-Cookie header of the login response.', variant: { missing },
        handle(req, res) {
          if (sub(this, req) !== ep) return deny(res, 404, 'Not found');
          const attrs = ['HttpOnly', 'Secure', 'SameSite=Lax'].filter((a) => this.fixedNow || !a.startsWith(missing));
          const val = this.fixedNow ? crypto.randomBytes(12).toString('hex') : this.flag;
          res.setHeader('Set-Cookie', `lab_session=${val}; Path=/api/v1/labs/${this.id}; ${attrs.join('; ')}`);
          return res.json({ success: true, data: { loggedIn: true } });
        },
        async solve(call) { return findFlag({ headers: (await call('POST', `/api/v1/labs/${this.id}${ep}`, { body: {} })).headers }); } });
    });
    // 6. version / internals banners
    [['X-Powered-By', (f) => `Express/4.17.1 (build ${f})`, '/health'], ['X-Backend-Server', (f) => `app-prod-07.internal:3001 ${f}`, '/version'], ['Server', (f) => `nginx/1.18.0 (Ubuntu) ${f}`, '/ping']].forEach(([h, v, ep]) => {
      mk({ technique: `${h} header discloses software and internal details`, title: `Banner (${h})`, cwe: 'CWE-200', sev: 'P4 Low', hint: 'Read the response headers carefully.', variant: { h },
        handle(req, res) { if (sub(this, req) !== ep) return deny(res, 404, 'Not found'); if (!this.fixedNow) res.setHeader(h, v(this.flag)); return res.json({ success: true, data: { ok: true } }); },
        async solve(call) { return findFlag({ headers: (await call('GET', `/api/v1/labs/${this.id}${ep}`)).headers }); } });
    });
    // 7. clickjacking: no effective frame protection (a framed request carries Sec-Fetch-Dest: iframe)
    [['no X-Frame-Options and no frame-ancestors', {}, '/confirm'], ['obsolete X-Frame-Options: ALLOW-FROM', { 'X-Frame-Options': 'ALLOW-FROM https://partner.example' }, '/transfer'], ['Content-Security-Policy: frame-ancestors *', { 'Content-Security-Policy': 'frame-ancestors *' }, '/delete-account']].forEach(([why, hdrs, ep]) => {
      mk({ technique: `Clickjacking: ${why}`, title: `Confirm transfer (${why.split(':')[0]})`, cwe: 'CWE-1021', sev: 'P3 Medium', hint: 'This sensitive confirmation page should never be framed by another site. A framed request sends Sec-Fetch-Dest: iframe.', variant: { why },
        handle(req, res) {
          if (sub(this, req) !== ep) return deny(res, 404, 'Not found');
          if (this.fixedNow) { res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Content-Security-Policy', "frame-ancestors 'none'"); return deny(res, 403, 'Framing is not allowed'); }
          Object.entries(hdrs).forEach(([k, v]) => res.setHeader(k, v));
          return String(req.headers['sec-fetch-dest']) === 'iframe' ? ok(this, res, { page: 'confirm transfer' }) : res.json({ success: true, data: { page: 'confirm transfer' } });
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}${ep}`, { headers: { 'Sec-Fetch-Dest': 'iframe' } })); } });
    });
    // 8. open redirect that also leaks the session token to the target
    [['no validation', 'https://evil.example/x', () => true], ['startsWith the trusted host', TRUSTED + '.evil.example/x', (u) => u.startsWith(TRUSTED)], ['protocol-relative URL slips past a "starts with /" check', '//evil.example/x', (u) => u.startsWith('/')]].forEach(([why, next, rule]) => {
      mk({ technique: `Open redirect (${why}) that appends the session token`, title: `Login redirect (${why.split(' ')[0]})`, cwe: 'CWE-601', sev: 'P3 Medium', hint: 'GET /go?next=... sends you on after login.', variant: { why },
        handle(req, res) {
          const nx = String(req.query.next || '/');
          const safe = /^\/(?!\/)[^\\]*$/.test(nx);
          if (this.fixedNow ? !safe : !rule(nx)) return deny(res, 400, 'Bad redirect target');
          return res.redirect(302, nx + (nx.includes('?') ? '&' : '?') + 'session=' + this.flag);
        },
        async solve(call) { const r = await call('GET', `/api/v1/labs/${this.id}/go?next=${encodeURIComponent(next)}`); return findFlag({ text: decodeURIComponent(String(r.headers.location || '')) }); } });
    });
    // 9. debug mode switched on by the client
    [['header', 'X-Debug: 1'], ['cookie', 'debug=true'], ['query', 'debug=true']].forEach(([where, spec]) => {
      const [k, v] = spec.split(/[=:] ?/);
      mk({ technique: `Debug mode enabled by a client ${where} (${spec})`, title: `Status page (${where})`, cwe: 'CWE-489', sev: 'P3 Medium', hint: 'GET the status page. It has a developer mode.', variant: { where, spec },
        handle(req, res) {
          const got = where === 'header' ? req.headers[k.toLowerCase()] : where === 'cookie' ? cookies(req)[k] : req.query[k];
          return !this.fixedNow && String(got) === v ? ok(this, res, { stack: 'Error at /app/db.js:41', env: 'development' }) : res.json({ success: true, data: { status: 'ok' } });
        },
        async solve(call) { return where === 'header' ? findFlag(await call('GET', `/api/v1/labs/${this.id}`, { headers: { [k]: v } })) : where === 'cookie' ? findFlag(await call('GET', `/api/v1/labs/${this.id}`, { headers: { Cookie: `${k}=${v}` } })) : findFlag(await call('GET', `/api/v1/labs/${this.id}?${k}=${v}`)); } });
    });
    // 10. other HTTP verbs skip the check that guards GET
    ['HEAD', 'PROPFIND', 'LOCK'].forEach((verb) => {
      mk({ technique: `The access check guards GET only; ${verb} slips through and returns the secret header`, title: `Document store (${verb})`, cwe: 'CWE-650', sev: 'P3 Medium', hint: 'GET /secret is refused. Look at which other verbs the server answers.', variant: { verb },
        handle(req, res) {
          if (sub(this, req) !== '/secret') return deny(res, 404, 'Not found');
          if (this.fixedNow || req.method === 'GET') return deny(res, 403, 'Forbidden');
          if (req.method === verb) { res.setHeader('X-Secret', this.flag); return res.status(200).end(); }
          return deny(res, 405, 'Method not allowed');
        },
        async solve(call) { return findFlag({ headers: (await call(verb, `/api/v1/labs/${this.id}/secret`)).headers }); } });
    });
  })();

  // ------------------------------------------------------------ transport / session (reframed from "HTTPS/TLS")
  (function transport() {
    let n = 0;
    const mk = (o) => add(Object.assign({ id: 'TLS-' + String(++n).padStart(3, '0'), sub: 'HTTPS/TLS Issues', fix: 'config', auth: true, cwe: 'CWE-319', owasp: 'A02:2021', sev: 'P3 Medium', reframed: true }, o));
    const hex = (k) => crypto.randomBytes(k).toString('hex');

    // 1. session fixation: the pre-login session id survives login
    [['cookie', 'sid'], ['cookie', 'JSESSIONID'], ['query', 'sid'], ['header', 'X-Session-Id']].forEach(([where, name]) => {
      const sess = new Map();
      mk({ technique: `Session fixation: login keeps the session id the client supplied (${where} ${name})`, title: `Portal login (${name})`, cwe: 'CWE-384', hint: 'Set the session id yourself before the victim logs in. Does the server change it afterwards?', variant: { where, name },
        handle(req, res) {
          const given = where === 'cookie' ? cookies(req)[name] : where === 'query' ? req.query[name] : req.headers[name.toLowerCase()];
          const s = sub(this, req);
          if (s === '/login') {
            const sid = (!this.fixedNow && given) || hex(8);
            sess.set(sid, 'guest');
            return res.json({ success: true, data: { loggedInAs: 'guest', sid } });
          }
          return given && sess.has(String(given)) ? ok(this, res, { user: sess.get(String(given)) }) : deny(res, 401, 'Not logged in');
        },
        async solve(call) {
          const sid = 'attacker-' + hex(4);
          const w = where === 'cookie' ? { headers: { Cookie: `${name}=${sid}` } } : where === 'header' ? { headers: { [name]: sid } } : {};
          const q = where === 'query' ? `?${name}=${sid}` : '';
          await call('POST', `/api/v1/labs/${this.id}/login${q}`, Object.assign({ body: { user: 'guest', pass: 'guest' } }, w));
          return findFlag(await call('GET', `/api/v1/labs/${this.id}/account${q}`, w));
        } });
    });
    // 2. the token is still valid after logout
    [['cookie', 'lab_token'], ['bearer header', 'X-Lab-Auth'], ['URL token', 'token'], ['API key header', 'X-Api-Key']].forEach(([kind, name]) => {
      const live = new Set();
      const read = (req) => (kind === 'cookie' ? cookies(req)[name] : kind === 'bearer header' ? String(req.headers['x-lab-auth'] || '').replace(/^Bearer /, '') : kind === 'URL token' ? req.query[name] : req.headers[name.toLowerCase()]);
      mk({ technique: `Logout does not invalidate the ${kind}`, title: `Session end (${kind})`, cwe: 'CWE-613', hint: 'Log in, log out, then replay the old token.', variant: { kind },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/login') { const t = hex(10); live.add(t); return res.json({ success: true, data: { token: t } }); }
          if (s === '/logout') { if (this.fixedNow) live.delete(String(read(req))); return res.json({ success: true, data: { loggedOut: true } }); }
          return live.has(String(read(req))) ? ok(this, res) : deny(res, 401, 'Not logged in');
        },
        async solve(call) {
          const t = (await call('POST', `/api/v1/labs/${this.id}/login`, { body: { user: 'guest' } })).json.data.token;
          const w = kind === 'cookie' ? { headers: { Cookie: `${name}=${t}` } } : kind === 'bearer header' ? { headers: { 'X-Lab-Auth': 'Bearer ' + t } } : kind === 'API key header' ? { headers: { [name]: t } } : {};
          const q = kind === 'URL token' ? `?${name}=${t}` : '';
          await call('POST', `/api/v1/labs/${this.id}/logout${q}`, w);
          return findFlag(await call('GET', `/api/v1/labs/${this.id}/account${q}`, w));
        } });
    });
    // 3. guessable session ids
    [['sequential number', (i) => String(1000 + i), (own) => String(Number(own) - 1)], ['base64 counter', (i) => Buffer.from('sess-' + (500 + i)).toString('base64'), (own) => Buffer.from('sess-' + (Number(Buffer.from(own, 'base64').toString().slice(5)) - 1)).toString('base64')], ['2 hex characters', (i) => (i * 37 % 256).toString(16).padStart(2, '0'), null], ['dated counter', (i) => '20260101-' + String(200 + i).padStart(3, '0'), (own) => own.replace(/\d+$/, (m) => String(Number(m) - 1).padStart(3, '0'))]].forEach(([name, gen, neighbour]) => {
      const sess = new Map(); let counter = 0;
      // a victim (an admin) already holds session number 0
      const victimSid = gen(0); sess.set(victimSid, 'admin');
      mk({ technique: `Guessable session ids (${name})`, title: `Session ids (${name})`, cwe: 'CWE-330', hint: 'POST /login gives you a session id. Do the ids of other people look related to yours?', variant: { name },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/login') { const sid = this.fixedNow ? hex(16) : gen(++counter); sess.set(sid, 'guest'); return res.json({ success: true, data: { sid } }); }
          const sid = String(req.headers['x-session-id'] || '');
          return !this.fixedNow && sess.get(sid) === 'admin' ? ok(this, res, { user: 'admin' }) : deny(res, 401, 'Not logged in');
        },
        async solve(call) {
          const own = (await call('POST', `/api/v1/labs/${this.id}/login`, { body: { user: 'guest' } })).json.data.sid;
          const tries = neighbour ? [neighbour(own), gen(0)] : Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
          for (const t of tries) { const f = findFlag(await call('GET', `/api/v1/labs/${this.id}/account`, { headers: { 'X-Session-Id': t } })); if (f) return f; }
          return null;
        } });
    });
    // 4. credentials in the URL end up in logs that are readable
    ['/access-log', '/logs/app.log', '/server-status', '/stats/requests'].forEach((path) => {
      mk({ technique: `Credentials sent in the URL are written to a readable log (${path})`, title: `Login by GET (${path})`, cwe: 'CWE-598', hint: 'This old login takes ?user=&pass= in the URL. Where else does a URL end up?', variant: { path },
        handle(req, res) {
          const s = sub(this, req);
          if (s === '/login') return res.json({ success: true, data: { loggedIn: req.query.user === 'ops' } });
          if (s === path) return this.fixedNow ? res.type('text/plain').send('GET /login?user=ops&pass=[removed]\n') : res.type('text/plain').send(`GET /login?user=ops&pass=${this.flag} 200\nGET /health 200\n`);
          return deny(res, 404, 'Not found');
        },
        async solve(call) { return findFlag(await call('GET', `/api/v1/labs/${this.id}${path}`)); } });
    });
    // 5. cleartext session cookie, no HSTS
    [['no Secure flag and no HSTS', { secure: false, hsts: null }, '/login'], ['Secure flag but no HSTS', { secure: true, hsts: null }, '/signin'], ['HSTS with a 1-day max-age', { secure: false, hsts: 'max-age=86400' }, '/session'], ['HSTS without includeSubDomains', { secure: false, hsts: 'max-age=31536000' }, '/auth']].forEach(([why, cfg, ep]) => {
      mk({ technique: `Session cookie sent over plain HTTP: ${why}`, title: `Cleartext cookie (${why.split(' ')[0]} ${why.split(' ')[1] || ''})`, cwe: 'CWE-614', hint: 'Capture the login response as a network attacker would.', variant: { why },
        handle(req, res) {
          if (sub(this, req) !== ep) return deny(res, 404, 'Not found');
          const strong = this.fixedNow;
          res.setHeader('Set-Cookie', `lab_session=${strong ? hex(12) : this.flag}; Path=/api/v1/labs/${this.id}; HttpOnly; SameSite=Lax${strong || cfg.secure ? '; Secure' : ''}`);
          if (strong) res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
          else if (cfg.hsts) res.setHeader('Strict-Transport-Security', cfg.hsts);
          return res.json({ success: true, data: { loggedIn: true } });
        },
        async solve(call) { return findFlag({ headers: (await call('POST', `/api/v1/labs/${this.id}${ep}`, { body: {} })).headers }); } });
    });
  })();
};
