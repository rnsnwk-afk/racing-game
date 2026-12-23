// Трасса и правила гонки: без экрана, поэтому легко проверяются.
import { random } from './rng.js';

export const SEG = 200, WIDE = 2100, TOP = 11800, NITRO = 16200, LANES = [-0.68, 0, 0.68];
export const ZONES = ['Побережье', 'Ночной город', 'Каньон', 'Снежный перевал', 'Цветущая долина'];
export const LONG = 1500; // отрезков в одной части трассы
const TOTAL = LONG * ZONES.length;
const ease = (a, b, t) => a + (b - a) * (0.5 - Math.cos(t * Math.PI) / 2);

export function track(seed) {
  const r = random(seed), list = [];
  let y = 0;
  const add = (enter, hold, leave, bend, hill) => {
    const from = y, all = enter + hold + leave, to = y + hill * SEG;
    for (let i = 0; i < all && list.length < TOTAL; i++) {
      const k = i < enter ? ease(0, bend, i / enter) : i < enter + hold ? bend : ease(bend, 0, (i - enter - hold) / leave);
      y = ease(from, to, i / all);
      list.push({ i: list.length, bend: k, y, y2: 0, props: [], cars: [], zone: Math.floor(list.length / LONG) });
    }
    y = to;
  };
  add(30, 30, 30, 0, 0);
  while (list.length < TOTAL - 330) {
    const kind = r(), side = r.chance(0.5) ? 1 : -1, hard = 0.6 + (list.length / TOTAL) * 0.7, long = r.int(25, 55), hill = r.chance(0.55) ? r.range(-34, 34) : 0;
    if (kind < 0.25) add(25, long, 25, 0, hill);
    else if (kind < 0.75) add(long, long, long, side * r.range(1.6, 4.6) * hard, hill);
    else { const b = r.range(2, 4) * hard; add(30, 20, 30, side * b, hill / 2); add(30, 20, 30, -side * b, -hill / 2); }
    if (Math.abs(y) > 9000) add(40, Math.ceil(Math.abs(y) / 90), 40, 0, -y / SEG);
  }
  add(70, Math.ceil(Math.abs(y) / 90), 70, 0, -y / SEG);
  while (list.length < TOTAL) list.push({ i: list.length, bend: 0, y: 0, y2: 0, props: [], cars: [], zone: ZONES.length - 1 });
  list.forEach((s, i) => { s.y2 = list[(i + 1) % TOTAL].y; });
  // обочина
  list.forEach((s, i) => {
    if (i % LONG === 6) s.gate = true;
    if (i % LONG < 12) return;
    const k = i % 3;
    if (k === 0) s.props.push({ kind: r.int(0, 3), x: -(1.45 + r() ** 2 * 3.4), s: r.range(0.8, 1.3) });
    if (k === 1) s.props.push({ kind: r.int(0, 3), x: 1.45 + r() ** 2 * 3.4, s: r.range(0.8, 1.3) });
    if (Math.abs(s.bend) > 3.2 && i % 8 === 0) s.props.push({ kind: 'arrow', x: s.bend > 0 ? -1.22 : 1.22, s: 1, flip: s.bend < 0 });
  });
  for (let i = 60; i < TOTAL - 20; i += r.int(26, 46)) { const lane = r.pick([-0.5, 0, 0.5]); for (let k = 0; k < 6; k++) list[Math.min(TOTAL - 1, i + k * 2)].props.push({ kind: 'coin', x: lane, s: 1 }); if (r.chance(0.16)) list[i].props.push({ kind: 'bolt', x: -lane || 0.5, s: 1 }); }
  return list;
}

export function race(seed = 1) {
  const road = track(seed), r = random(`${seed}машины`), length = road.length * SEG;
  const g = { road, length, z: 0, lap: 0, x: 0, v: 0, steer: 0, slide: 0, time: 42, score: 0, coins: 0, passed: 0, combo: 0, comboT: 0, nitro: 0.4, boost: false, hop: 0, zone: 0, far: 0, over: false, spin: 0, cars: [], events: [], drift: 0, clock: 0, input: { left: false, right: false, brake: false, boost: false } };
  const say = (type, d) => g.events.push({ type, ...d });
  for (let i = 0; i < 180; i++) {
    const truck = r.chance(0.18), c = { z: (i + 2) * (length / 184), x: r.pick(LANES), v: TOP * (truck ? r.range(0.28, 0.36) : r.range(0.36, 0.58)), look: truck ? 'truck' : 'car', color: r.int(0, 5), want: 0, beat: r() * 9 };
    c.want = c.x; g.cars.push(c);
  }
  const at = (z) => road[Math.floor(((z % length) + length) % length / SEG)];
  g.at = at;
  g.step = (dt) => {
    const { input: k } = g;
    g.clock += dt;
    const s = at(g.z), rate = g.v / TOP, off = Math.abs(g.x) > 1.06;
    // скорость
    g.boost = k.boost && g.nitro > 0 && !g.over && g.v > TOP * 0.3 && !g.spin;
    if (g.boost) g.nitro = Math.max(0, g.nitro - dt * 0.34);
    const cap = g.over ? 0 : g.boost ? NITRO : off ? TOP * 0.42 : TOP;
    if (k.brake) g.v -= TOP * 1.1 * dt;
    else if (g.v < cap) g.v += (g.boost ? 9000 : 4300 * (1.15 - 0.6 * Math.min(1, rate))) * dt;
    else g.v -= (off ? 9500 : g.over ? 4200 : 5200) * dt;
    g.v = Math.max(0, Math.min(NITRO, g.v));
    if (g.v > cap && g.v - cap < 90) g.v = cap;
    // руль
    const want = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    g.steer += (want - g.steer) * Math.min(1, dt * (want ? 7 : 10));
    const hard = Math.abs(s.bend) > 1.8 && want && Math.sign(want) === Math.sign(s.bend) && rate > 0.72 && !off;
    g.drift = hard ? g.drift + dt : 0;
    g.slide += ((hard && g.drift > 0.22 ? want : 0) - g.slide) * Math.min(1, dt * 6);
    if (g.drift > 0.22) { g.nitro = Math.min(1, g.nitro + dt * 0.17); g.score += dt * 160; }
    if (!g.spin) g.x += g.steer * dt * 2.15 * Math.min(1, rate * 1.6);
    g.x -= s.bend * rate * rate * dt * 0.235; // выносит наружу поворота
    g.x = Math.max(-2.2, Math.min(2.2, g.x));
    if (g.spin) { g.spin = Math.max(0, g.spin - dt); }
    const was = g.z;
    g.z += g.v * dt;
    g.far += g.v * dt;
    g.score += (g.v * dt) / 900;
    // прыжок на гребне
    const slope = (s.y2 - s.y) / SEG, next = at(g.z + SEG * 2), ahead = (next.y2 - next.y) / SEG;
    if (g.hop <= 0 && slope - ahead > 0.115 && rate > 0.95) { g.hop = 0.5; say('hop'); }
    if (g.hop > 0) { g.hop -= dt; if (g.hop <= 0) say('land'); }
    // предметы
    for (let q = Math.floor(was / SEG); q <= Math.floor(g.z / SEG); q++) {
      const seg = road[(q + 3) % road.length];
      for (const p of seg.props) {
        if (p.kind === 'coin' || p.kind === 'bolt') { if (p.lap !== g.lap && Math.abs(p.x - g.x) < 0.3) { p.lap = g.lap; if (p.kind === 'coin') { g.coins++; g.score += 20; say('coin'); } else { g.nitro = 1; say('bolt'); } } } else if (p.kind !== 'arrow' && Math.abs(p.x - g.x) < 0.24 * p.s && q !== g.lastHit && g.v > TOP * 0.2) { g.lastHit = q; crash(0.18); }
      }
      if (seg.gate && q !== g.lastGate && g.far > SEG * 20) { g.lastGate = q; const bonus = Math.max(13, 27 - Math.floor(g.far / (LONG * SEG)) * 1.3); g.time += bonus; g.score += 500; say('gate', { bonus: Math.round(bonus), zone: seg.zone }); }
    }
    if (g.z >= length) { g.z -= length; g.lap++; }
    g.zone = at(g.z).zone;
    // остальные машины
    const mine = was + SEG * 3; // где машина была в начале шага
    for (const c of g.cars) {
      c.beat += dt;
      if (c.beat > 5) { c.beat = r() * 2; if (r.chance(0.4)) c.want = r.pick(LANES); }
      c.x += Math.sign(c.want - c.x) * Math.min(Math.abs(c.want - c.x), dt * 0.35);
      let gap = c.z - mine; if (gap > length / 2) gap -= length; if (gap < -length / 2) gap += length;
      c.z = (c.z + c.v * dt) % length;
      const now = gap + (c.v - g.v) * dt, wide = c.look === 'truck' ? 0.4 : 0.34;
      if (gap > 0 && gap < 420 && Math.abs(c.x - g.x) < wide && g.v > c.v && !(g.hop > 0.1)) {
        crash(c.v / TOP * 0.8); c.z = (c.z + 500) % length;
      } else if (gap > 0 && now <= 0) {
        g.passed++;
        const near = Math.abs(c.x - g.x) < wide + 0.19;
        g.combo = near ? Math.min(9, g.combo + 1) : g.combo; if (near) g.comboT = 3.2;
        g.score += near ? 100 * g.combo : 30;
        if (near) g.nitro = Math.min(1, g.nitro + 0.09);
        say('pass', { near, combo: g.combo, side: Math.sign(c.x - g.x) });
      }
    }
    g.comboT -= dt; if (g.comboT < 0) g.combo = 0;
    if (g.v > 0 || g.clock > 1) { if (!g.over) g.time = Math.max(0, g.time - dt); }
    if (!g.time && !g.over) { g.over = true; say('timeout'); }
    if (g.over && g.v < 60 && !g.ended) { g.ended = true; say('end'); }
  };
  function crash(keep) { g.v = TOP * keep; g.combo = 0; g.spin = 0.55; g.steer *= -0.5; say('crash'); }
  return g;
}
