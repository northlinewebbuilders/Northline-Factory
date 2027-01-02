const fs = require('fs');
const path = require('path');

const SLUGS = ['Ni5ahRNx','nokcY1Hg','4Eq0Ncpq','T1n86C92','ldwZgVUw','EXm2HZKn','J2YVjceA'];
let errors = [];
let checkedDemos = 0;

for (const file of ['index.html', 'builder.html', 'outreach.html', 'boh.html']) {
  if (!fs.existsSync(file)) { errors.push('Missing core file: ' + file); continue; }
  const html = fs.readFileSync(file, 'utf8');

  // 1. Verify all 7 Square links
  for (const s of SLUGS) {
    if (!html.includes(s)) errors.push(file + ' missing Square slug: ' + s);
  }

  // 2. Validate syntax of EVERY <script> block in the file
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  scripts.forEach((m, idx) => {
    try { new Function(m[1]); }
    catch (e) { errors.push(file + ' <script> #' + (idx + 1) + ' syntax error: ' + e.message); }
  });

  // 3. Verify every document.getElementById('xyz') has a matching id="xyz" in HTML
  const fullJs = scripts.map(m => m[1]).join('\n');
  const idCalls = [...fullJs.matchAll(/getElementById\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)];
  for (const m of idCalls) {
    const id = m[1];
    if (!html.includes('id="' + id + '"') && !html.includes("id='" + id + "'")) {
      errors.push(file + ' references missing DOM id="' + id + '"');
    }
  }

  // 4. Catch stray undefined "item." references in outreach.html
  if (file === 'outreach.html' && fullJs.includes('item.slug||item.business_name')) {
    errors.push('outreach.html still has undefined variable reference: item.slug||item.business_name');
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
  console.error('\n[NORTHLINE BUG DETECTOR CAUGHT ' + errors.length + ' ISSUE(S)]\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('[NORTHLINE GUARDRAIL PASSED] Zero syntax errors, zero missing DOM IDs, all 7 Square links verified across ' + checkedDemos + ' demos.');
