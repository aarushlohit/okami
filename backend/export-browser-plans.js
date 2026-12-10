// Prints the browser-verified instances (XSS) with their attack plan and expected flag, for verify-xss.py.
//   LAB_FLAG_KEY=... node export-browser-plans.js > plans.json
const labs = require('./lab-instances');
console.log(JSON.stringify(labs.defs.filter((d) => d.browser).map((d) => ({ id: d.id, cid: d.catalogId, sub: d.sub, fix: d.fix, flag: d.flag, plan: d.browserPlan() }))));
