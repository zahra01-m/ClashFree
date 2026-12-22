// Unit tests for services/stats.ts and services/activityLog.ts (run through: node tests/run-all.js)
const path = require('path');
const DIST = process.env.DIST || path.join(__dirname, '..', 'dist');
const assert = require('assert');
const { EventEmitter } = require('events');
const { buildHeatmap } = require(DIST + '/services/stats.js');
const { activityLogger, getActivity } = require(DIST + '/services/activityLog.js');

// heatmap
const h = buildHeatmap([{ day: 0, startSlot: 0, duration: 1 }, { day: 0, startSlot: 0, duration: 3 }, { day: 4, startSlot: 7, duration: 1 }]);
assert.strictEqual(h.length, 5); assert.strictEqual(h[0].length, 8);
assert.deepStrictEqual(h[0].slice(0, 4), [2, 1, 1, 0]); assert.strictEqual(h[4][7], 1);
assert.deepStrictEqual(buildHeatmap([{ day: 1, startSlot: 6, duration: 3 }])[1].slice(6), [1, 1]); // lab running past the last slot is cut, not crash
console.log('  ok - heatmap counts overlapping classes and ignores slots past 15:00');

// activity log
const fire = (method, path, status) => new Promise((resolve) => {
  const res = new EventEmitter(); res.statusCode = status;
  activityLogger({ method, path }, res, () => { setTimeout(() => { res.emit('finish'); resolve(); }, 5); });
});
(async () => {
  await fire('GET', '/section/BSCS-7A', 200);
  assert.strictEqual(getActivity().length, 0);
  console.log('  ok - GET requests are not logged');
  await fire('POST', '/generate', 201); await fire('POST', '/check', 200); await fire('PUT', '/entry/abc', 409);
  const a = getActivity();
  assert.deepStrictEqual(a.map((x) => x.label), ['Save a moved class', 'Check a move', 'Generate timetable']);
  assert.strictEqual(a[0].status, 409); assert.strictEqual(a[0].path, '/timetable/entry/abc'); assert.ok(a[0].ms >= 0);
  console.log('  ok - POST/PUT calls are logged newest first with label, status and duration');
  for (let i = 0; i < 80; i++) await fire('POST', '/check', 200);
  assert.strictEqual(getActivity().length, 50);
  console.log('  ok - the log keeps only the latest 50 calls');
  console.log('\n3 server helper tests passed');
})();
