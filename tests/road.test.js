import test from 'node:test';
import assert from 'node:assert/strict';
import { track, race, SEG, TOP, NITRO, ZONES, LONG } from '../road.js';

/** Простой водитель: держится полосы, где впереди свободно. */
function drive(seed, seconds, skill = true) {
  const g = race(seed), log = [];
  for (let t = 0; t < seconds && !g.ended; t += 1 / 60) {
    let want = 0;
    if (skill) { const gap = (c) => (c.z - g.z + g.length) % g.length, lanes = [-0.68, 0, 0.68].map((x) => [x, Math.min(...g.cars.filter((c) => Math.abs(c.x - x) < 0.42).map(gap).filter((d) => d < 9000), 9000) - Math.abs(x - g.x) * 1200]); want = lanes.sort((a, b) => b[1] - a[1])[0][0] + g.at(g.z + 600).bend * 0.05; }
    g.input.left = g.x > want + 0.06; g.input.right = g.x < want - 0.06; g.input.boost = g.nitro > 0.9 || (g.boost && g.nitro > 0.05);
    g.step(1 / 60);
    log.push(...g.events); g.events.length = 0;
  }
  return { g, log };
}
test('трасса замкнута: нет ступенек по высоте', () => {
  for (const s of [1, 2, 'вечер']) { const t = track(s); assert.equal(t.length, LONG * ZONES.length); t.forEach((a, i) => assert.ok(Math.abs(a.y2 - a.y) < 200, `${s}/${i}: ${a.y2 - a.y}`)); }
});
test('одно зерно даёт одну трассу', () => assert.deepEqual(track(5).map((s) => s.bend), track(5).map((s) => s.bend)));
test('машина набирает полный ход и не быстрее ускорителя', () => { const { g } = drive(1, 12); assert.ok(g.far > TOP * 5); assert.ok(g.v <= NITRO); });
test('аккуратный водитель проходит несколько ворот, потом время кончается', () => {
  const list = [1, 2, 3, 4].map((s) => drive(s, 400));
  for (const { g, log } of list) assert.ok(log.filter((e) => e.type === 'gate').length >= 2, `ворот ${log.filter((e) => e.type === 'gate').length}, столкновений ${log.filter((e) => e.type === 'crash').length}, очков ${g.score}`);
  assert.ok(list.some(({ g }) => g.ended));
});
test('без руля далеко не уедешь', () => { const a = drive(2, 200, false).g, b = drive(2, 200).g; assert.ok(a.score < b.score); });
test('столкновение сбивает скорость', () => { const g = race(1); g.v = TOP; g.cars = [{ z: g.z + SEG * 3 + 300, x: 0, v: TOP * 0.4, look: 'car', want: 0, beat: 0 }]; g.step(1 / 60); assert.ok(g.v < TOP * 0.5); assert.ok(g.events.some((e) => e.type === 'crash')); });
test('обгон вплотную даёт серию', () => { const g = race(1); g.v = TOP; g.cars = [{ z: g.z + SEG * 3 + 60, x: 0.45, v: TOP * 0.4, look: 'car', want: 0.45, beat: 0 }]; g.step(1 / 60); g.step(1 / 60); assert.equal(g.combo, 1); assert.equal(g.passed, 1); });
