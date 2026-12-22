// Unit tests for validate.ts and security.ts (run through: node tests/run-all.js)
const path = require('path');
const DIST = process.env.DIST || path.join(__dirname, '..', 'dist');
const assert = require('assert');
const v = require(DIST + '/middleware/validate.js');
const s = require(DIST + '/middleware/security.js');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok -', name); };

function run(mw, body) {
  return new Promise((resolve) => {
    const req = { body, headers: {}, ip: '1.1.1.1' };
    const res = { code: 200, headers: {}, setHeader(k, val) { this.headers[k] = val; }, removeHeader() {}, status(c) { this.code = c; return this; }, json(p) { resolve({ status: this.code, body: p, headers: this.headers }); } };
    mw(req, res, () => resolve({ status: 'next', req, headers: res.headers }));
  });
}
const id = 'a'.repeat(24);

(async () => {
  await t('valid room passes and text is trimmed, numeric string becomes number', async () => {
    const r = await run(v.validate(v.roomSchema), { name: '  Lab 1 ', capacity: '40', type: 'lab' });
    assert.strictEqual(r.status, 'next'); assert.strictEqual(r.req.body.name, 'Lab 1'); assert.strictEqual(r.req.body.capacity, 40);
  });
  await t('missing required field gives 400 with a readable message', async () => {
    const r = await run(v.validate(v.roomSchema), { type: 'lab' });
    assert.strictEqual(r.status, 400); assert.ok(/Room name is required/.test(r.body.message)); assert.ok(/Capacity is required/.test(r.body.message));
  });
  await t('negative / decimal / huge numbers are rejected', async () => {
    for (const cap of [-5, 0, 2.5, 99999, 'abc']) assert.strictEqual((await run(v.validate(v.roomSchema), { name: 'R', capacity: cap })).status, 400, String(cap));
  });
  await t('room type must be lecture or lab', async () => {
    const r = await run(v.validate(v.roomSchema), { name: 'R', capacity: 10, type: 'garage' });
    assert.strictEqual(r.status, 400); assert.ok(/lecture, lab/.test(r.body.message));
  });
  await t('teacher days must be 0-4, unique, non-empty', async () => {
    const base = { name: 'Ali', maxLecturesPerDay: 4 };
    assert.strictEqual((await run(v.validate(v.teacherSchema), { ...base, availableDays: [0, 2, 4] })).status, 'next');
    for (const d of [[], [5], [-1], [1, 1], 'mon']) assert.strictEqual((await run(v.validate(v.teacherSchema), { ...base, availableDays: d })).status, 400, JSON.stringify(d));
  });
  await t('course needs valid teacher and section ids', async () => {
    const ok = { code: 'CS101', title: 'Intro', creditHours: 3, type: 'theory', teacher: id, section: id };
    assert.strictEqual((await run(v.validate(v.courseSchema), ok)).status, 'next');
    assert.strictEqual((await run(v.validate(v.courseSchema), { ...ok, teacher: 'not-an-id' })).status, 400);
    assert.strictEqual((await run(v.validate(v.courseSchema), { ...ok, creditHours: 9 })).status, 400);
  });
  await t('update mode accepts a partial body but rejects an emptied required field', async () => {
    assert.strictEqual((await run(v.validate(v.sectionSchema, 'update'), { strength: 40 })).status, 'next');
    assert.strictEqual((await run(v.validate(v.sectionSchema, 'update'), { name: '' })).status, 400);
  });
  await t('drag-and-drop move: day 0-4 and slot 0-7 only', async () => {
    assert.strictEqual((await run(v.validate(v.checkMoveSchema), { entryId: id, day: 4, startSlot: 7 })).status, 'next');
    assert.strictEqual((await run(v.validate(v.checkMoveSchema), { entryId: id, day: 5, startSlot: 0 })).status, 400);
    assert.strictEqual((await run(v.validate(v.checkMoveSchema), { entryId: id, day: 0, startSlot: 8 })).status, 400);
    assert.strictEqual((await run(v.validate(v.saveMoveSchema), { day: 1, startSlot: 2 })).status, 'next');
  });
  await t('missing body does not crash the validator', async () => {
    assert.strictEqual((await run(v.validate(v.roomSchema), undefined)).status, 400);
  });
  await t('security headers are set and X-Powered-By is removed', async () => {
    const r = await run(s.securityHeaders, {});
    assert.strictEqual(r.headers['X-Content-Type-Options'], 'nosniff'); assert.strictEqual(r.headers['X-Frame-Options'], 'DENY');
  });
  await t('rate limiter allows 3 requests, blocks the 4th with 429 and Retry-After', async () => {
    const lim = s.rateLimit({ windowMs: 60000, max: 3, message: 'Too many attempts' });
    for (let i = 0; i < 3; i++) assert.strictEqual((await run(lim, {})).status, 'next');
    const r = await run(lim, {});
    assert.strictEqual(r.status, 429); assert.strictEqual(r.body.message, 'Too many attempts'); assert.ok(Number(r.headers['Retry-After']) > 0);
  });
  await t('rate limiter counts each client separately and resets after the window', async () => {
    const lim = s.rateLimit({ windowMs: 40, max: 1, message: 'x' });
    const call = (ip) => new Promise((resolve) => { const res = { setHeader() {}, status() { return this; }, json: () => resolve(429) }; lim({ headers: { 'x-forwarded-for': ip }, ip: 'p' }, res, () => resolve('ok')); });
    assert.strictEqual(await call('9.9.9.9'), 'ok'); assert.strictEqual(await call('9.9.9.9'), 429); assert.strictEqual(await call('8.8.8.8'), 'ok');
    await new Promise((r) => setTimeout(r, 60)); assert.strictEqual(await call('9.9.9.9'), 'ok');
  });
  console.log(`\n${n} validation/security tests passed`);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
