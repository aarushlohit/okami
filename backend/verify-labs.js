#!/usr/bin/env node
// Proves every lab instance: the exploit returns that instance's flag, with the matching fix applied it does
// not, and no two instances in a class are solved by the identical first request.
// Run INSIDE the crm-api container (loopback skips the rate limiter):
//   docker compose exec -e LAB_FIX_TOKEN=... -e VERIFY_USER=sam.rivera -e VERIFY_PASS=... crm-api node verify-labs.js [CLASS-PREFIX]
const labs = require('./lab-instances');
const BASE = process.env.VERIFY_BASE || 'http://127.0.0.1:3001';
const only = process.argv[2] || '';
let TOKEN = '';
const seen = new Map();
let firstReq = null;
let seq = [];

async function call(method, path, o = {}) {
  const headers = Object.assign({ 'X-Internal': 'true', Authorization: 'Bearer ' + TOKEN }, o.headers || {});
  if (o.body !== undefined) headers['Content-Type'] = 'application/json';
  const r = await fetch(BASE + path, { method, headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined, redirect: 'manual' });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  firstReq = JSON.stringify([method, path, o.headers || {}, o.body || null]);
  seq.push(firstReq);
  return { status: r.status, json, text, headers: Object.fromEntries(r.headers) };
}
async function fix(action, ids) {
  const r = await fetch(BASE + '/api/v1/admin/fixes/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lab-Token': process.env.LAB_FIX_TOKEN }, body: JSON.stringify({ fixIds: ids }) });
  if (!r.ok) throw new Error('fix api ' + action + ' -> ' + r.status);
}
(async () => {
  const lr = await fetch(BASE + '/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Internal': 'true' }, body: JSON.stringify({ username: process.env.VERIFY_USER, password: process.env.VERIFY_PASS }) });
  TOKEN = (await lr.json()).data.token;
  const list = labs.defs.filter((d) => d.id.startsWith(only) && !d.browser); // browser instances: verify-xss.py
  const fixes = [...new Set(list.map((d) => d.fix))];
  await fix('reset', []);
  let pass = 0; const bad = [];
  const dupes = [];
  for (const d of list) {
    firstReq = null; seq = [];
    let got = null; try { got = await d.solve(call); } catch (e) { got = 'ERR ' + e.message; }
    const key = d.sub + '|' + require('crypto').createHash('sha1').update(seq.join('\n').split(d.id).join('<id>')).digest('hex');
    if (seen.has(key)) dupes.push(d.catalogId + '==' + seen.get(key)); else seen.set(key, d.catalogId);
    if (got === d.flag) pass++; else bad.push(d.catalogId + ' vulnerable-run got ' + String(got).slice(0, 40));
  }
  // with the fix(es) applied, no instance may leak its flag
  await fix('apply', fixes);
  let blocked = 0;
  for (const d of list) {
    firstReq = null;
    let got = null; try { got = await d.solve(call); } catch (e) { got = null; }
    if (got === d.flag) bad.push(d.catalogId + ' STILL LEAKS with fix ' + d.fix); else blocked++;
  }
  // decoys look the same in the API spec but must never give anything up
  let decoyLeaks = 0;
  if (!only) {
    for (const c of labs.decoys) { let got = null; try { got = await c.solve(call); } catch (e) { got = null; } if (got) { decoyLeaks++; bad.push('DECOY ' + c.catalogId + ' leaked'); } }
    console.log(`decoys: ${labs.decoys.length}  leaked: ${decoyLeaks}`);
  }
  await fix('reset', []);
  console.log(`instances: ${list.length}  exploited: ${pass}  blocked-when-fixed: ${blocked}  duplicate-solutions: ${dupes.length}`);
  dupes.slice(0, 10).forEach((x) => console.log('  DUPLICATE', x));
  bad.slice(0, 40).forEach((x) => console.log('  FAIL', x));
  process.exit(bad.length || dupes.length ? 1 : 0);
})().catch((e) => { console.error('verifier crashed:', e.message); process.exit(2); });
