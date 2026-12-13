#!/usr/bin/env node
/**
 * PR guard: lane ownership, contract lock, CI self-protection, repo hygiene. Zero deps.
 *   CI:     node .github/scripts/guard.mjs <baseSha> <headSha>   (env PR_LABELS, HEAD_REF)
 *   Local:  node .github/scripts/guard.mjs                        (diffs origin/main...HEAD, no labels)
 *   Check:  node .github/scripts/guard.mjs --self-test
 */
import { execFileSync } from 'node:child_process';
import { statSync, readFileSync, existsSync, appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const LANES = {
  opus: ['src/crime/', 'src/casino/', 'src/ads/', 'tools/verify.mjs'],
  astra: ['tools/', 'data/', 'src/core/', 'src/world/', 'src/player/'],
  carbon: ['index.html', 'styles/', 'src/ui/', 'src/net/'],
};
const match = (f, p) => (p.endsWith('/') ? f.startsWith(p) : f === p);
// Opus checked first so tools/verify.mjs lands in opus, not astra's tools/.
export const laneOf = (f) => Object.keys(LANES).find((l) => LANES[l].some((p) => match(f, p))) ?? 'shared';
export const isGate = (f) => f === 'tools/verify.mjs' || f.startsWith('.github/');

const SECRETS = [
  /ghp_[A-Za-z0-9]{20,}/, /gho_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /sk-ant-[A-Za-z0-9_-]{10,}/,
  /sk-[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/, /vercel_[A-Za-z0-9]{20,}/,
];
export const findSecret = (line) => SECRETS.find((re) => re.test(line));
export const isEnvFile = (f) => /(^|\/)\.env(\..*)?$/.test(f) && !f.endsWith('.env.example');
export const unpinned = (importmapJson) =>
  Object.values(JSON.parse(importmapJson).imports || {}).filter((u) => /^https?:/.test(u) && !/@\d/.test(u));

const MB = 1024 * 1024;
const LIMITS = { file: 10 * MB, data: 150 * MB, scan: 2 * MB };

if (process.argv[2] === '--self-test') {
  assert.equal(laneOf('tools/verify.mjs'), 'opus');
  assert.equal(laneOf('tools/fetch_davis_osm.mjs'), 'astra');
  assert.equal(laneOf('src/world/chunks.js'), 'astra');
  assert.equal(laneOf('index.html'), 'carbon');
  assert.equal(laneOf('src/ui/hud.js'), 'carbon');
  assert.equal(laneOf('AGENTS.md'), 'shared');
  assert.ok(isGate('.github/workflows/verify.yml') && isGate('tools/verify.mjs') && !isGate('tools/x.mjs'));
  assert.ok(findSecret('token=ghp_' + 'a'.repeat(36)));
  assert.ok(findSecret('KEY=AKIA' + 'A'.repeat(16)));
  // oxlint-disable-next-line no-useless-concat -- split so the secret scan doesn't flag its own fixture
  assert.ok(findSecret('-----BEGIN RSA ' + 'PRIVATE KEY-----'));
  assert.ok(!findSecret('const ghp = 1; // sk-short'));
  assert.ok(isEnvFile('.env') && isEnvFile('.env.local') && isEnvFile('a/.env.production') && !isEnvFile('.env.example') && !isEnvFile('env.js'));
  assert.deepEqual(unpinned('{"imports":{"three":"https://unpkg.com/three@0.170.0/build/three.module.js","x":"https://cdn.jsdelivr.net/npm/trystero/+esm","y":"https://unpkg.com/a@latest/","z":"./local.js"}}'),
    ['https://cdn.jsdelivr.net/npm/trystero/+esm', 'https://unpkg.com/a@latest/']);
  console.log('guard self-test ok');
  process.exit(0);
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * MB }).trim();
const [base, head] = process.argv.slice(2);
const local = !base;
const labels = new Set((process.env.PR_LABELS || '').split(',').map((s) => s.trim()).filter(Boolean));
const headRef = process.env.HEAD_REF || '';

const fails = [], warns = [];
const fail = (rule, msg) => { fails.push([rule, msg]); console.log(`::error title=${rule}::${msg}`); };
const warn = (rule, msg) => { warns.push([rule, msg]); console.log(`::warning title=${rule}::${msg}`); };

// ---- diff rules ----
let changed = [];
if (base !== 'skip') {
  changed = git('diff', '--name-only', local ? 'origin/main...HEAD' : `${base}...${head}`).split('\n').filter(Boolean);
}
console.log(`changed files: ${changed.length}`);
const lanes = [...new Set(changed.map(laneOf).filter((l) => l !== 'shared'))];

if (!local) {
  const contract = changed.filter((f) => f.startsWith('contracts/'));
  if (contract.length && !labels.has('contract-change')) fail('contract-lock', `contracts/ is read-only (${contract.join(', ')}). Ask the founder; add label "contract-change" to override.`);
  const gate = changed.filter(isGate);
  if (gate.length && !labels.has('ci-change') && !/^(opus|dependabot)\//.test(headRef)) fail('gate-lock', `CI/gate files are Opus-owned (${gate.join(', ')}). Add label "ci-change" to override.`);
}
if (lanes.length > 1) warn('multi-lane', `PR touches ${lanes.length} lanes (${lanes.join(', ')}). OK for integration PRs; otherwise split it.`);

// ---- tree hygiene (whole tracked tree) ----
const tracked = git('ls-files').split('\n').filter(Boolean).filter((f) => !f.includes('node_modules/') && existsSync(f));
let dataBytes = 0;
for (const f of tracked) {
  const size = statSync(f).size;
  if (f.startsWith('data/')) dataBytes += size;
  if (size > LIMITS.file) fail('file-size', `${f} is ${(size / MB).toFixed(1)} MB (limit 10 MB)`);
  if (isEnvFile(f)) fail('env-file', `${f} is tracked. Remove it and rotate anything inside.`);
  if (size > LIMITS.scan) continue;
  const buf = readFileSync(f);
  if (buf.includes(0)) continue; // binary
  buf.toString('utf8').split('\n').forEach((line, i) => {
    const re = findSecret(line);
    if (re) fail('secret', `${f}:${i + 1} matches ${re.source.slice(0, 12)}… → ${line.replace(re, '[REDACTED]').trim().slice(0, 120)}`);
  });
}
console.log(`data/ total: ${(dataBytes / MB).toFixed(1)} MB`);
if (dataBytes > LIMITS.data) fail('data-size', `data/ is ${(dataBytes / MB).toFixed(1)} MB (limit 150 MB)`);

if (existsSync('index.html')) {
  const m = readFileSync('index.html', 'utf8').match(/<script\s+type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
  if (m) {
    try {
      for (const u of unpinned(m[1])) fail('cdn-pin', `importmap URL not version-pinned: ${u} (use pkg@x.y.z)`);
    } catch (e) { fail('importmap', `index.html importmap is not valid JSON: ${/** @type {Error} */ (e).message}`); }
  }
}

// ---- summary ----
const rows = [...fails.map((r) => ['❌', ...r]), ...warns.map((r) => ['⚠️', ...r])];
console.log(`\nguard: ${fails.length} failed, ${warns.length} warnings, lanes: ${lanes.join(', ') || 'none'}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const esc = (s) => String(s).replace(/\|/g, '\\|');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Guard\n\nLanes touched: ${lanes.join(', ') || 'none'} · files changed: ${changed.length}\n\n${
    rows.length ? `| | Rule | Detail |\n|---|---|---|\n${rows.map((r) => `| ${r.map(esc).join(' | ')} |`).join('\n')}\n` : 'All rules pass ✅\n'}`);
}
process.exit(fails.length ? 1 : 0);
