import { G, TAU, clamp, dark, ell, fillEll, glow, lerp, light, mix, rgba, rgrad, rr, spline, star5, taper, vgrad } from '../core/gfx';

export type DragonColor = 'smaragd' | 'ohen' | 'safir' | 'ametyst';
export type Mood = 'calm' | 'happy' | 'sleepy' | 'focus' | 'oops';
export interface DragonLook { color: DragonColor; stage: number; hat?: string; neck?: string; flame?: string }
export interface DragonAnim {
  t: number; mood?: Mood; mouth?: number; lookX?: number; lookY?: number; arms?: number; armL?: number; armR?: number;
  lean?: number; squash?: number; wing?: number; legL?: number; legR?: number; shadow?: boolean;
}
export const DRAGON_COLORS: Record<DragonColor, { main: string; dark: string; belly: string; accent: string }> = {
  smaragd: { main: '#3fcf9f', dark: '#168c78', belly: '#fff0bd', accent: '#ff9d5c' },
  ohen: { main: '#ff7352', dark: '#c93f45', belly: '#ffe6ae', accent: '#ffc24a' },
  safir: { main: '#4f9dff', dark: '#2a5fd0', belly: '#e2f5ff', accent: '#9a7bff' },
  ametyst: { main: '#ab78ff', dark: '#6d43d4', belly: '#ffdff3', accent: '#ff85bd' },
};
export const FLAMES: Record<string, string[]> = {
  zlaty: ['#fff6c9', '#ffc94d', '#ff7a2f'],
  modry: ['#eafcff', '#6fd6ff', '#3a78ff'],
  zeleny: ['#f4ffd1', '#9cf06a', '#22b573'],
  ruzovy: ['#fff0fb', '#ff9ae0', '#e0489b'],
  fialovy: ['#f7edff', '#c79bff', '#7a49f0'],
  duhovy: ['#fff6c9', '#ff9ae0', '#6fd6ff'],
};

export function flame(g: G, x: number, y: number, r: number, kind = 'zlaty', t = 0, a = 1) {
  const c = FLAMES[kind] ?? FLAMES.zlaty;
  glow(g, c[1], x, y - r * 0.3, r * 2.6, 0.75 * a);
  g.save();
  g.globalAlpha *= a;
  for (let i = 0; i < 3; i++) {
    const q = r * (1 - i * 0.3), w = Math.sin(t * 9 + i * 1.7) * q * 0.14, h = q * (1.65 + Math.sin(t * 7 + i) * 0.12);
    g.beginPath();
    g.moveTo(x, y + q * 0.75);
    g.bezierCurveTo(x - q * 1.05, y + q * 0.7, x - q * 0.85, y - q * 0.35, x + w, y - h);
    g.bezierCurveTo(x + q * 0.95, y - q * 0.45, x + q * 1.05, y + q * 0.7, x, y + q * 0.75);
    g.fillStyle = c[2 - i];
    g.fill();
  }
  g.restore();
}

function wing(g: G, side: number, open: number, size: number, c: { main: string; dark: string; accent: string }, back = false) {
  // počátek = rameno; křídlo míří do strany `side`
  g.save();
  g.scale(side, 1);
  g.rotate(lerp(0.55, -0.25, open));
  g.scale(size, size);
  g.beginPath();
  g.moveTo(0, 6);
  g.quadraticCurveTo(22, -58, 78, -74);
  g.quadraticCurveTo(84, -44, 104, -30);
  g.quadraticCurveTo(78, -26, 76, -2);
  g.quadraticCurveTo(56, -14, 44, 12);
  g.quadraticCurveTo(26, 0, 0, 22);
  g.closePath();
  g.fillStyle = vgrad(g, -74, 20, back ? dark(c.accent, 0.3) : c.accent, back ? dark(c.accent, 0.42) : dark(c.accent, 0.22));
  g.fill();
  g.strokeStyle = back ? dark(c.main, 0.35) : c.dark;
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 8);
  g.quadraticCurveTo(22, -58, 78, -74);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(14, -18); g.quadraticCurveTo(50, -30, 100, -30);
  g.moveTo(10, -8); g.quadraticCurveTo(40, -14, 74, -4);
  g.stroke();
  g.restore();
}

function eye(g: G, x: number, y: number, rx: number, ry: number, m: Mood, lx: number, ly: number, t: number, main: string, iris: string) {
  const bl = Math.sin(t * 0.9 + 0.2) > 0.9945 || Math.sin(t * 0.53 + 2) > 0.998;
  if (m === 'happy' || (m === 'sleepy') || bl || m === 'oops') {
    g.strokeStyle = '#2b2350'; g.lineWidth = rx * 0.34; g.lineCap = 'round';
    g.beginPath();
    if (m === 'happy') g.arc(x, y + ry * 0.35, rx * 0.8, Math.PI * 1.1, Math.PI * 1.9);
    else if (m === 'oops') { g.moveTo(x - rx * 0.6, y - ry * 0.35); g.lineTo(x + rx * 0.4, y); g.lineTo(x - rx * 0.6, y + ry * 0.35); }
    else g.arc(x, y - ry * 0.2, rx * 0.8, Math.PI * 0.12, Math.PI * 0.88);
    g.stroke();
    return;
  }
  fillEll(g, '#ffffff', x, y, rx, ry);
  g.save();
  ell(g, x, y, rx, ry); g.clip();
  const px = x + lx * rx * 0.34, py = y + ly * ry * 0.3;
  fillEll(g, iris, px, py, rx * 0.78, ry * 0.8);
  fillEll(g, '#1d1740', px, py + 1, rx * 0.56, ry * 0.6);
  fillEll(g, '#ffffff', px - rx * 0.24, py - ry * 0.3, rx * 0.26, ry * 0.25);
  fillEll(g, 'rgba(255,255,255,.75)', px + rx * 0.24, py + ry * 0.28, rx * 0.12, ry * 0.11);
  if (m === 'focus') { g.fillStyle = main; g.fillRect(x - rx, y - ry * 1.1, rx * 2, ry * 0.62); }
  g.restore();
}

function horn(g: G, x: number, y: number, len: number, side: number, gold: boolean) {
  if (len <= 0) return;
  taper(g, [[x, y], [x + side * len * 0.24, y - len * 0.55], [x + side * len * 0.1, y - len]], len * 0.44, 2);
  g.fillStyle = vgrad(g, y - len, y, gold ? '#fff2b0' : '#fffaf0', gold ? '#f0a63a' : '#d9c3a5');
  g.fill();
}

export function hat(g: G, id: string | undefined, x: number, y: number, s: number, rot = 0) {
  if (!id || id === 'none') return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (id === 'namornik') {
    rr(g, -34, -18, 68, 18, 8); g.fillStyle = '#3563d6'; g.fill();
    g.beginPath(); g.moveTo(-40, -16); g.quadraticCurveTo(-46, -42, 0, -44); g.quadraticCurveTo(46, -42, 40, -16); g.closePath();
    g.fillStyle = vgrad(g, -44, -14, '#ffffff', '#d7e4ff'); g.fill();
    fillEll(g, '#ff5f6d', 0, -46, 8);
  } else if (id === 'pirat') {
    g.beginPath(); g.moveTo(-56, -6); g.quadraticCurveTo(-30, -14, -24, -40); g.quadraticCurveTo(0, -60, 24, -40); g.quadraticCurveTo(30, -14, 56, -6); g.quadraticCurveTo(0, 10, -56, -6); g.closePath();
    g.fillStyle = vgrad(g, -55, 0, '#3b3658', '#211d3a'); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.beginPath(); g.moveTo(-54, -6); g.quadraticCurveTo(0, 9, 54, -6); g.stroke();
    fillEll(g, '#fff', 0, -28, 10, 9); fillEll(g, '#211d3a', -4, -28, 2.6); fillEll(g, '#211d3a', 4, -28, 2.6);
  } else if (id === 'kapitan') {
    g.beginPath(); g.moveTo(-44, -20); g.quadraticCurveTo(-52, -48, 0, -50); g.quadraticCurveTo(52, -48, 44, -20); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    rr(g, -40, -24, 80, 16, 4); g.fillStyle = '#1f2a5a'; g.fill();
    g.beginPath(); g.ellipse(0, -8, 42, 10, 0, 0, Math.PI); g.fillStyle = '#141b3d'; g.fill();
    g.fillStyle = '#ffcf4d'; star5(g, 0, -24, 11); g.fill();
  } else if (id === 'carodej') {
    g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(-8, -50, 16, -92); g.quadraticCurveTo(18, -44, 36, -6); g.closePath();
    g.fillStyle = vgrad(g, -92, 0, '#8d5bff', '#4727a8'); g.fill();
    fillEll(g, '#5b35c9', 0, -4, 58, 11);
    g.fillStyle = '#ffe17a'; star5(g, 2, -34, 9); g.fill(); star5(g, 12, -62, 5); g.fill(); star5(g, -14, -16, 5); g.fill();
  } else if (id === 'koruna') {
    g.beginPath(); g.moveTo(-34, 0); g.lineTo(-40, -40); g.lineTo(-18, -20); g.lineTo(0, -50); g.lineTo(18, -20); g.lineTo(40, -40); g.lineTo(34, 0); g.closePath();
    g.fillStyle = vgrad(g, -50, 0, '#fff0a0', '#f2a52c'); g.fill();
    for (const [a, b, c] of [[-18, -9, '#ff5d73'], [0, -11, '#4fc3ff'], [18, -9, '#6be38a']] as [number, number, string][]) fillEll(g, c, a, b, 5);
  } else if (id === 'kulich') {
    g.beginPath(); g.moveTo(-42, -4); g.quadraticCurveTo(-44, -52, 0, -54); g.quadraticCurveTo(44, -52, 42, -4); g.closePath(); g.fillStyle = vgrad(g, -54, 0, '#ff8f70', '#e0485a'); g.fill();
    g.strokeStyle = '#fff3d6'; g.lineWidth = 5; for (const q of [-22, -34]) { g.beginPath(); g.moveTo(-38, q); g.quadraticCurveTo(0, q - 8, 38, q); g.stroke(); }
    rr(g, -48, -14, 96, 18, 9); g.fillStyle = '#fff3d6'; g.fill(); fillEll(g, '#fff3d6', 0, -60, 14);
  } else if (id === 'potapec') {
    g.strokeStyle = '#1e7fa8'; g.lineWidth = 10; g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(0, 4, 60, 26); g.stroke();
    for (const q of [-28, 28]) { fillEll(g, '#ffca3a', q, 18, 25, 21); fillEll(g, 'rgba(190,240,255,.95)', q, 18, 18, 14); fillEll(g, 'rgba(255,255,255,.9)', q - 6, 13, 6, 4); }
  } else if (id === 'sluchatka') {
    g.strokeStyle = '#2c2f55'; g.lineWidth = 9; g.beginPath(); g.arc(0, 34, 66, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    for (const q of [-64, 64]) { rr(g, q - 13, 18, 26, 42, 12); g.fillStyle = '#ff5f8f'; g.fill(); rr(g, q - 6, 26, 12, 26, 6); g.fillStyle = '#ffb3cb'; g.fill(); }
  }
  g.restore();
}

function neckwear(g: G, id: string | undefined, x: number, y: number, w: number) {
  if (!id || id === 'none') return;
  g.save(); g.translate(x, y);
  if (id === 'sala') {
    g.strokeStyle = '#ff5964'; g.lineWidth = 16; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-w, -4); g.quadraticCurveTo(0, 18, w, -4); g.stroke();
    g.beginPath(); g.moveTo(w * 0.4, 8); g.lineTo(w * 0.55, 44); g.stroke();
    g.strokeStyle = '#ffe0a3'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.33, 24); g.lineTo(w * 0.7, 22); g.stroke();
  } else if (id === 'motylek') {
    g.fillStyle = '#ffcf4d';
    g.beginPath(); g.moveTo(0, 6); g.lineTo(-26, -8); g.lineTo(-26, 22); g.closePath(); g.moveTo(0, 6); g.lineTo(26, -8); g.lineTo(26, 22); g.closePath(); g.fill();
    fillEll(g, '#f29b2e', 0, 7, 8);
  } else if (id === 'medaile') {
    g.strokeStyle = '#4f7cff'; g.lineWidth = 8; g.beginPath(); g.moveTo(-w * 0.8, -6); g.lineTo(0, 30); g.lineTo(w * 0.8, -6); g.stroke();
    fillEll(g, '#f2a52c', 0, 38, 18); fillEll(g, '#ffd968', 0, 38, 14); g.fillStyle = '#fff6cf'; star5(g, 0, 38, 9); g.fill();
  } else if (id === 'kompas') {
    g.strokeStyle = '#a8713f'; g.lineWidth = 6; g.beginPath(); g.moveTo(-w * 0.8, -6); g.lineTo(0, 30); g.lineTo(w * 0.8, -6); g.stroke();
    fillEll(g, '#c98b4b', 0, 38, 19); fillEll(g, '#fff8e6', 0, 38, 14);
    g.fillStyle = '#ff5964'; g.beginPath(); g.moveTo(0, 26); g.lineTo(4, 38); g.lineTo(-4, 38); g.fill();
    g.fillStyle = '#3f5fbf'; g.beginPath(); g.moveTo(0, 50); g.lineTo(4, 38); g.lineTo(-4, 38); g.fill();
  }
  g.restore();
}

/** Sedící dráček zepředu. Počátek je na zemi pod ním, při s=1 je vysoký asi 210. */
export function dragonSit(g: G, x: number, y: number, s: number, L: DragonLook, a: DragonAnim) {
  const c = DRAGON_COLORS[L.color], st = clamp(L.stage, 0, 5), t = a.t, m = a.mood ?? 'calm';
  const breath = Math.sin(t * 2.1) * 0.018, sq = (a.squash ?? 0) + breath;
  const headS = lerp(1.08, 0.94, st / 5), bodyS = lerp(0.88, 1.12, st / 5), gold = st >= 5;
  const armL = a.armL ?? a.arms ?? 0, armR = a.armR ?? a.arms ?? 0;
  g.save();
  g.translate(x, y); g.scale(s, s);
  if (a.shadow !== false) fillEll(g, 'rgba(8,10,40,.28)', 0, 2, 78 * bodyS, 13);
  if (st >= 4) glow(g, FLAMES[L.flame ?? 'zlaty'][1], 0, -100, 190, 0.22 + Math.sin(t * 2) * 0.05);
  g.rotate(a.lean ?? 0);
  g.scale(1 - sq * 0.7, 1 + sq);
  // ocas s plamínkem
  const tw = Math.sin(t * 1.7) * 9;
  const tail = [[20 * bodyS, -22], [68 * bodyS, -12], [104 * bodyS, -28 + tw * 0.4], [112 * bodyS, -66 + tw]];
  taper(g, tail, 36 * bodyS, 9); g.fillStyle = vgrad(g, -70, 0, c.main, c.dark); g.fill();
  flame(g, 112 * bodyS, -80 + tw, 9 + st * 2.4, L.flame, t);
  // křídla
  const wo = (a.wing ?? 0.35) + Math.sin(t * 1.9) * 0.07, ws = lerp(0.62, 1.18, st / 5);
  for (const q of [-1, 1]) { g.save(); g.translate(q * 34 * bodyS, -92 * bodyS); wing(g, q, wo, ws, c); g.restore(); }
  // nohy + tělo
  g.save(); g.scale(bodyS, bodyS);
  for (const [q, up] of [[-1, a.legL ?? 0], [1, a.legR ?? 0]]) {
    fillEll(g, vgrad(g, -18 - up * 34, 4 - up * 34, c.main, c.dark), q * 34, -8 - up * 34, 26, 14);
    for (let i = -1; i <= 1; i++) fillEll(g, '#fff4dc', q * 34 + i * 12, -2 - up * 34, 5, 4);
  }
  g.beginPath();
  spline(g, [[0, -118], [38, -92], [52, -46], [36, -8], [0, 0], [-36, -8], [-52, -46], [-38, -92]], true);
  g.fillStyle = rgrad(g, -14, -80, 110, light(c.main, 0.22), c.main, c.dark); g.fill();
  g.save(); g.clip();
  fillEll(g, vgrad(g, -100, 0, light(c.belly, 0.3), dark(c.belly, 0.1)), 0, -40, 32, 50);
  g.strokeStyle = rgba(mix(c.belly, '#b07b3a', 0.5), 0.35); g.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(0, -76 + i * 18, 27, 8, 0, 0.25, Math.PI - 0.25); g.stroke(); }
  g.restore();
  // ruce
  for (const [q, up] of [[-1, armL], [1, armR]]) {
    const hx = q * lerp(46, 74, up), hy = lerp(-46, -142, up);
    taper(g, [[q * 34, -82], [q * lerp(54, 64, up), lerp(-66, -108, up)], [hx, hy]], 22, 15);
    g.fillStyle = mix(c.main, c.dark, 0.25); g.fill();
    fillEll(g, mix(c.main, c.dark, 0.18), hx, hy, 11);
  }
  neckwear(g, L.neck, 0, -100 + Math.max(0, (48 * headS - 34) / bodyS - (L.neck === 'motylek' ? 1 : 9)), 34); // vždy těsně pod bradou, i když hlava roste jinak než tělo
  g.restore();
  // hlava
  g.save();
  g.translate(0, -100 * bodyS - 34); g.scale(headS, headS);
  g.rotate((a.lookX ?? 0) * 0.05 + Math.sin(t * 1.1) * 0.015);
  const lx = a.lookX ?? Math.sin(t * 0.5) * 0.3, ly = a.lookY ?? 0;
  for (const q of [-1, 1]) {
    horn(g, q * 32, -44, 16 + st * 9, q, gold);
    // blánitá ouška
    g.save(); g.translate(q * 62, -8); g.scale(q, 1); g.rotate(Math.sin(t * 2.3) * 0.05 - (m === 'sleepy' ? -0.35 : 0));
    g.beginPath(); g.moveTo(-10, -18); g.quadraticCurveTo(26, -44, 42, -30); g.quadraticCurveTo(32, -18, 38, -4); g.quadraticCurveTo(24, -4, 22, 12); g.quadraticCurveTo(8, 8, -8, 16); g.closePath();
    g.fillStyle = vgrad(g, -40, 14, c.accent, dark(c.accent, 0.22)); g.fill();
    g.strokeStyle = c.dark; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -8); g.lineTo(36, -28); g.moveTo(-6, 0); g.lineTo(32, -4); g.stroke();
    g.restore();
  }
  if (st >= 1) for (let i = -1; i <= 1; i++) {
    const h = (9 + st * 2.6) * (i ? 0.72 : 1);
    g.beginPath(); g.moveTo(i * 15 - 9, -50 + Math.abs(i) * 3); g.lineTo(i * 15 + i * 3, -54 - h); g.lineTo(i * 15 + 9, -50 + Math.abs(i) * 3); g.closePath(); g.fillStyle = gold ? '#ffd257' : c.accent; g.fill();
  }
  g.beginPath();
  spline(g, [[0, -56], [44, -42], [66, -4], [48, 34], [0, 48], [-48, 34], [-66, -4], [-44, -42]], true);
  g.fillStyle = rgrad(g, -20, -26, 104, light(c.main, 0.3), c.main, mix(c.main, c.dark, 0.7)); g.fill();
  // čumák
  const mo = clamp(a.mouth ?? 0);
  if (mo > 0.02) {
    fillEll(g, '#5a1b3d', 0, 32 + mo * 9, 20 + mo * 6, 6 + mo * 17);
    fillEll(g, '#ff7f93', 0, 40 + mo * 17, 13, 4 + mo * 6);
  }
  fillEll(g, vgrad(g, 0, 40, light(c.main, 0.42), light(c.main, 0.12)), 0, 20, 38, 21);
  for (const q of [-1, 1]) fillEll(g, c.dark, q * 12, 12, 4, 3);
  if (mo <= 0.02) {
    g.strokeStyle = '#3a2553'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
    if (m === 'oops') g.ellipse(0, 31, 8, 4, 0, Math.PI, TAU);
    else g.arc(0, m === 'happy' ? 17 : 19, m === 'happy' ? 17 : 13, 0.35, Math.PI - 0.35);
    g.stroke();
    if (st >= 1) for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(q * 13, 28); g.lineTo(q * 9, 37); g.lineTo(q * 6, 30); g.fill(); }
  }
  for (const q of [-1, 1]) {
    fillEll(g, rgba('#ff6f91', 0.28), q * 47, 14, 11, 7);
    eye(g, q * 29, -12, 17, 20, m, lx, ly, t, c.main, light(c.dark, 0.15));
  }
  if (m === 'focus') { g.strokeStyle = c.dark; g.lineWidth = 6; g.lineCap = 'round'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 16, -29); g.lineTo(q * 42, -37); g.stroke(); } }
  if (st >= 3) { g.fillStyle = FLAMES[L.flame ?? 'zlaty'][0]; star5(g, 0, -34, 5 + st, 0.4); g.fill(); }
  hat(g, L.hat, 0, L.hat === 'potapec' ? -30 : L.hat === 'sluchatka' ? -36 : -46, 1.05);
  g.restore();
  if (m === 'sleepy') {
    g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'center';
    for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; g.globalAlpha = Math.sin(p * Math.PI) * 0.8; g.font = `800 ${16 + p * 18}px "Baloo 2",sans-serif`; g.fillText('z', 58 + p * 46, -190 - p * 70); }
    g.globalAlpha = 1;
  }
  g.restore();
}

/** Letící dráček z boku (míří doprava). Vrací polohu tlamy ve scéně. */
export function dragonFly(g: G, x: number, y: number, s: number, L: DragonLook, a: DragonAnim & { tilt?: number }) {
  const c = DRAGON_COLORS[L.color], st = clamp(L.stage, 0, 5), t = a.t, m = a.mood ?? 'calm', gold = st >= 5;
  const flap = Math.sin(t * 8.5), mo = clamp(a.mouth ?? 0), k = st / 5, tilt = a.tilt ?? 0;
  g.save();
  g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  if (st >= 4) glow(g, FLAMES[L.flame ?? 'zlaty'][1], 0, 0, 190, 0.2);
  const ws = lerp(0.85, 1.5, k);
  const wingSide = (back: boolean) => {
    g.save(); g.translate(back ? 6 : -8, -20); g.scale(1, 0.25 + (flap + 1) * 0.42 * (flap > -0.2 ? 1 : 1)); if (flap < -0.35) g.scale(1, -1);
    g.scale(-ws, ws);
    g.beginPath(); g.moveTo(-14, 8); g.quadraticCurveTo(0, -66, 58, -98); g.quadraticCurveTo(66, -66, 96, -50); g.quadraticCurveTo(68, -42, 66, -16); g.quadraticCurveTo(44, -24, 30, 4); g.closePath();
    g.fillStyle = back ? dark(c.accent, 0.35) : vgrad(g, -98, 4, c.accent, dark(c.accent, 0.2)); g.fill();
    g.strokeStyle = back ? dark(c.dark, 0.3) : c.dark; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(0, -66, 58, -98); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(6, -24); g.quadraticCurveTo(40, -44, 92, -50); g.moveTo(8, -10); g.quadraticCurveTo(34, -22, 64, -17); g.stroke();
    g.restore();
  };
  wingSide(true);
  const w1 = Math.sin(t * 3.2) * 10, w2 = Math.sin(t * 3.2 - 0.9) * 16;
  taper(g, [[-34, 4], [-78, 12 + w1 * 0.5], [-116, 4 + w1], [-150, -12 + w2]], 40, 7);
  g.fillStyle = vgrad(g, -20, 30, c.main, c.dark); g.fill();
  flame(g, -158, -16 + w2, 8 + st * 2.2, L.flame, t);
  for (let i = 0; i < 4; i++) { const px = -44 + i * 22, h = 9 + st * 2.4; g.fillStyle = gold ? '#ffd257' : c.accent; g.beginPath(); g.moveTo(px - 9, -26 - i * 3); g.lineTo(px - 6, -30 - h - i * 3); g.lineTo(px + 10, -28 - i * 3); g.fill(); }
  // zadní nohy
  for (const [px, py] of [[-22, 33], [16, 34]]) { fillEll(g, c.dark, px, py + Math.sin(t * 4 + px) * 2, 15, 10, 0.4); }
  g.beginPath(); spline(g, [[-54, 0], [-20, -32], [28, -36], [56, -14], [44, 22], [6, 36], [-36, 28]], true);
  g.fillStyle = vgrad(g, -36, 38, light(c.main, 0.18), c.main, c.dark); g.fill();
  g.save(); g.clip(); fillEll(g, c.belly, 14, 34, 52, 20, -0.12); g.restore();
  wingSide(false);
  neckwear(g, L.neck, 48, 4, 20);
  // hlava
  g.save(); g.translate(70, -36); g.rotate(-0.06 + (a.lookY ?? 0) * 0.15);
  const hs = lerp(1.05, 0.95, k); g.scale(hs, hs);
  horn(g, -18, -30, 14 + st * 7, -1, gold);
  g.save(); g.translate(-32, 0); g.rotate(Math.sin(t * 5) * 0.08);
  g.beginPath(); g.moveTo(10, -14); g.quadraticCurveTo(-20, -36, -38, -22); g.quadraticCurveTo(-26, -10, -32, 2); g.quadraticCurveTo(-16, 0, -10, 14); g.quadraticCurveTo(0, 8, 10, 12); g.closePath(); g.fillStyle = c.accent; g.fill(); g.restore();
  if (mo > 0.02) { g.save(); g.translate(20, 16); g.rotate(mo * 0.45); fillEll(g, c.dark, 18, 8, 26, 11); g.restore(); fillEll(g, '#5a1b3d', 34, 14 + mo * 5, 20, 5 + mo * 9); }
  g.beginPath(); spline(g, [[-38, -4], [-22, -36], [14, -40], [38, -16], [66, -8], [68, 12], [34, 20], [-6, 32], [-32, 22]], true);
  g.fillStyle = rgrad(g, 0, -20, 74, light(c.main, 0.3), c.main, mix(c.main, c.dark, 0.6)); g.fill();
  fillEll(g, c.dark, 59, -3, 3.6, 2.8);
  if (mo <= 0.02) { g.strokeStyle = '#3a2553'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 14); g.quadraticCurveTo(40, m === 'oops' ? 8 : 20, 22, m === 'oops' ? 18 : 10); g.stroke(); }
  fillEll(g, rgba('#ff6f91', 0.28), 2, 12, 10, 6);
  eye(g, 14, -14, 15, 18, m, a.lookX ?? 0.6, a.lookY ?? 0, t, c.main, light(c.dark, 0.15));
  hat(g, L.hat, L.hat === 'potapec' ? 16 : L.hat === 'sluchatka' ? -6 : -2, L.hat === 'potapec' ? -32 : L.hat === 'sluchatka' ? -34 : -34, 0.72, -0.12);
  g.restore();
  g.restore();
  return { x: x + Math.cos(tilt) * 134 * s + Math.sin(tilt) * 24 * s, y: y - 24 * s + Math.sin(tilt) * 134 * s };
}

export function egg(g: G, x: number, y: number, s: number, col: DragonColor, crack: number, t: number) {
  const c = DRAGON_COLORS[col], w = Math.sin(t * 24) * 0.05 * crack;
  g.save(); g.translate(x, y); g.scale(s, s);
  fillEll(g, 'rgba(8,10,40,.3)', 0, 2, 62, 11);
  if (crack > 0) glow(g, '#ffd166', 0, -70, 60 + crack * 130, crack * 0.9);
  g.rotate(w);
  const shape = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(74, 0, 66, -92, 0, -150); g.bezierCurveTo(-66, -92, -74, 0, 0, 0); };
  shape(); g.fillStyle = rgrad(g, -16, -92, 130, '#fffbe8', light(c.main, 0.5), c.main); g.fill();
  g.save(); shape(); g.clip();
  g.fillStyle = rgba(c.accent, 0.75);
  for (const [a, b, r] of [[-30, -36, 13], [24, -64, 16], [-10, -104, 10], [36, -20, 10], [-42, -74, 8], [2, -18, 7]]) { ell(g, a, b, r, r * 1.15); g.fill(); }
  g.restore();
  if (crack > 0.12) {
    g.strokeStyle = '#5a3a2c'; g.lineWidth = 4; g.lineJoin = 'round'; g.lineCap = 'round';
    const pts = [[-46, -62], [-28, -78], [-14, -60], [4, -82], [20, -62], [34, -80], [48, -64]];
    const n = Math.max(2, Math.ceil(clamp((crack - 0.1) / 0.8) * pts.length));
    g.beginPath(); pts.slice(0, n).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke();
  }
  g.restore();
}
