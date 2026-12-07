// Unit tests for the Google Drive PoC link rules (no network needed), plus an
// optional live check when Google is reachable.
// db.register only records collections; no database connection is made here.
const t = require('../server/triage');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name} ${cond ? '' : extra}`); };
const resp = (status, body = '', headers = {}) => ({ status, headers: { get: (k) => headers[k.toLowerCase()] || null }, text: async () => body });

(async () => {
  console.log('\nPoC link parsing');
  const ID = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
  ok('file/d/<id>/view accepted', t.asDriveFileUrl(`https://drive.google.com/file/d/${ID}/view?usp=sharing`, 'x').id === ID);
  ok('canonical url rebuilt from the id', t.asDriveFileUrl(`https://drive.google.com/file/d/${ID}/view?usp=sharing&evil=1`, 'x').url === `https://drive.google.com/file/d/${ID}/view`);
  ok('open?id= accepted', t.asDriveFileUrl(`https://drive.google.com/open?id=${ID}`, 'x').id === ID);
  ok('uc?id= accepted', t.asDriveFileUrl(`https://drive.google.com/uc?id=${ID}&export=download`, 'x').id === ID);
  ok('empty + optional -> null', t.asDriveFileUrl('', 'x', true) === null);
  const bad = (v) => { try { t.asDriveFileUrl(v, 'x', false); return false; } catch (e) { return e.status === 400; } };
  ok('empty + required throws', bad(''));
  ok('lookalike host rejected', bad(`https://drive.google.com.evil.io/file/d/${ID}/view`));
  ok('http rejected', bad(`http://drive.google.com/file/d/${ID}/view`));
  ok('subdomain trick rejected', bad(`https://evil.drive.google.com/file/d/${ID}/view`));
  ok('userinfo trick rejected', bad(`https://drive.google.com@evil.io/file/d/${ID}/view`));
  ok('path injection rejected', bad(`https://drive.google.com/file/d/${ID}/../../x`));
  ok('object rejected', bad({ a: 1 }));

  console.log('\nPublic-link verdicts (mocked Google)');
  ok('200 page = public', (await t.verifyDrivePublic(ID, async () => resp(200, '<html>video player</html>'))) === 'public');
  ok('404 = private', (await t.verifyDrivePublic(ID, async () => resp(404))) === 'private');
  ok('403 = private', (await t.verifyDrivePublic(ID, async () => resp(403))) === 'private');
  ok('redirect to sign-in = private', (await t.verifyDrivePublic(ID, async () => resp(302, '', { location: 'https://accounts.google.com/ServiceLogin?x' }))) === 'private');
  ok('"Page not found" title = private', (await t.verifyDrivePublic(ID, async () => resp(200, '<html><title>Page not found</title></html>'))) === 'private');
  ok('public page that merely links to sign-in stays public', (await t.verifyDrivePublic(ID, async () => resp(200, '<title>Demo - Google Drive</title><a href="https://accounts.google.com/ServiceLogin?x">Sign in</a>'))) === 'public');
  ok('"You need access" page = private', (await t.verifyDrivePublic(ID, async () => resp(200, '<h1>You need access</h1>'))) === 'private');
  ok('500 = unknown', (await t.verifyDrivePublic(ID, async () => resp(500))) === 'unknown');
  ok('network error = unknown', (await t.verifyDrivePublic(ID, async () => { throw new Error('offline'); })) === 'unknown');

  console.log('\nImage sniffing');
  ok('PNG', t.sniffImage(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')).type === 'image/png');
  ok('JPEG', t.sniffImage(Buffer.from('ffd8ffe000104a464946', 'hex')).type === 'image/jpeg');
  ok('GIF', t.sniffImage(Buffer.from('GIF89a000000000000', 'latin1')).type === 'image/gif');
  ok('WebP', t.sniffImage(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')])).type === 'image/webp');
  ok('SVG refused', t.sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')) === null);
  ok('HTML refused', t.sniffImage(Buffer.from('<html><script>alert(1)</script></html>')) === null);

  console.log('\nLive check against Google Drive (skipped when offline)');
  const bogus = await t.verifyDrivePublic('1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  if (bogus === 'unknown') console.log('  SKIP  Google Drive not reachable from here');
  else {
    ok('a file that does not exist is not public', bogus === 'private', bogus);
    ok('a public sample file is public', (await t.verifyDrivePublic(ID)) === 'public');
  }
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
