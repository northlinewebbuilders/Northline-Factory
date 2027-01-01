const fs = require('fs');
const path = require('path');

const SLUGS = ['Ni5ahRNx','nokcY1Hg','4Eq0Ncpq','T1n86C92','ldwZgVUw','EXm2HZKn','J2YVjceA'];
let errors = [];
let checkedDemos = 0;

for (const file of ['index.html', 'outreach.html', 'boh.html']) {
  if (!fs.existsSync(file)) { errors.push('Missing core file: ' + file); continue; }
  const txt = fs.readFileSync(file, 'utf8');
  for (const s of SLUGS) {
    if (!txt.includes(s)) errors.push(file + ' missing Square slug: ' + s);
  }
  const m = txt.match(/<script>([\s\S]*?)<\/script>/);
  if (m) {
    try { new Function(m[1]); }
    catch (e) { errors.push('JS syntax error in ' + file + ': ' + e.message); }
  }
}

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name === 'index.html' && full !== path.resolve('index.html')) {
      checkedDemos++;
      const html = fs.readFileSync(full, 'utf8');
      if (/function nlSendClaim[\s\S]{0,600}mailto:northlinewebbuilders/.test(html)) {
        errors.push('Legacy mailto inside nlSendClaim in ' + full);
      }
    }
  }
}
walk(process.cwd());

if (errors.length) {
  console.error('[GUARDRAIL FAILED]\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('[GUARDRAIL PASSED] Validated JS syntax, all 7 Square links across FOH/Outreach/BOH, and ' + checkedDemos + ' demos.');
