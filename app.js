import { $, icon, plural } from './kit.js';
import { race, SEG, WIDE, TOP, NITRO, ZONES } from './road.js';
import { LOOK, PAINTS, backs, scenery, traffic, car } from './art.js';
import { surface, loop, sparks, sprite, screen, clear, covered, saves, keys, hold, away, buzz, clamp, mix } from './play.js';
import { hud } from './hud.js';
import { tone, noise, chord, drone } from './sound.js';

const canvas = $('canvas'), s = surface(canvas, 1.75), fx = sparks(220), save = saves('race', { best: 0, coins: 0, own: [0], paint: 0 });
const FAR = 190, NEAR = SEG * 3, HIGH = 1400;
let g = race(Date.now() % 9999), mode = 'menu', view, mountains, art, others, mine, shift = 0, shake = 0, sky = { from: 0, to: 0, t: 1 }, words = [], beat = 0, start = 0, wheel = 0;

function layout() {
  const f = Math.min(s.h * 0.23, s.w * 0.31);
  view = { f, y: s.h * (s.w < s.h ? 0.4 : 0.36), carY: 0 };
  view.carY = view.y + (HIGH * f) / NEAR;
  mountains = backs(Math.max(900, s.w * 1.6), s.h * 0.2);
}
function repaint() { mine = [-2, -1, 0, 1, 2].map((l) => [false, true].map((lit) => sprite(210, 130, (c) => car(c, 210, 128, PAINTS[save.data.paint], l / 2, { mine: true, lit }), 2))); }
document.fonts.ready.then(() => { art = scenery(); others = traffic(); repaint(); });

function heaven(c, z) {
  const q = LOOK[z].sky, h = view.y + 60, a = c.createLinearGradient(0, 0, 0, h);
  a.addColorStop(0, q[0]); a.addColorStop(0.6, q[1]); a.addColorStop(1, q[2]);
  c.fillStyle = a; c.fillRect(0, 0, s.w, h + 200);
  const x = s.w * 0.5 - shift * 0.05 % (s.w * 2), y = view.y - s.h * 0.085, r = Math.min(s.w, s.h) * (z < 2 ? 0.2 : 0.11);
  c.fillStyle = LOOK[z].sun; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  if (z < 2) { c.fillStyle = q[1]; for (let i = 0; i < 6; i++) c.fillRect(x - r - 2, y + r * (0.02 + i * 0.17), r * 2 + 4, 1.5 + i * r * 0.018); }
  if (z === 1) { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = 0.3 + ((i * 7) % 10) / 14; c.fillRect((i * 97.3 - shift * 0.03 + 9999) % s.w, (i * 53.7) % (view.y * 0.7), 1.8, 1.8); } c.globalAlpha = 1; }
  const [m1, m2] = mountains[z];
  for (const [m, k, d] of [[m1, 0.12, 0], [m2, 0.25, 4]]) { const o = ((shift * k) % m.w + m.w) % m.w; for (let u = -o; u < s.w; u += m.w) c.drawImage(m, u, view.y - m.h + d + 2, m.w + 1, m.h); }
}

const quad = (c, color, x1, y1, w1, x2, y2, w2) => { c.fillStyle = color; c.beginPath(); c.moveTo(x1 - w1, y1); c.lineTo(x2 - w2, y2); c.lineTo(x2 + w2, y2); c.lineTo(x1 + w1, y1); c.fill(); };
const P = Array.from({ length: FAR + 1 }, () => ({ x: 0, y: 0, k: 0, seg: null, clip: 0 }));
function world(c, now) {
  const n = g.road.length, first = Math.floor(g.z / SEG), part = (g.z % SEG) / SEG, base = g.road[first % n], camY = mix(base.y, base.y2, part) + HIGH, camX = g.x * WIDE * 0.9;
  const f = view.f * (1 - 0.14 * clamp((g.v - TOP) / (NITRO - TOP), 0, 1));
  let dx = -base.bend * part, x = 0, floor = s.h + 40;
  for (let i = 0; i <= FAR; i++) {
    const seg = g.road[(first + i) % n], z = Math.max(60, i * SEG - part * SEG + 40), p = P[i];
    p.seg = seg; p.k = f / z; p.x = s.w / 2 + (x - camX) * p.k; p.y = Math.round((view.y + (camY - seg.y) * p.k) * s.k) / s.k; p.clip = floor;
    x += dx; dx += seg.bend * 1.35;
    if (i && p.y < floor) floor = p.y;
  }
  view.f2 = f;
  // дорога от ближних к дальним, закрытое холмом пропускаем
  let top = s.h + 40;
  for (let i = 0; i < FAR; i++) {
    const a = P[i], b = P[i + 1], q = LOOK[a.seg.zone], j = (Math.floor(a.seg.i / 3)) & 1, w1 = WIDE * a.k, w2 = WIDE * b.k;
    if (b.y >= top) continue;
    const ay = Math.min(a.y, top);
    c.fillStyle = q.sand[j]; c.fillRect(0, b.y, s.w, ay - b.y);
    quad(c, q.rim[j], a.x, a.y, w1 * 1.1, b.x, b.y, w2 * 1.1);
    quad(c, q.road[j], a.x, a.y, w1, b.x, b.y, w2);
    if (j) for (const l of [-0.34, 0.34]) quad(c, q.line, a.x + l * w1, a.y, w1 * 0.017, b.x + l * w2, b.y, w2 * 0.017);
    if (a.seg.gate) for (let u = -8; u < 8; u++) quad(c, u & 1 ? '#fff' : '#1b1330', a.x + ((u + 0.5) / 8) * w1, a.y, w1 / 16, b.x + ((u + 0.5) / 8) * w2, b.y, w2 / 16);
    const mist = clamp((i - 50) / (FAR - 60), 0, 1) ** 1.5;
    if (mist > 0.02) { c.globalAlpha = mist; c.fillStyle = q.fog; c.fillRect(0, b.y, s.w, ay - b.y); c.globalAlpha = 1; }
    top = b.y;
  }
  if (!art) return;
  // машины раскладываем по отрезкам и рисуем всё издалека к себе
  const near = new Map();
  for (const o of g.cars) { let d = o.z - g.z; if (d < 0) d += g.length; if (d < FAR * SEG) { const i = Math.floor(d / SEG + part); (near.get(i) || near.set(i, []).get(i)).push([o, d]); } }
  for (let i = FAR - 1; i > 0; i--) {
    const a = P[i], { seg } = a, fade = clamp((FAR - i) / 26, 0, 1), cut = a.clip;
    const put = (img, x0, y0, w, h) => { if (x0 + w < 0 || x0 > s.w || w < 1.5) return; const t = y0 - h; if (t >= cut) return; const vis = Math.min(h, cut - t); if (fade < 1) c.globalAlpha = fade; c.drawImage(img, 0, 0, img.width, (img.height * vis) / h, x0, t, w, vis); if (fade < 1) c.globalAlpha = 1; };
    if (seg.gate) arch(c, a, i, seg.zone);
    for (const p of seg.props) {
      if (p.kind === 'coin' || p.kind === 'bolt') { if (p.lap === g.lap || i < 2) continue; const img = art[p.kind], w = (p.kind === 'coin' ? 330 : 420) * a.k, q = p.kind === 'coin' ? Math.abs(Math.cos(now * 4 + seg.i * 0.3)) * 0.85 + 0.15 : 1; put(img, a.x + p.x * WIDE * a.k - (w * q) / 2, a.y - 110 * a.k - Math.sin(now * 5 + seg.i) * 20 * a.k, w * q, w); continue; }
      const img = p.kind === 'arrow' ? art.arrow[p.flip ? 1 : 0] : art.set[seg.zone][p.kind], size = (p.kind === 'arrow' ? 7 : 11.5) * p.s * a.k, w = img.w * size, h = img.h * size, x0 = a.x + p.x * WIDE * a.k;
      if (i < 3 && Math.abs(x0 - s.w / 2) < s.w * 0.2) continue;
      put(img, x0 - (p.x < 0 ? w * 0.85 : w * 0.15), a.y + 4 * a.k, w, h);
    }
    for (const [o, d] of near.get(i) || []) {
      const t = d / SEG + part - i, b = P[i + 1], k = view.f2 / Math.max(60, d + 40), cx = mix(a.x, b.x, t) - mix(a.x, b.x, t) + s.w / 2 + ((mix((a.x - s.w / 2) / a.k, (b.x - s.w / 2) / b.k, t)) + o.x * WIDE) * k, y0 = mix(a.y, b.y, t), pic = others[o.color], img = o.look === 'truck' ? pic.truck : pic.car[clamp(Math.round((o.x - g.x) * -1.2), -1, 1) + 1], w = (o.look === 'truck' ? 780 : 640) * k;
      if (d > NEAR * 0.72) put(img, cx - w / 2, y0, w, (w * img.h) / img.w);
    }
  }
}
function arch(c, a, i, zone) {
  if (i < 2) return;
  const w = WIDE * a.k * 1.28, h = 2300 * a.k, x = a.x, y = a.y, t = 230 * a.k;
  c.fillStyle = '#1b1330'; c.fillRect(x - w - t / 2, y - h, t, h); c.fillRect(x + w - t / 2, y - h, t, h);
  c.fillStyle = LOOK[zone].rim[0]; c.fillRect(x - w - t / 2, y - h, w * 2 + t, h * 0.3);
  c.fillStyle = '#fff'; c.fillRect(x - w - t / 2, y - h * 0.71, w * 2 + t, h * 0.03);
  if (h * 0.17 > 5) { c.font = `800 ${h * 0.17}px Unbounded, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ZONES[zone].toUpperCase(), x, y - h * 0.85, w * 1.9); c.textBaseline = 'alphabetic'; }
}

function me(c, dt, now) {
  if (!mine || mode === 'menu') return;
  const w = 560 * (view.f / NEAR) * 1.12, lean = clamp(Math.round((wheel + g.slide * 0.8) * 2), -2, 2), lit = g.input.brake, img = mine[lean + 2][lit ? 1 : 0], x = s.w / 2 + g.x * WIDE * 0.1 * (view.f / NEAR), rate = g.v / TOP;
  const up = g.hop > 0 ? Math.sin((g.hop / 0.5) * Math.PI) * 34 : 0, bob = g.v > 200 ? Math.sin(now * 34) * 0.7 * Math.min(1, rate) + (Math.abs(g.x) > 1.06 ? Math.random() * 4 : 0) : 0, y = view.carY + 8;
  c.save();
  if (up) { c.fillStyle = '#0004'; c.beginPath(); c.ellipse(x, y, w * 0.46, 9, 0, 0, 7); c.fill(); }
  c.translate(x, y - up + bob);
  c.rotate(g.spin ? Math.sin(g.spin * 22) * 0.12 * g.spin * 2 : g.slide * 0.09 + g.steer * 0.02);
  if (g.boost) for (const d of [-0.27, 0.27]) { const l = w * (0.3 + Math.random() * 0.22); for (const [q, col] of [[1, '#2ee6ff'], [0.6, '#fff']]) { c.fillStyle = col; c.beginPath(); c.ellipse(w * d, -w * 0.05 + l * 0.35 * q, w * 0.055 * q, l * q * 0.6, 0, 0, 7); c.fill(); } }
  const h = (w * img.h) / img.w;
  c.drawImage(img, -w / 2 + g.slide * w * 0.06, -h, w, h);
  c.restore();
  if (!run.on) return;
  const off = Math.abs(g.x) > 1.06, dust = LOOK[g.zone].sand[0];
  if ((Math.abs(g.slide) > 0.3 || (off && g.v > 1200)) && Math.random() < dt * 60) for (const d of [-0.36, 0.36]) fx.add({ x: x + w * d, y: y - 4, vx: -g.slide * 90 + (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, shape: 'smoke', size: w * 0.09, life: 0.5, color: off ? dust : '#ffffff' });
}
const word = (text, color = '#fff', big = false) => { words.push({ text, color, big, age: 0 }); if (words.length > 3) words.shift(); };
function overlay(c, dt) {
  if (g.v > TOP * 1.02) { const a = clamp((g.v - TOP) / 3500, 0, 1); c.strokeStyle = '#fff'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { const q = Math.random() * 6.28, r = Math.max(s.w, s.h) * (0.4 + Math.random() * 0.2), l = 50 + Math.random() * 90; c.globalAlpha = a * 0.45; c.beginPath(); c.moveTo(s.w / 2 + Math.cos(q) * r, view.y + Math.sin(q) * r); c.lineTo(s.w / 2 + Math.cos(q) * (r + l), view.y + Math.sin(q) * (r + l)); c.stroke(); } c.globalAlpha = 1; }
  c.textAlign = 'center'; c.lineJoin = 'round';
  words.forEach((t, i) => { t.age += dt; const q = Math.min(1, t.age * 7), size = (t.big ? Math.min(54, s.w * 0.11) : Math.min(32, s.w * 0.066)) * (0.5 + q * 0.5 + Math.sin(q * 3.14) * 0.25); c.globalAlpha = clamp((t.big ? 1.9 : 1.1) - t.age, 0, 0.35) / 0.35; c.font = `800 ${size}px Unbounded, sans-serif`; c.lineWidth = size * 0.22; const y = view.y - s.h * 0.1 - (words.length - 1 - i) * 44; c.strokeStyle = '#1b1330'; c.strokeText(t.text, s.w / 2, y); c.fillStyle = t.color; c.fillText(t.text, s.w / 2, y); });
  words = words.filter((t) => t.age < (t.big ? 1.9 : 1.1)); c.globalAlpha = 1;
}

const engine = drone('sawtooth'), BASS = [55, 55, 65.4, 73.4, 49, 49, 58.3, 65.4], LEAD = [440, 523, 659, 523, 587, 440, 392, 523];
/** Простой ритм: бас, бочка и редкая мелодия. */
function music(dt) {
  beat += dt * (g.boost ? 8.6 : 7.6);
  const i = Math.floor(beat);
  if (i === music.i) return;
  music.i = i;
  const b = BASS[(i >> 3) % 8];
  tone(i & 1 ? b * 2 : b, b, 0.12, { type: 'square', loud: 0.055 });
  if (i % 4 === 0) tone(130, 42, 0.13, { loud: 0.34 });
  if (i % 4 === 2) noise(0.09, 5000, 3000, { loud: 0.09, type: 'highpass' });
  if ((i >> 5) & 1 && i % 3 === 0) tone(LEAD[(i / 3) % 8 | 0], undefined, 0.22, { type: 'triangle', loud: 0.055 });
}
const DO = {
  coin: () => { tone(988, 1319, 0.09, { loud: 0.16 }); fx.burst(s.w / 2 + g.x * 20, view.carY - 40, 5, ['#ffd23f', '#fff'], { speed: 160, size: 3 }); },
  bolt: () => { chord([523, 784, 1047], 0.05, 0.2, { type: 'triangle', loud: 0.25 }); word('Полный бак', '#2ee6ff'); },
  pass(e) { if (!e.near) return tone(300, 240, 0.12, { loud: 0.12 }); noise(0.18, 1800, 500, { loud: 0.28 }); tone(500 + e.combo * 80, 900 + e.combo * 90, 0.12, { type: 'triangle', loud: 0.22 }); word(e.combo > 1 ? `Впритирку ×${e.combo}` : 'Впритирку', '#ffd23f'); buzz(12); },
  crash() { noise(0.4, 1800, 150, { loud: 0.8 }); tone(140, 45, 0.3, { type: 'square', loud: 0.2 }); shake = 1; buzz(70); fx.burst(s.w / 2, view.carY - 30, 26, ['#fff', '#ffd23f', '#ff4f6d', '#1b1330'], { shape: 'chip', speed: 420, g: 700, size: 9 }); },
  gate(e) { chord([523, 659, 784, 1047], 0.07, 0.3, { type: 'triangle', loud: 0.3 }); word(`+${e.bonus} секунд`, '#fff', true); sky = { from: sky.to, to: e.zone, t: 0 }; fx.burst(s.w / 2, view.y, 40, ['#ffd23f', '#ff4f8b', '#2ee6d6', '#fff'], { shape: 'chip', speed: 460, g: 400, size: 9, life: 1.3 }); },
  hop: () => tone(260, 520, 0.2, { type: 'triangle', loud: 0.14 }), land() { noise(0.1, 500, 200, { loud: 0.4 }); shake = 0.3; },
  timeout: () => { word('Время вышло', '#ff4f6d', true); chord([392, 330, 262], 0.14, 0.4, { type: 'triangle' }); }, end: () => finish(),
};
const TEXT = {};
const text = (id, v) => { if (TEXT[id] !== v) { TEXT[id] = v; $(id).textContent = v; } };
function panel() {
  text('.time', String(Math.ceil(g.time)));
  text('.pts', Math.floor(g.score).toLocaleString('ru-RU'));
  text('.kmh', String(Math.round((g.v / TOP) * 218)));
  text('.gold', String(g.coins));
  const low = g.time < 6 && !g.over;
  if (panel.low !== low) { panel.low = low; $('.time').classList.toggle('low', low); }
  const n = Math.ceil(g.time); if (low && n !== panel.n && run.on) tone(880, 880, 0.08, { type: 'square', loud: 0.12 }); panel.n = n;
  const v = g.nitro.toFixed(2); if (panel.v !== v) { panel.v = v; $('#boost').style.setProperty('--n', v); $('#boost').classList.toggle('full', g.nitro > 0.25); }
}

const run = loop({
  step: 1 / 120,
  update(dt) {
    if (mode === 'menu') { g.input.boost = false; robot(); } else if (mode === 'ready') { start -= dt; const n = Math.ceil(start); if (n !== run.n) { run.n = n; if (n > 0) { words.length = 0; word(String(n), '#fff', true); tone(440, 440, 0.16, { type: 'square', loud: 0.14 }); } else { words.length = 0; word('Поехали!', '#ffd23f', true); tone(880, 880, 0.4, { type: 'square', loud: 0.14 }); mode = 'race'; } } return; }
    g.step(dt);
    if (mode === 'menu') { g.time = 40; for (const e of g.events) if (e.type === 'gate') sky = { from: sky.to, to: e.zone, t: 0 }; } else for (const e of g.events) DO[e.type]?.(e);
    g.events.length = 0;
    shift += g.at(g.z).bend * (g.v / TOP) * dt * 130;
    wheel += (g.steer - wheel) * dt * 12;
    if (mode === 'race') { music(dt); engine.set(46 + (g.v / TOP) * 120 + (g.boost ? 40 : 0), g.over ? 0.03 : 0.075); }
  },
  draw(dt, now) {
    if (s.begin() || !view) { layout(); s.begin(); }
    const c = s.ctx;
    sky.t = Math.min(1, sky.t + dt * 0.9);
    heaven(c, sky.to);
    if (sky.t < 1) { c.globalAlpha = 1 - sky.t; heaven(c, sky.from); c.globalAlpha = 1; }
    shake *= Math.exp(-dt * 8);
    c.save(); c.translate((Math.random() - 0.5) * shake * 26, Math.round((Math.random() - 0.5) * shake * 20 * s.k) / s.k);
    world(c, now); me(c, dt, now);
    if (run.on) fx.step(dt);
    fx.draw(c); c.restore();
    overlay(c, run.on ? dt : 0);
    if (mode !== 'menu') panel();
  },
}).run();
function robot() { let t = 0; const ahead = g.cars.filter((o) => { const d = (o.z - g.z + g.length) % g.length; return d < 6000; }), free = [-0.68, 0, 0.68].map((x) => [x, Math.min(6000, ...ahead.filter((o) => Math.abs(o.x - x) < 0.42).map((o) => (o.z - g.z + g.length) % g.length)) - Math.abs(x - g.x) * 1200]); free.sort((a, b) => b[1] - a[1]); t = free[0][0]; g.input.left = g.x > t + 0.08; g.input.right = g.x < t - 0.08; }

// ---- управление ----
const touch = {};
for (const [id, k] of [['#left', 'left'], ['#right', 'right'], ['#boost', 'boost'], ['#brake', 'brake']]) hold($(id), () => { touch[k] = true; push(); }, () => { touch[k] = false; push(); });
const down = keys({ ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', Space: 'boost', ArrowUp: 'boost', KeyW: 'boost', ShiftLeft: 'boost', Escape: 'p', KeyP: 'p' }, { press(k) { if (k === 'p') covered() ? mode !== 'menu' && resume() : pause(); push(); }, release: () => push() });
function push() { if (mode === 'menu') return; for (const k of ['left', 'right', 'boost', 'brake']) g.input[k] = !!(touch[k] || down[k]); }

// ---- экраны ----
function begin() { g = race(Math.random()); mode = 'ready'; start = 3; run.n = 0; words = []; fx.list.length = 0; sky = { from: 0, to: 0, t: 1 }; shift = 0; clear(); run.on = true; document.body.dataset.live = 1; push(); }
function pause() { if (mode === 'menu' || covered() || g.ended) return; run.on = false; engine.stop(); screen('pause', { title: 'Пауза', actions: [{ label: 'Продолжить', main: true, icon: 'play', run: resume }, { label: 'Начать заново', run: begin }, { label: 'В меню', run: menu }] }); }
function resume() { clear(); run.on = true; }
function finish() {
  engine.stop();
  const score = Math.floor(g.score), fresh = score > save.data.best;
  save.put({ best: Math.max(score, save.data.best), coins: save.data.coins + g.coins });
  if (fresh) chord([523, 659, 784, 1047, 1319], 0.1, 0.5, { type: 'triangle', loud: 0.3 });
  screen('end', { title: score.toLocaleString('ru-RU'), text: `${fresh ? 'Новый рекорд! ' : `Рекорд ${save.data.best.toLocaleString('ru-RU')}. `}Обгонов ${g.passed}, монет +${g.coins}, проехали ${(g.far / 120000).toFixed(1).replace('.', ',')} км.`, actions: [{ label: 'Ещё раз', main: true, run: begin }, { label: 'В гараж', run: menu }] });
}
function menu() {
  mode = 'menu'; engine.stop(); run.on = true; delete document.body.dataset.live;
  if (g.ended || g.over) g = race(Math.random());
  g.input.brake = false; sky = { from: g.zone, to: g.zone, t: 1 };
  const el = screen('menu', { title: 'Закат', body: '<div class="garage"><button type="button" class="ib" data-d="-1"></button><div class="show"><canvas width="420" height="260"></canvas><b></b><span></span></div><button type="button" class="ib" data-d="1"></button></div>', actions: [{ label: 'Играть', main: true, run: () => {} }] });
  let i = save.data.paint;
  const [prev, next] = el.querySelectorAll('.garage .ib'), go = $('.btn.main', el);
  prev.innerHTML = icon('left', 28); next.innerHTML = icon('right', 28); prev.setAttribute('aria-label', 'Предыдущая машина'); next.setAttribute('aria-label', 'Следующая машина');
  const show = () => {
    const c = $('.show canvas', el).getContext('2d'), p = PAINTS[i], own = save.data.own.includes(i), need = p[3] - save.data.coins;
    c.clearRect(0, 0, 420, 260); car(c, 420, 252, p, 0, { mine: true });
    $('.show b', el).textContent = p[2];
    $('.show span', el).textContent = own ? (save.data.best ? `Рекорд ${save.data.best.toLocaleString('ru-RU')}, монет ${save.data.coins}` : 'Ваша первая машина') : need > 0 ? `Нужно ещё ${plural(need, 'монета', 'монеты', 'монет')}` : `У вас ${plural(save.data.coins, 'монета', 'монеты', 'монет')}`;
    go.innerHTML = `<span>${own ? 'Играть' : `Купить за ${p[3]}`}</span>`;
    go.disabled = !own && need > 0;
    if (own && save.data.paint !== i) { save.put({ paint: i }); repaint(); }
  };
  prev.onclick = next.onclick = (e) => { i = (i + +e.currentTarget.dataset.d + PAINTS.length) % PAINTS.length; tone(400, 500, 0.06, { type: 'triangle', loud: 0.2 }); show(); };
  go.onclick = () => { if (save.data.own.includes(i)) return begin(); save.put({ coins: save.data.coins - PAINTS[i][3], own: [...save.data.own, i], paint: i }); repaint(); chord([523, 784, 1047], 0.08, 0.3, { type: 'triangle' }); show(); };
  document.fonts.ready.then(show); show();
}
hud(pause); away(pause);
$('#left').innerHTML = icon('left', 34); $('#right').innerHTML = icon('right', 34);
menu();
