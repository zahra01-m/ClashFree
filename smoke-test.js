#!/usr/bin/env node
/**
 * ClashFree full check. Needs the Scheduler API (5001), Core API (5000) and MongoDB running.
 *   node smoke-test.js               generate a new timetable, then verify it
 *   node smoke-test.js --no-generate verify the timetable that already exists
 *
 * It does not trust the algorithm: it downloads the finished timetable and re-checks every hard rule
 * on its own. Optional env: API_URL, SCHEDULER_URL, ADMIN_EMAIL, ADMIN_PASSWORD
 */
const API = (process.env.API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const SCHED = (process.env.SCHEDULER_URL || 'http://localhost:5001').replace(/\/$/, '');
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@clashfree.com', password: process.env.ADMIN_PASSWORD || 'admin123' };
const STUDENT = { email: 'student7a@clashfree.com', password: 'student123' };
const SKIP_GENERATE = process.argv.includes('--no-generate');

const C = process.stdout.isTTY ? { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' } : { g: '', r: '', y: '', d: '', b: '', x: '' };
const results = [];
const section = (t) => console.log(`\n${C.b}${t}${C.x}`);
function record(status, name, detail = '') {
  results.push(status);
  const mark = status === 'pass' ? `${C.g}PASS${C.x}` : status === 'warn' ? `${C.y}WARN${C.x}` : `${C.r}FAIL${C.x}`;
  console.log(`  ${mark}  ${name}${detail ? `${C.d}  ${detail}${C.x}` : ''}`);
}
const check = (name, ok, detail = '') => record(ok ? 'pass' : 'fail', name, detail);
const warn = (name, ok, detail = '') => record(ok ? 'pass' : 'warn', name, detail);

async function call(method, path, { token, body, base = API, headers = {} } = {}) {
  const started = Date.now();
  try {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    let data = null;
    try { data = await res.json(); } catch { /* no json body */ }
    return { status: res.status, data, ms: Date.now() - started };
  } catch (e) {
    return { status: 0, data: null, ms: Date.now() - started, error: e.cause?.code || e.message };
  }
}
const idOf = (v) => (v && typeof v === 'object' ? String(v._id ?? v.name) : String(v ?? ''));
const nameOf = (v) => (v && typeof v === 'object' ? v.name : String(v ?? ''));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const hh = (s) => `${String(8 + s).padStart(2, '0')}:00`;

(async () => {
  console.log(`${C.b}ClashFree full check${C.x}\n  Core API:      ${API}\n  Scheduler API: ${SCHED}`);

  // ---------- A. services reachable ----------
  section('A. Services');
  const coreHealth = await call('GET', '/health');
  check('Core API is running', coreHealth.status === 200, coreHealth.error ? `cannot connect (${coreHealth.error}). Start it with: cd server; npm run dev` : '');
  const schedHealth = await call('GET', '/health', { base: SCHED });
  check('Scheduler API is running', schedHealth.status === 200, schedHealth.error ? `cannot connect (${schedHealth.error}). Start it with: cd scheduler-service; npm run dev` : '');
  if (coreHealth.status !== 200) return finish();
  const noKey = await call('POST', '/check', { base: SCHED, body: {} });
  check('Scheduler refuses a call without the service key (401)', noKey.status === 401, `got ${noKey.status}`);

  // ---------- B. authentication and roles ----------
  section('B. Security');
  const bad = await call('POST', '/auth/login', { body: { email: ADMIN.email, password: 'definitely-wrong' } });
  check('Wrong password is rejected (401)', bad.status === 401, `got ${bad.status}`);
  const anon = await call('GET', '/teachers');
  check('Admin data without a token is rejected (401)', anon.status === 401, `got ${anon.status}`);
  const login = await call('POST', '/auth/login', { body: ADMIN });
  const token = login.data && login.data.token;
  check('Admin can log in and receives a JWT', login.status === 200 && !!token, `got ${login.status}`);
  if (!token) return finish();

  const stu = await call('POST', '/auth/login', { body: STUDENT });
  if (stu.status === 200 && stu.data.token) {
    const st = stu.data.token;
    const t1 = await call('GET', '/teachers', { token: st });
    check('A student cannot read admin data (403)', t1.status === 403, `got ${t1.status}`);
    const t2 = await call('POST', '/timetable/generate', { token: st });
    check('A student cannot generate the timetable (403)', t2.status === 403, `got ${t2.status}`);
    const t3 = await call('GET', '/users', { token: st });
    check('A student cannot list users (403)', t3.status === 403, `got ${t3.status}`);
  } else {
    record('warn', 'Student role checks skipped', `${STUDENT.email} cannot log in (changed or deleted)`);
  }

  // ---------- C. two APIs talking ----------
  section('C. Core API <-> Scheduler API');
  const sys = await call('GET', '/system/status', { token });
  const sc = sys.data && sys.data.scheduler;
  check('Core API reaches the Scheduler API', !!(sc && sc.ok), sc ? `${sc.latencyMs} ms` : `got ${sys.status}`);
  check('Service key is accepted by the Scheduler', !!(sc && sc.keyOk), sc && !sc.keyOk ? sc.message : '');
  if (sys.data && sys.data.core && sys.data.core.db) check('MongoDB is connected', !!sys.data.core.db.ok, `database ${sys.data.core.db.name}`);

  // ---------- D. data ----------
  section('D. Data');
  const [tr, rr, sr, cr] = await Promise.all(['/teachers', '/rooms', '/sections', '/courses'].map((p) => call('GET', p, { token })));
  const teachers = tr.data || [], rooms = rr.data || [], sections = sr.data || [], courses = cr.data || [];
  check('Teachers exist', teachers.length > 0, `${teachers.length}`);
  check('Rooms exist', rooms.length > 0, `${rooms.length}`);
  check('Sections exist', sections.length > 0, `${sections.length}`);
  check('Courses exist', courses.length > 0, `${courses.length}`);
  const dash = await call('GET', '/dashboard/stats', { token });
  check('Dashboard statistics load', dash.status === 200, `got ${dash.status}`);
  if (!teachers.length || !sections.length || !courses.length) return finish();

  // ---------- E. generate ----------
  section('E. Generate');
  if (SKIP_GENERATE) record('warn', 'Generate skipped (--no-generate)', 'checking the existing timetable');
  else {
    const gen = await call('POST', '/timetable/generate', { token });
    check('Generate succeeds (201)', gen.status === 201, gen.status === 201 ? `${gen.data.count} sessions in ${gen.ms} ms` : `got ${gen.status}: ${gen.data && gen.data.message}`);
    if (gen.status !== 201) return finish();
  }

  // ---------- F. independent verification ----------
  section('F. Independent verification of the timetable');
  const all = new Map();
  for (const s of sections) {
    const r = await call('GET', `/timetable/section/${encodeURIComponent(s.name)}`, { token });
    for (const e of r.data || []) all.set(String(e._id), e);
  }
  const entries = [...all.values()];
  check('Timetable has classes', entries.length > 0, `${entries.length} classes`);
  if (!entries.length) return finish();

  const expected = courses.reduce((n, c) => n + (c.type === 'lab' ? 1 : Number(c.creditHours) || 0), 0);
  check('Every weekly session was placed', entries.length === expected, `placed ${entries.length}, expected ${expected}`);

  const busy = { teacher: new Map(), room: new Map(), section: new Map() };
  const clashes = [];
  for (const e of entries) {
    for (let s = e.startSlot; s < e.startSlot + e.duration; s++) {
      for (const [kind, who] of [['teacher', idOf(e.teacher)], ['room', idOf(e.room)], ['section', idOf(e.section)]]) {
        const key = `${who}|${e.day}|${s}`;
        if (busy[kind].has(key)) clashes.push(`${kind} ${nameOf(e[kind])} is double-booked on ${DAYS[e.day]} ${hh(s)} (${e.course.code} and ${busy[kind].get(key)})`);
        else busy[kind].set(key, e.course.code);
      }
    }
  }
  check('Rule 1: no teacher teaches two classes at once', !clashes.some((c) => c.startsWith('teacher')), clashes.find((c) => c.startsWith('teacher')) || '');
  check('Rule 2: no room hosts two classes at once', !clashes.some((c) => c.startsWith('room')), clashes.find((c) => c.startsWith('room')) || '');
  check('Rule 3: no section has two lectures at once', !clashes.some((c) => c.startsWith('section')), clashes.find((c) => c.startsWith('section')) || '');

  const roomById = new Map(rooms.map((r) => [String(r._id), r]));
  const sectionById = new Map(sections.map((s) => [String(s._id), s]));
  const teacherById = new Map(teachers.map((t) => [String(t._id), t]));
  const badLab = [], badCap = [], badDay = [], overDay = [], outOfWeek = [];
  const perTeacherDay = new Map();
  for (const e of entries) {
    const room = roomById.get(idOf(e.room)), sec = sectionById.get(idOf(e.section)), t = teacherById.get(idOf(e.teacher));
    if (e.duration > 1 && room && room.type !== 'lab') badLab.push(`${e.course.code} in ${room.name}`);
    if (room && sec && Number(room.capacity) < Number(sec.strength)) badCap.push(`${e.course.code}: ${room.name} seats ${room.capacity}, ${sec.name} has ${sec.strength}`);
    if (t && Array.isArray(t.availableDays) && !t.availableDays.includes(e.day)) badDay.push(`${t.name} on ${DAYS[e.day]}`);
    if (e.startSlot + e.duration > 8 || e.startSlot < 0 || e.day < 0 || e.day > 4) outOfWeek.push(e.course.code);
    const k = `${idOf(e.teacher)}|${e.day}`;
    perTeacherDay.set(k, (perTeacherDay.get(k) || 0) + 1);
  }
  check('Rule 4: labs are only in lab rooms', badLab.length === 0, badLab[0] || '');
  check('Rule 4: every room is big enough for its section', badCap.length === 0, badCap[0] || '');
  check('Rule 5: teachers only work on their available days', badDay.length === 0, badDay[0] || '');
  for (const [k, n] of perTeacherDay) {
    const t = teacherById.get(k.split('|')[0]);
    if (t && t.maxLecturesPerDay && n > Number(t.maxLecturesPerDay)) overDay.push(`${t.name}: ${n} sessions on one day, limit ${t.maxLecturesPerDay}`);
  }
  warn('Rule 5: daily lecture limit respected', overDay.length === 0, overDay[0] || '');
  check('Every class is inside Mon-Fri, 08:00-16:00', outOfWeek.length === 0, outOfWeek[0] || '');

  // ---------- G. clash check endpoint + server-side protection ----------
  section('G. Clash checker');
  const e0 = entries[0];
  const same = await call('POST', '/timetable/check', { token, body: { entryId: e0._id, day: e0.day, startSlot: e0.startSlot } });
  check('A class may stay where it is (valid: true)', same.status === 200 && same.data && same.data.valid === true, same.data && same.data.reason ? same.data.reason : `got ${same.status}`);

  const victim = entries.find((o) => String(o._id) !== String(e0._id) && idOf(o.teacher) === idOf(e0.teacher) && (o.day !== e0.day || o.startSlot !== e0.startSlot))
    || entries.find((o) => String(o._id) !== String(e0._id) && idOf(o.section) === idOf(e0.section) && (o.day !== e0.day || o.startSlot !== e0.startSlot));
  if (!victim) record('warn', 'Clash tests skipped', 'no two classes share a teacher or section');
  else {
    const move = { day: victim.day, startSlot: victim.startSlot };
    const bad2 = await call('POST', '/timetable/check', { token, body: { entryId: e0._id, ...move } });
    check('Moving onto a busy teacher/section is refused with a reason', bad2.status === 200 && bad2.data && bad2.data.valid === false && !!bad2.data.reason, bad2.data && bad2.data.reason ? bad2.data.reason : `got ${bad2.status}`);
    const put = await call('PUT', `/timetable/entry/${e0._id}`, { token, body: move });
    check('The server refuses to SAVE a clashing move (4xx, not 2xx/5xx)', put.status >= 400 && put.status < 500, `got ${put.status}`);
    const after = await call('GET', `/timetable/section/${encodeURIComponent(nameOf(e0.section))}`, { token });
    const still = (after.data || []).find((x) => String(x._id) === String(e0._id));
    check('The clashing move was NOT saved', !!still && still.day === e0.day && still.startSlot === e0.startSlot, still ? `${DAYS[still.day]} ${hh(still.startSlot)}` : 'entry missing');
  }
  finish();
})();

function finish() {
  const pass = results.filter((r) => r === 'pass').length, warns = results.filter((r) => r === 'warn').length, fails = results.filter((r) => r === 'fail').length;
  console.log(`\n${C.b}Result:${C.x} ${C.g}${pass} passed${C.x}, ${warns ? C.y : ''}${warns} warnings${C.x}, ${fails ? C.r : C.g}${fails} failed${C.x}`);
  console.log(fails ? 'Fix the FAIL lines above and run again.' : 'Everything checks out. The timetable is verified clash-free.');
  process.exit(fails ? 1 : 0);
}
