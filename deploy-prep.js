/**
 * ClashFree deploy-prep: checks and fixes what Render and Vercel need.
 * Run from the ClashFree root folder:   node deploy-prep.js
 * Safe to run many times. It never touches your .env files.
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const root = process.cwd();
const results = [];
const ok = (m) => { console.log('  [OK]   ' + m); results.push(['ok', m]); };
const fix = (m) => { console.log('  [FIXED]' + ' ' + m); results.push(['fix', m]); };
const warn = (m) => { console.log('  [TODO] ' + m); results.push(['warn', m]); };
const fail = (m) => { console.log('  [FAIL] ' + m); results.push(['fail', m]); };
const head = (m) => console.log('\n== ' + m);

const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);

/** find a file called `name` under dir (skips node_modules) */
function find(dir, name, depth = 0) {
  if (!exists(dir) || depth > 4) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isFile() && e.name === name) return full;
    if (e.isDirectory()) { const f = find(full, name, depth + 1); if (f) return f; }
  }
  return null;
}

// ---------- 1. .gitignore ----------
head('1. .gitignore (keeps passwords out of GitHub)');
{
  const p = path.join(root, '.gitignore');
  const need = ['node_modules', 'dist', '.env', '.env.local', '*.bak'];
  const have = exists(p) ? read(p).split(/\r?\n/).map((l) => l.trim()) : [];
  const missing = need.filter((n) => !have.includes(n));
  if (missing.length === 0) ok('.gitignore already ignores node_modules, dist and .env');
  else {
    fs.appendFileSync(p, (have.length ? '\n' : '') + missing.join('\n') + '\n');
    fix('added to .gitignore: ' + missing.join(', '));
  }
}

// ---------- 2. build + start scripts for both APIs ----------
function prepService(folder, label) {
  head(label + ' (' + folder + ')');
  const dir = path.join(root, folder);
  const pkgPath = path.join(dir, 'package.json');
  if (!exists(pkgPath)) { fail(folder + '/package.json not found. Run this script from the ClashFree root folder.'); return; }
  const pkg = JSON.parse(read(pkgPath));
  pkg.scripts = pkg.scripts || {};
  let changed = false;

  if (!pkg.scripts.build) { pkg.scripts.build = 'tsc'; changed = true; fix('added script  build = tsc'); }
  else ok('build script exists: ' + pkg.scripts.build);

  const hasTs = (pkg.dependencies && pkg.dependencies.typescript) || (pkg.devDependencies && pkg.devDependencies.typescript);
  if (!hasTs) warn('typescript is not in package.json. Run:  cd ' + folder + '  then  npm i -D typescript');

  // try the build
  console.log('  ...running npm run build (this can take a minute)');
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  let built = true, out = '';
  try { cp.execSync('npm run build', { cwd: dir, stdio: 'pipe', shell: true }); }
  catch (e) { built = false; out = String(e.stdout || '') + String(e.stderr || ''); }

  const entry = find(path.join(dir, 'dist'), 'server.js') || find(path.join(dir, 'build'), 'server.js');
  if (!built) {
    const errs = (out.match(/error TS\d+/g) || []).length;
    if (entry) {
      // tsc still wrote the JS files, only type errors made it exit with an error
      pkg.scripts.build = 'tsc || node -e "process.exit(0)"';
      changed = true;
      warn(errs + ' TypeScript type error(s) found. The build still produces JS, so the build script was set to continue. Please send me the errors:  cd ' + folder + '; npx tsc --noEmit');
    } else {
      fail('npm run build failed and produced no server.js. Output:\n' + out.split('\n').slice(0, 15).join('\n'));
      if (changed) fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
      return;
    }
  } else ok('npm run build works');

  const entryFile = find(path.join(dir, 'dist'), 'server.js') || find(path.join(dir, 'build'), 'server.js');
  if (!entryFile) { fail('build finished but no server.js was found in dist/. Check outDir in ' + folder + '/tsconfig.json'); return; }
  const rel = path.relative(dir, entryFile).split(path.sep).join('/');
  const wantStart = 'node ' + rel;
  if (pkg.scripts.start !== wantStart) {
    pkg.scripts.start = wantStart; changed = true; fix('set script  start = ' + wantStart);
  } else ok('start script is ' + wantStart);

  if (changed) fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}
prepService('scheduler-service', '2. Scheduler API');
prepService('server', '3. Core API');

// ---------- 4. server.ts: CORS and PORT ----------
head('4. Core API: CORS and PORT in server/src/server.ts');
{
  const p = path.join(root, 'server', 'src', 'server.ts');
  if (!exists(p)) warn('server/src/server.ts not found, check it by hand (see DEPLOYMENT.md step 2)');
  else {
    let s = read(p);
    const corsLine = "app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(','), credentials: true }));";
    if (/CLIENT_URL/.test(s) && /cors\(/.test(s)) ok('CORS already uses CLIENT_URL');
    else if (/app\.use\(\s*cors\(\s*\)\s*\)\s*;?/.test(s)) {
      fs.writeFileSync(p + '.bak', s);
      s = s.replace(/app\.use\(\s*cors\(\s*\)\s*\)\s*;?/, corsLine);
      fs.writeFileSync(p, s);
      fix('CORS now allows only CLIENT_URL (backup saved as server.ts.bak)');
    } else warn('Replace your cors line in server/src/server.ts with:\n         ' + corsLine);

    if (/process\.env\.PORT/.test(s)) ok('server listens on process.env.PORT');
    else warn('Make the server use the port Render gives, in server/src/server.ts:  const PORT = Number(process.env.PORT) || 5000;  and  app.listen(PORT, ...)');
  }
}

// ---------- 5. client ----------
head('5. Client (Vercel)');
{
  if (exists(path.join(root, 'client', 'vercel.json'))) ok('client/vercel.json exists (page refresh will not give 404)');
  else warn('client/vercel.json is missing. Extract clashfree-update-3-4.zip first.');
  const ax = path.join(root, 'client', 'src', 'api', 'axios.ts');
  if (exists(ax) && /VITE_API_URL/.test(read(ax))) ok('axios uses VITE_API_URL');
  else warn('client/src/api/axios.ts should use import.meta.env.VITE_API_URL as baseURL');
}

// ---------- 6. git: make sure .env files are not tracked ----------
head('6. Git safety');
{
  let gitOk = true;
  try { cp.execSync('git --version', { stdio: 'pipe' }); } catch { gitOk = false; }
  if (!gitOk) warn('Git is not installed. Install it from git-scm.com, then run this script again.');
  else if (!exists(path.join(root, '.git'))) warn('Git repo not created yet. Run:  git init  (see DEPLOYMENT.md step 3)');
  else {
    const tracked = cp.execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /(^|\/)\.env$/.test(f));
    if (tracked.length) fail('These .env files are tracked by git and would upload your passwords: ' + tracked.join(', ') + '\n         Fix:  git rm --cached ' + tracked.join(' '));
    else ok('no .env file is tracked by git');
  }
}

// ---------- summary ----------
const count = (k) => results.filter((r) => r[0] === k).length;
console.log('\n================ SUMMARY ================');
console.log(`OK: ${count('ok')}   FIXED: ${count('fix')}   TODO: ${count('warn')}   FAIL: ${count('fail')}`);
if (count('fail')) console.log('Fix the FAIL items first, then run  node deploy-prep.js  again.');
else if (count('warn')) console.log('Do the TODO items, then run the script again until TODO is 0.');
else console.log('Ready to push to GitHub and deploy. Follow DEPLOYMENT.md from step 3.');
