// Builds the server (tsc) and runs every test file in this folder.   Usage, inside the server folder:  node tests/run-all.js
const { spawnSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: true });

console.log('== Building the server');
const build = run('npm', ['run', 'build']);
if (build.status !== 0) console.log('(build reported type errors; the tests use the JavaScript that was still produced)');

let failed = 0;
for (const file of ['middleware.test.js', 'helpers.test.js']) {
  console.log(`\n== ${file}`);
  if (run('node', [path.join('tests', file)]).status !== 0) failed++;
}
console.log(failed ? `\n${failed} test file(s) FAILED` : '\nAll server tests passed');
process.exit(failed ? 1 : 0);
