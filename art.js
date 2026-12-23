// Рисунки гонки: небо, дальний план, обочина и машины. Всё нарисовано кодом.
import { sprite } from './play.js';
import { random } from './rng.js';

// небо сверху и у горизонта, трава двух тонов, дорога двух тонов, кромка двух тонов, разметка, дымка
export const LOOK = [
  { sky: ['#ff4f8b', '#ff9a4d', '#ffe08a'], sand: ['#f7b267', '#f3a65a'], road: ['#5a4a78', '#554573'], rim: ['#ff4f6d', '#fff3df'], line: '#ffe9b8', fog: '#ffbe73', sun: '#fff1a8' },
  { sky: ['#160b46', '#5a1fa0', '#ff4fa8'], sand: ['#20124f', '#1b0f45'], road: ['#2b2457', '#282150'], rim: ['#2ee6ff', '#ff4fd8'], line: '#8ff3ff', fog: '#7a2aa8', sun: '#ff8ad0' },
  { sky: ['#2f9fe0', '#7fd0f0', '#ffe2b0'], sand: ['#e8743b', '#df6a32'], road: ['#6e4b52', '#69464d'], rim: ['#fff3df', '#c93c2c'], line: '#ffe3c2', fog: '#ffc48f', sun: '#fffbe6' },
  { sky: ['#3a63d8', '#8fc0ff', '#eaf6ff'], sand: ['#f2f8ff', '#e2eefc'], road: ['#54668f', '#506189'], rim: ['#ff4f5e', '#ffffff'], line: '#ffffff', fog: '#dcecff', sun: '#ffffff' },
  { sky: ['#14b8a6', '#7be3b0', '#fff6b0'], sand: ['#58c25a', '#4fb652'], road: ['#4d5a6e', '#495669'], rim: ['#ffffff', '#ff7ab0'], line: '#ffffff', fog: '#cdf3b4', sun: '#fffde0' },
];
const oval = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
const poly = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };

/** Дальний план: четыре экрана в ширину, сшит по краям. */
function far(zone, w, h, seed, layer) {
  return sprite(w, h, (c) => {
    const r = random(`${zone}${layer}${seed}`), F = [['#d8567e', '#a93f78'], ['#2a1466', '#170a42'], ['#c8553c', '#9c3a35'], ['#8fb2e8', '#5c7fc4'], ['#3fae86', '#218a68']][zone];
    c.fillStyle = F[layer];
    const line = (f) => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 3) c.lineTo(x, h - f((x / w) * Math.PI * 2)); c.lineTo(w, h); c.fill(); };
    if (zone === 1) { for (let x = 0; x < w;) { const b = r.range(16, 40), t = r.range(0.2, layer ? 0.55 : 0.95) * h; if (x + b > w) break; c.fillStyle = F[layer]; c.fillRect(x, h - t, b, t); if (r.chance(0.3)) c.fillRect(x + b / 2 - 1, h - t - 14, 2, 14); for (let y = h - t + 5; y < h - 4; y += 7) for (let u = x + 4; u < x + b - 4; u += 6) if (r.chance(layer ? 0.5 : 0.25)) { c.fillStyle = r.pick(['#ffe08a', '#ff8ad0', '#7ff0ff']); c.fillRect(u, y, 3, 3.4); } x += b + r.range(0, 5); } return; }
    if (zone === 2) { for (let x = 6; x < w - 90;) { const b = r.range(50, 130), t = r.range(0.35, 0.9) * h * (layer ? 0.6 : 1); if (x + b > w - 6) break; c.fillStyle = F[layer]; poly(c, x, h, x + b * 0.13, h - t, x + b * 0.87, h - t, x + b, h); c.fillStyle = '#ffffff1e'; for (let y = h - t + 7; y < h; y += 15) c.fillRect(x + b * 0.13, y, b * 0.74, 4); x += b * r.range(0.7, 1.3); } return; }
    if (zone === 3) { for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9), t = r.range(0.5, 0.98) * h * (layer ? 0.62 : 1), b = r.range(70, 120); c.fillStyle = F[layer]; poly(c, x - b, h, x, h - t, x + b, h); c.fillStyle = layer ? '#cfe0fb' : '#fff'; poly(c, x - b * 0.3, h - t * 0.7, x, h - t, x + b * 0.3, h - t * 0.7, x + b * 0.14, h - t * 0.62, x, h - t * 0.72, x - b * 0.14, h - t * 0.6); } return; }
    line((a) => h * (layer ? 0.26 : 0.42) * (1 + 0.5 * Math.sin(a * 3 + layer * 2) + 0.32 * Math.sin(a * 7 + 1) + 0.12 * Math.sin(a * 15)));
    if (zone === 0 && !layer) { c.fillStyle = '#ffffff30'; c.fillRect(0, h - 5, w, 3); }
  }, 1);
}
export const backs = (w, h) => LOOK.map((_, z) => [far(z, w, h, 1, 0), far(z, w, h * 0.7, 1, 1)]);

const shade = (c, x, y, a) => { c.fillStyle = '#0003'; oval(c, x, y, a, a * 0.13); };
function palm(c, w, h, leaf = '#2f9e6a', dark = '#1d7a58') {
  shade(c, w / 2, h - 6, w * 0.28);
  c.strokeStyle = '#8a4a3a'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.52, h - 8); c.quadraticCurveTo(w * 0.42, h * 0.55, w * 0.52, h * 0.27); c.stroke();
  c.strokeStyle = '#b8694a'; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.02 + i * 0.12), l = w * 0.46, x = w * 0.52, y = h * 0.27, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l * 0.5 + l * 0.42; c.fillStyle = i % 2 ? leaf : dark; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.85 - 8, ex, ey); c.quadraticCurveTo(x + Math.cos(a) * l * 0.42, y + Math.sin(a) * l * 0.4 + 4, x, y + 7); c.fill(); }
  c.fillStyle = '#ffb03a'; oval(c, w * 0.49, h * 0.3, 5, 5); oval(c, w * 0.56, h * 0.3, 5, 5);
}
function pine(c, w, h, snow) {
  shade(c, w / 2, h - 5, w * 0.35); c.fillStyle = '#6a4238'; c.fillRect(w / 2 - 6, h * 0.8, 12, h * 0.18);
  for (let i = 0; i < 4; i++) { const y = h * (0.04 + i * 0.19), b = w * (0.2 + i * 0.09), t = h * 0.3; c.fillStyle = snow ? '#2f6f7e' : '#2a8a5a'; poly(c, w / 2, y, w / 2 + b, y + t, w / 2 - b, y + t); c.fillStyle = snow ? '#fff' : '#48b273'; poly(c, w / 2, y, w / 2 + b * 0.45, y + t * 0.45, w / 2 + b * 0.1, y + t * 0.38, w / 2 - b * 0.2, y + t * 0.52, w / 2 - b * 0.5, y + t * 0.5); }
}
function bloom(c, w, h, a, b, d) { shade(c, w / 2, h - 5, w * 0.36); c.strokeStyle = '#6b4632'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2, h - 6); c.lineTo(w / 2, h * 0.5); c.moveTo(w / 2, h * 0.68); c.lineTo(w * 0.32, h * 0.46); c.moveTo(w / 2, h * 0.62); c.lineTo(w * 0.7, h * 0.44); c.stroke(); for (const [x, y, r, k] of [[0.27, 0.42, 0.22, d], [0.74, 0.42, 0.22, d], [0.5, 0.27, 0.27, a], [0.36, 0.33, 0.18, a], [0.62, 0.3, 0.17, b], [0.45, 0.2, 0.13, b]]) { c.fillStyle = k; oval(c, w * x, h * y, w * r, w * r * 0.86); } }
function cactus(c, w, h) { shade(c, w / 2, h - 5, w * 0.24); for (const [col, lw, o] of [['#1f8a5b', 26, 0], ['#4cc07e', 7, -5]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(w / 2 + o, h - 10); c.lineTo(w / 2 + o, h * 0.2); c.stroke(); c.lineWidth = lw * 0.72; c.beginPath(); c.moveTo(w / 2 + o, h * 0.62); c.lineTo(w * 0.22 + o, h * 0.62); c.lineTo(w * 0.22 + o, h * 0.38); c.moveTo(w / 2 + o, h * 0.72); c.lineTo(w * 0.78 + o, h * 0.72); c.lineTo(w * 0.78 + o, h * 0.46); c.stroke(); } c.fillStyle = '#ff5a8a'; oval(c, w / 2, h * 0.13, 10, 8); }
function rock(c, w, h, a, b, top) { shade(c, w / 2, h - 5, w * 0.46); c.fillStyle = b; poly(c, w * 0.06, h - 6, w * 0.16, h * 0.45, w * 0.42, h * 0.12, w * 0.7, h * 0.24, w * 0.94, h - 6); c.fillStyle = a; poly(c, w * 0.06, h - 6, w * 0.16, h * 0.45, w * 0.42, h * 0.12, w * 0.5, h * 0.5, w * 0.4, h - 6); if (top) { c.fillStyle = top; poly(c, w * 0.23, h * 0.36, w * 0.42, h * 0.12, w * 0.7, h * 0.24, w * 0.6, h * 0.36, w * 0.45, h * 0.28); } }
function house(c, w, h, wall, side, glow) { c.fillStyle = side; c.fillRect(w * 0.62, h * 0.1, w * 0.26, h * 0.9); c.fillStyle = wall; c.fillRect(w * 0.1, h * 0.04, w * 0.54, h * 0.96); const r = random(wall); for (let y = 0.1; y < 0.9; y += 0.085) for (const x of [0.17, 0.31, 0.45]) { c.fillStyle = r.chance(0.7) ? r.pick(glow) : '#0004'; c.fillRect(w * x, h * y, w * 0.09, h * 0.045); } c.fillStyle = glow[0]; c.fillRect(w * 0.1, h * 0.04, w * 0.54, 3); }
function lamp(c, w, h) { c.strokeStyle = '#8a7ad8'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.7, h - 4); c.lineTo(w * 0.7, h * 0.12); c.quadraticCurveTo(w * 0.7, h * 0.05, w * 0.4, h * 0.06); c.stroke(); const g = c.createRadialGradient(w * 0.36, h * 0.09, 2, w * 0.36, h * 0.09, w * 0.34); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffe08acc'); g.addColorStop(1, '#ffe08a00'); c.fillStyle = g; c.fillRect(0, 0, w, h * 0.32); }
function neon(c, w, h, text, color) { c.fillStyle = '#8a7ad8'; c.fillRect(w * 0.24, h * 0.5, 7, h * 0.5); c.fillRect(w * 0.72, h * 0.5, 7, h * 0.5); c.fillStyle = '#150a3d'; c.beginPath(); c.roundRect(6, h * 0.1, w - 12, h * 0.45, 12); c.fill(); c.lineWidth = 6; c.strokeStyle = color; c.stroke(); c.fillStyle = color; c.font = `800 ${h * 0.24}px Unbounded, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h * 0.335, w - 40); }
function hut(c, w, h) { shade(c, w / 2, h - 4, w * 0.48); c.fillStyle = '#fff3df'; c.fillRect(w * 0.14, h * 0.45, w * 0.72, h * 0.53); c.fillStyle = '#ff5a6e'; poly(c, w * 0.04, h * 0.48, w * 0.5, h * 0.08, w * 0.96, h * 0.48); c.fillStyle = '#3aa0d8'; c.fillRect(w * 0.24, h * 0.58, w * 0.18, h * 0.2); c.fillStyle = '#8a4a3a'; c.fillRect(w * 0.56, h * 0.58, w * 0.18, h * 0.4); }
function umbrella(c, w, h) { shade(c, w / 2, h - 5, w * 0.4); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h * 0.2); c.lineTo(w / 2, h - 6); c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff4f6d'; c.beginPath(); c.moveTo(w / 2, h * 0.08); c.ellipse(w / 2, h * 0.52, w * 0.46, h * 0.44, 0, Math.PI * (1 + i / 6), Math.PI * (1 + (i + 1) / 6)); c.fill(); } }
const KINDS = [
  [[150, 230, palm], [150, 210, (c, w, h) => palm(c, w, h, '#43b86f', '#2a8f63')], [150, 130, umbrella], [200, 160, hut]],
  [[190, 420, (c, w, h) => house(c, w, h, '#3c1f8f', '#26125f', ['#2ee6ff', '#ffe08a', '#ff8ad0'])], [200, 330, (c, w, h) => house(c, w, h, '#6a1f8f', '#43125f', ['#ff4fd8', '#ffe08a', '#8ff3ff'])], [100, 250, lamp], [260, 190, (c, w, h) => neon(c, w, h, 'НОЧЬ', '#ff4fd8')]],
  [[130, 170, cactus], [200, 130, (c, w, h) => rock(c, w, h, '#f09055', '#b9502f')], [210, 260, (c, w, h) => rock(c, w, h, '#e07b48', '#a8432b', '#ffd0a0')], [110, 130, cactus]],
  [[150, 220, (c, w, h) => pine(c, w, h, true)], [130, 180, (c, w, h) => pine(c, w, h, true)], [190, 120, (c, w, h) => rock(c, w, h, '#a9bfe4', '#6d86bd', '#fff')], [190, 170, hut]],
  [[190, 210, (c, w, h) => bloom(c, w, h, '#ff9cc4', '#ffc6de', '#f276aa')], [190, 210, (c, w, h) => bloom(c, w, h, '#fff', '#ffe6f1', '#ffc0da')], [140, 210, (c, w, h) => pine(c, w, h, false)], [180, 190, (c, w, h) => bloom(c, w, h, '#6fcf5f', '#a4e67c', '#3fa650')]],
];
export function scenery() {
  const set = KINDS.map((l) => l.map(([w, h, f]) => sprite(w, h, (c) => f(c, w, h), 1.4)));
  const arrow = [false, true].map((flip) => sprite(110, 110, (c) => { c.fillStyle = '#4a4a5c'; c.fillRect(24, 60, 7, 50); c.fillRect(80, 60, 7, 50); c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(4, 6, 102, 62, 9); c.fill(); c.fillStyle = '#1b1330'; for (const x of [18, 48]) { const p = [x, 16, x + 22, 16, x + 42, 37, x + 22, 58, x, 58, x + 20, 37]; poly(c, ...p.map((v, i) => (i % 2 ? v : flip ? 110 - v : v))); } }, 1.4));
  const coin = sprite(60, 60, (c) => { c.fillStyle = '#b86b00'; oval(c, 32, 33, 25, 25); c.fillStyle = '#ffd23f'; oval(c, 29, 29, 25, 25); c.fillStyle = '#ffec9c'; oval(c, 29, 29, 17, 17); c.fillStyle = '#ffb800'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? 5.5 : 12; c.lineTo(29 + Math.sin(a) * q, 29 - Math.cos(a) * q); } c.fill(); });
  const bolt = sprite(80, 80, (c) => { c.fillStyle = '#2ee6ff'; oval(c, 40, 40, 36, 36); c.fillStyle = '#0b3a63'; oval(c, 40, 40, 29, 29); c.fillStyle = '#fff27a'; poly(c, 46, 14, 24, 44, 38, 44, 33, 66, 56, 35, 42, 35); });
  return { set, arrow, coin, bolt };
}

export const PAINTS = [['#ff3b5c', '#b81545', 'Вишня', 0], ['#ffd23f', '#d98a00', 'Лимон', 150], ['#2ee6d6', '#0a8f96', 'Волна', 300], ['#8a5cff', '#4f27c4', 'Слива', 500], ['#ffffff', '#a9b4cc', 'Снег', 800], ['#1f2233', '#0b0c16', 'Уголь', 1200]];
/** Машина сзади. lean от -1 до 1: в повороте кузов виден чуть сбоку. */
export function car(c, w, h, [body, dark], lean = 0, { mine = false, lit = false } = {}) {
  const x = w / 2, k = w / 200, s = lean * 16;
  c.save(); c.translate(x, h); c.scale(k, k);
  c.fillStyle = '#0005'; oval(c, 0, -5, 100, 13);
  c.fillStyle = '#14121f'; for (const a of [-84, 52]) { c.beginPath(); c.roundRect(a, -40, 32, 40, 8); c.fill(); }
  // кабина
  c.fillStyle = dark; c.beginPath(); c.moveTo(-70, -62); c.lineTo(-48 + s, -106); c.quadraticCurveTo(-44 + s, -112, -34 + s, -112); c.lineTo(34 + s, -112); c.quadraticCurveTo(44 + s, -112, 48 + s, -106); c.lineTo(70, -62); c.fill();
  c.fillStyle = body; c.beginPath(); c.roundRect(-40 + s, -115, 80, 9, 5); c.fill();
  c.fillStyle = '#241c44'; poly(c, -56 + s * 0.3, -66, -40 + s, -103, 40 + s, -103, 56 + s * 0.3, -66);
  c.fillStyle = '#ffffff38'; poly(c, -30 + s * 0.3, -66, -8 + s, -103, 12 + s, -103, -8 + s * 0.3, -66);
  // корпус
  c.fillStyle = dark; c.beginPath(); c.roundRect(-96 - s * 0.3, -62, 192, 46, 16); c.fill();
  c.fillStyle = body; c.beginPath(); c.roundRect(-96 - s * 0.3, -68, 192, 34, [18, 18, 8, 8]); c.fill();
  c.fillStyle = '#ffffff45'; c.beginPath(); c.roundRect(-84 - s * 0.3, -66, 168, 6, 4); c.fill();
  c.fillStyle = '#1b1330'; c.beginPath(); c.roundRect(-80 - s * 0.3, -50, 160, 18, 9); c.fill();
  for (const a of [-1, 1]) { c.fillStyle = lit ? '#ff2f4e' : '#e0243f'; c.beginPath(); c.roundRect(a < 0 ? -76 - s * 0.3 : 32 - s * 0.3, -47, 44, 12, 6); c.fill(); c.fillStyle = lit ? '#fff' : '#ff8a94'; c.beginPath(); c.roundRect(a < 0 ? -70 - s * 0.3 : 38 - s * 0.3, -44, 32, 4, 2); c.fill(); }
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-22 - s * 0.3, -30, 44, 13, 3); c.fill(); c.fillStyle = '#1b1330'; c.font = '800 10px Onest, sans-serif'; c.textAlign = 'center'; c.fillText(mine ? 'ЗАКАТ' : '★ 23', -s * 0.3, -20);
  c.fillStyle = '#3a3550'; for (const a of [-62, 46]) { c.beginPath(); c.roundRect(a, -19, 16, 8, 4); c.fill(); }
  if (mine) { c.fillStyle = dark; c.fillRect(-66 + s * 0.4, -86, 7, 22); c.fillRect(59 + s * 0.4, -86, 7, 22); c.fillStyle = body; c.beginPath(); c.roundRect(-92 + s * 0.6, -94, 184, 11, 5); c.fill(); }
  c.restore();
}
export function truck(c, w, h, color) { const k = w / 200; c.save(); c.scale(k, k); const H = h / k; c.fillStyle = '#0005'; oval(c, 100, H - 5, 100, 12); c.fillStyle = '#14121f'; c.fillRect(18, H - 34, 34, 34); c.fillRect(148, H - 34, 34, 34); c.fillStyle = color[1]; c.beginPath(); c.roundRect(6, 4, 188, H - 26, 8); c.fill(); c.fillStyle = color[0]; c.beginPath(); c.roundRect(14, 12, 172, H - 62, 6); c.fill(); c.fillStyle = '#ffffff50'; c.fillRect(97, 12, 5, H - 62); c.fillStyle = '#fff'; c.font = '800 25px Unbounded, sans-serif'; c.textAlign = 'center'; c.fillText('АРБУЗЫ', 100, H * 0.42); c.fillStyle = '#ff2f4e'; c.fillRect(16, H - 44, 34, 12); c.fillRect(150, H - 44, 34, 12); c.restore(); }
export const traffic = () => PAINTS.map((p) => ({ car: [-1, 0, 1].map((l) => sprite(200, 124, (c) => car(c, 200, 124, p, l), 1.2)), truck: sprite(200, 250, (c) => truck(c, 200, 250, p), 1.2) }));
