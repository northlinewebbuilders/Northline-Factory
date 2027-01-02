const fs = require('fs');
const path = require('path');

const SLUGS = ['Ni5ahRNx','nokcY1Hg','4Eq0Ncpq','T1n86C92','ldwZgVUw','EXm2HZKn','J2YVjceA'];
const LOG_PATH = path.join(__dirname, 'guardrail_log.json');
const RULES_PATH = path.join(__dirname, 'NORTHLINE_RULES.md');

let log = { totalRuns: 0, blockedRuns: 0, totalCaught: 0, totalFixed: 0, cleanStreak: 0, activeErrors: [], history: [] };
if (fs.existsSync(LOG_PATH)) {
  try { log = { ...log, ...JSON.parse(fs.readFileSync(LOG_PATH, 'utf8')) }; } catch {}
}

let errors = [];
let checkedDemos = 0;

for (const file of ['index.html', 'builder.html', 'outreach.html', 'boh.html']) {
  if (!fs.existsSync(file)) { errors.push('Missing core file: ' + file); continue; }
  const html = fs.readFileSync(file, 'utf8');

  for (const s of SLUGS) {
    if (!html.includes(s)) errors.push(file + ' missing Square slug: ' + s);
  }

  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  scripts.forEach((m, idx) => {
    try { new Function(m[1]); }
    catch (e) { errors.push(file + ' <script> #' + (idx + 1) + ' syntax error: ' + e.message); }
  });

  const fullJs = scripts.map(m => m[1]).join('\n');
  const idCalls = [...fullJs.matchAll(/getElementById\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)];
  for (const m of idCalls) {
    const id = m[1];
    if (!html.includes('id="' + id + '"') && !html.includes("id='" + id + "'")) {
      errors.push(file + ' references missing DOM id="' + id + '"');
    }
  }

  if (/(?<!\$2),495\+|Copy ,495|Copy \/mo/.test(html)) errors.push(file + ' has stripped dollar sign in price label');
  if (file === 'outreach.html' && fullJs.includes('item.slug||item.business_name')) {
    errors.push('outreach.html has undefined variable reference: item.slug||item.business_name');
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

log.totalRuns++;
const newlyFixed = log.activeErrors.filter(prev => !errors.includes(prev));
log.totalFixed += newlyFixed.length;

if (errors.length) {
  log.blockedRuns++;
  log.cleanStreak = 0;
  const newOnes = errors.filter(e => !log.activeErrors.includes(e));
  log.totalCaught += newOnes.length;
  log.activeErrors = errors;
  log.history.push({ ts: new Date().toISOString(), status: 'BLOCKED', errors });
  if (log.history.length > 30) log.history = log.history.slice(-30);
  fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2), 'utf8');
const bohPath = path.join(__dirname, 'boh.html');
if (fs.existsSync(bohPath)) {
  let bohHtml = fs.readFileSync(bohPath, 'utf8');
  const tag = '<script id="nl-inline-guard">window.INLINE_GUARDRAIL = ' + JSON.stringify(log) + ';</script>';
  if (bohHtml.includes('id="nl-inline-guard"')) {
    bohHtml = bohHtml.replace(/<script id="nl-inline-guard">[\s\S]*?<\/script>/, tag);
  } else {
    bohHtml = bohHtml.replace('<script>', tag + '\n  <script>');
  }
  fs.writeFileSync(bohPath, bohHtml, 'utf8');
}

  let rules = fs.existsSync(RULES_PATH) ? fs.readFileSync(RULES_PATH, 'utf8') : '# Northline Auto-Learned Guardrail Rules\n\n';
  for (const err of newOnes) {
    if (!rules.includes(err)) rules += `- [CAUGHT ${new Date().toLocaleDateString()}] Avoid: \`${err}\`\n`;
  }
  fs.writeFileSync(RULES_PATH, rules, 'utf8');

  console.error('\n[NORTHLINE BUG DETECTOR BLOCKED PUSH — ' + errors.length + ' ACTIVE ISSUE(S)]');
  console.error(' - ' + errors.join('\n - '));
  console.error(`[SCOREBOARD] Runs: ${log.totalRuns} | Caught: ${log.totalCaught} | Fixed: ${log.totalFixed} | Clean Streak: ${log.cleanStreak}\n`);
  process.exit(1);
}

log.activeErrors = [];
log.cleanStreak++;
log.history.push({ ts: new Date().toISOString(), status: 'PASSED', fixedThisRun: newlyFixed.length });
if (log.history.length > 30) log.history = log.history.slice(-30);
fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2), 'utf8');
const bohPath = path.join(__dirname, 'boh.html');
if (fs.existsSync(bohPath)) {
  let bohHtml = fs.readFileSync(bohPath, 'utf8');
  const tag = '<script id="nl-inline-guard">window.INLINE_GUARDRAIL = ' + JSON.stringify(log) + ';</script>';
  if (bohHtml.includes('id="nl-inline-guard"')) {
    bohHtml = bohHtml.replace(/<script id="nl-inline-guard">[\s\S]*?<\/script>/, tag);
  } else {
    bohHtml = bohHtml.replace('<script>', tag + '\n  <script>');
  }
  fs.writeFileSync(bohPath, bohHtml, 'utf8');
}

console.log(`[NORTHLINE GUARDRAIL PASSED] Audited ${checkedDemos} demos.`);
console.log(`[SCOREBOARD] Total Audits: ${log.totalRuns} | Errors Caught: ${log.totalCaught} | Errors Fixed: ${log.totalFixed} | Clean Streak: ${log.cleanStreak} run(s)`);


