import { G, TAU, blit, clamp, dark, ell, fillEll, glow, lerp, light, mix, rgba, rgrad, rr, spline, sprite, star5, vgrad } from '../core/gfx';

/** Deterministický šum, aby kulisy neblikaly. */
export const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export interface SkyPal { sky: string[]; sea: string[]; star: number; moon?: 'full' | 'sun' | null; hill: string; cloud: string }
export const PAL: Record<string, SkyPal> = {
  noc: { sky: ['#0a1238', '#1d2a6b', '#4a4f9e', '#8a6db3'], sea: ['#2c3f86', '#15225a', '#0a1238'], star: 1, moon: 'full', hill: '#1a2558', cloud: '#5b63ae' },
  zapad: { sky: ['#3a2a78', '#9a4d9c', '#ff8578', '#ffd08a'], sea: ['#c8629a', '#6b3f93', '#352768'], star: 0.35, moon: 'sun', hill: '#5b3a86', cloud: '#ffc1a8' },
  svit: { sky: ['#7fa6d9', '#b9cdea', '#f6d8d6', '#ffeccb'], sea: ['#a9cfe0', '#6aa5c4', '#3f7aa3'], star: 0, moon: 'sun', hill: '#7d9dc4', cloud: '#ffffff' },
  den: { sky: ['#3c8fe0', '#7cc4f2', '#c9ecf7', '#fdf3d3'], sea: ['#54c3d6', '#2590b8', '#14618f'], star: 0, moon: 'sun', hill: '#4b9ec0', cloud: '#ffffff' },
};

export function sky(g: G, W: number, H: number, key: string, t: number, horizon: number) {
  const p = PAL[key];
  blit(g, sprite(`sky:${key}:${W | 0}:${horizon | 0}`, W, horizon + 4, q => {
    q.translate(-W / 2, -(horizon + 4) / 2);
    q.fillStyle = vgrad(q, 0, horizon, ...p.sky); q.fillRect(0, 0, W, horizon + 4);
    for (let i = 0; i < 90 * p.star; i++) { q.globalAlpha = 0.25 + h1(i + 3) * 0.6; fillEll(q, '#fff', h1(i) * W, h1(i + 200) * horizon * 0.82, 0.8 + h1(i + 9) * 1.7); }
    q.globalAlpha = 1;
    if (p.moon === 'full') {
      const mx = W * 0.8, my = horizon * 0.26;
      q.fillStyle = rgrad(q, mx, my, 210, 'rgba(255,244,210,.5)', 'rgba(255,240,200,.12)', 'rgba(255,240,200,0)'); q.fillRect(mx - 210, my - 210, 420, 420);
      fillEll(q, rgrad(q, mx - 12, my - 14, 70, '#fffdf0', '#ffeebc', '#f1cf8d'), mx, my, 46);
      for (const [a, b, r] of [[-14, 8, 9], [16, -12, 7], [10, 18, 5], [-20, -16, 5]]) fillEll(q, 'rgba(214,176,110,.35)', mx + a, my + b, r);
    } else if (p.moon === 'sun') {
      const mx = W * 0.72, my = horizon * 0.74;
      q.fillStyle = rgrad(q, mx, my, 300, 'rgba(255,246,206,.85)', 'rgba(255,226,160,.25)', 'rgba(255,226,160,0)'); q.fillRect(mx - 300, my - 300, 600, 600);
      fillEll(q, '#fff8dc', mx, my, 48);
    }
  }), W / 2, (horizon + 4) / 2);
  if (p.star) for (let i = 0; i < 9 * p.star; i++) {
    const a = 0.5 + 0.5 * Math.sin(t * (0.6 + h1(i + 40)) + i * 2); g.globalAlpha = a * 0.9; g.fillStyle = '#fff';
    star5(g, h1(i + 70) * W, h1(i + 90) * horizon * 0.6, 3.5 + h1(i) * 3.5, 0.28); g.fill();
  }
  g.globalAlpha = 1;
}
export function cloud(g: G, x: number, y: number, s: number, color: string, a: number) {
  const c = sprite('cloud' + color, 260, 120, q => { q.fillStyle = vgrad(q, -50, 50, light(color, 0.3), color); q.beginPath(); for (const [a1, b, r] of [[-70, 18, 32], [-30, -4, 44], [24, -8, 48], [72, 16, 34]]) { q.moveTo(a1 + r, b); q.arc(a1, b, r, 0, TAU); } q.roundRect(-104, 14, 210, 38, 19); q.fill(); });
  blit(g, c, x, y, s, 0, a);
}
export function clouds(g: G, W: number, key: string, t: number, y0: number, span: number, n = 5, a = 0.35) {
  for (let i = 0; i < n; i++) { const s = 0.6 + h1(i + 5) * 0.9, w = W + 400; cloud(g, ((h1(i + 31) * w + t * (5 + i * 2.4)) % w) - 200, y0 + h1(i + 17) * span, s, PAL[key].cloud, a * (0.5 + h1(i) * 0.5)); }
}
export function sea(g: G, W: number, H: number, key: string, t: number, y0: number, calm = 1) {
  const p = PAL[key];
  g.fillStyle = vgrad(g, y0, H, ...p.sea); g.fillRect(0, y0, W, H - y0);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), y = lerp(y0 + 8, H - 20, k * k * 0.85 + k * 0.15), amp = (1.5 + k * 9) * calm, len = 60 + k * 170;
    g.fillStyle = rgba(mix(p.sea[0], '#ffffff', 0.35 - k * 0.2), 0.1 + k * 0.05);
    g.beginPath(); g.moveTo(-10, H);
    for (let x = -10; x <= W + 40; x += 34) g.lineTo(x, y + Math.sin(x / len + t * (0.5 + k * 0.5) + i * 1.7) * amp + Math.sin(x / (len * 0.43) - t * 0.7 + i) * amp * 0.4);
    g.lineTo(W + 40, H); g.closePath(); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const k = h1(i + 500), y = y0 + 12 + k * k * (H - y0 - 30), x = (h1(i + 300) * (W + 100) + Math.sin(t * 0.3 + i) * 14) % (W + 100) - 50, w = 10 + k * 46;
    g.strokeStyle = `rgba(255,255,255,${0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1))})`; g.lineWidth = 1.5 + k * 2.6; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - 3 - k * 5, x + w / 2, y); g.stroke();
  }
}

export const PAINTS: Record<string, [string, string]> = { cervena: ['#ff5f5f', '#fff6ea'], modra: ['#3f7bf0', '#f2f8ff'], zelena: ['#2fb583', '#f6fff0'], fialova: ['#8e62ea', '#fff2ff'], duhova: ['#ff6b6b', '#fff6ea'], zlata: ['#f2a52c', '#fff7d9'] };
/** Maják. Počátek je u paty, při s=1 je vysoký asi 330. */
export function lighthouse(g: G, x: number, y: number, s: number, paint: string, lit: number, t: number, flameColor = '#ffd166') {
  const [a, b] = PAINTS[paint] ?? PAINTS.cervena;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-58, 0); g.lineTo(-34, -240); g.lineTo(34, -240); g.lineTo(58, 0); g.closePath(); g.fillStyle = b; g.fill();
  g.save(); g.clip();
  const rain = ['#ff6b6b', '#ffb347', '#ffe066', '#5fd38d', '#4d8dff'];
  for (let i = 0; i < 5; i++) if (paint === 'duhova' || i % 2 === 0) { g.fillStyle = paint === 'duhova' ? rain[i] : a; g.fillRect(-70, -48 * (i + 1), 140, 48.5); }
  const sh = g.createLinearGradient(-58, 0, 58, 0); sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(20,16,70,.42)'); g.fillStyle = sh; g.fillRect(-70, -260, 140, 270);
  g.restore();
  for (const yy of [-168, -96]) { rr(g, -10, yy, 20, 28, 10); g.fillStyle = '#2a2a5e'; g.fill(); rr(g, -7, yy + 3, 14, 22, 7); g.fillStyle = lit > 0.05 ? mix('#3d437f', '#ffd98a', clamp(lit)) : '#3d437f'; g.fill(); }
  rr(g, -18, -44, 36, 46, 18); g.fillStyle = '#6b3f2a'; g.fill(); rr(g, -14, -40, 28, 42, 14); g.fillStyle = '#94593a'; g.fill(); fillEll(g, '#ffd166', 7, -18, 3);
  rr(g, -50, -252, 100, 14, 6); g.fillStyle = '#39406e'; g.fill();
  g.strokeStyle = '#39406e'; g.lineWidth = 3.5; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(i * 15, -252); g.lineTo(i * 15, -272); } g.moveTo(-47, -272); g.lineTo(47, -272); g.stroke();
  rr(g, -28, -306, 56, 54, 6); g.fillStyle = lit > 0.02 ? mix('#33407c', '#fff0b8', clamp(lit * 0.9)) : '#33407c'; g.fill();
  if (lit > 0.02) { glow(g, flameColor, 0, -280, 60 + lit * 130 + Math.sin(t * 6) * 5, clamp(lit) * 0.95); fillEll(g, '#fffdf0', 0, -280, 10 + lit * 7 + Math.sin(t * 9)); }
  g.strokeStyle = '#39406e'; g.lineWidth = 4; g.beginPath(); for (const q of [-28, -9, 9, 28]) { g.moveTo(q, -306); g.lineTo(q, -252); } g.stroke();
  g.beginPath(); g.moveTo(-38, -304); g.quadraticCurveTo(-24, -346, 0, -350); g.quadraticCurveTo(24, -346, 38, -304); g.closePath(); g.fillStyle = vgrad(g, -350, -304, light(a, 0.18), dark(a, 0.25)); g.fill();
  fillEll(g, '#ffd166', 0, -354, 6);
  g.restore();
}
export function beam(g: G, x: number, y: number, ang: number, len: number, spread: number, color: string, a: number) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(ang);
  const l = g.createLinearGradient(0, 0, len, 0); l.addColorStop(0, rgba(color, 0.34 * a)); l.addColorStop(0.5, rgba(color, 0.15 * a)); l.addColorStop(1, rgba(color, 0));
  g.fillStyle = l; for (const k of [1, 0.55]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(len, -Math.tan(spread * k) * len); g.lineTo(len, Math.tan(spread * k) * len); g.closePath(); g.fill(); }
  g.restore();
}
export function rockIsland(g: G, x: number, y: number, w: number, hh: number, grass = '#4fb98a', rock = '#54508a') {
  g.save(); g.translate(x, y);
  g.beginPath(); spline(g, [[-w * 0.56, 10], [-w * 0.46, -hh * 0.3], [-w * 0.3, -hh * 0.62], [-w * 0.05, -hh * 0.78], [w * 0.22, -hh * 0.7], [w * 0.42, -hh * 0.36], [w * 0.56, 10], [w * 0.2, 26], [-w * 0.24, 26]], true);
  g.fillStyle = vgrad(g, -hh, 24, light(rock, 0.18), rock, dark(rock, 0.45)); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(12,14,50,.22)'; for (let i = 0; i < 6; i++) { const px = lerp(-w * 0.42, w * 0.44, i / 5); g.beginPath(); g.moveTo(px, -hh * 0.4); g.lineTo(px + w * 0.07, 24); g.lineTo(px - w * 0.03, 24); g.fill(); } g.restore();
  g.beginPath(); spline(g, [[-w * 0.4, -hh * 0.42], [-w * 0.28, -hh * 0.74], [0, -hh * 0.96], [w * 0.25, -hh * 0.82], [w * 0.39, -hh * 0.45], [w * 0.26, -hh * 0.5], [w * 0.12, -hh * 0.4], [-w * 0.04, -hh * 0.52], [-w * 0.2, -hh * 0.4], [-w * 0.3, -hh * 0.5]], true);
  g.fillStyle = vgrad(g, -hh, -hh * 0.35, light(grass, 0.28), grass, dark(grass, 0.25)); g.fill();
  g.restore();
}
export function palm(g: G, x: number, y: number, s: number, t: number, leaf = '#3dbb7e') {
  g.save(); g.translate(x, y); g.scale(s, s); const w = Math.sin(t) * 3;
  g.strokeStyle = '#8b5a3c'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -46, 18 + w, -86); g.stroke();
  for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.02 + i * 0.19) + w * 0.01; g.save(); g.translate(18 + w, -88); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -20, 62, 8); g.quadraticCurveTo(30, 2, 0, 0); g.fillStyle = i % 2 ? leaf : dark(leaf, 0.2); g.fill(); g.restore(); }
  fillEll(g, '#6b4128', 12 + w, -84, 6); fillEll(g, '#6b4128', 24 + w, -82, 6); g.restore();
}

/** Loďka. pirate = černé plachty a fialová lucerna, jinak přátelská s jantarovou. */
export function ship(g: G, x: number, y: number, s: number, o: { pirate?: boolean; t: number; lamp?: number; hue?: string; happy?: number; alpha?: number; flip?: boolean; dim?: number }) {
  const t = o.t; g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s); g.rotate(Math.sin(t * 1.5) * 0.045); g.globalAlpha *= o.alpha ?? 1;
  const sail = o.pirate ? '#2c2547' : '#fffaf0', hull = o.pirate ? '#3c2a4d' : '#b3693f', trim = o.pirate ? '#8d5bff' : o.hue ?? '#ff6b6b';
  g.strokeStyle = o.pirate ? '#1c1630' : '#7a4529'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -122); g.stroke();
  const bill = Math.sin(t * 2) * 4;
  g.beginPath(); g.moveTo(5, -116); g.quadraticCurveTo(62 + bill, -84, 54, -28); g.lineTo(5, -28); g.closePath(); g.fillStyle = vgrad(g, -116, -28, sail, dark(sail, 0.14)); g.fill();
  g.beginPath(); g.moveTo(-5, -104); g.quadraticCurveTo(-44 - bill * 0.6, -74, -42, -28); g.lineTo(-5, -28); g.closePath(); g.fill();
  if (o.pirate) { fillEll(g, '#efe9ff', 27, -64, 12, 11); fillEll(g, '#2c2547', 23, -65, 3.2); fillEll(g, '#2c2547', 31, -65, 3.2); rr(g, 22, -56, 10, 7, 2); g.fillStyle = '#efe9ff'; g.fill(); }
  else { g.fillStyle = trim; g.beginPath(); g.moveTo(27, -52); g.bezierCurveTo(8, -66, 16, -82, 27, -72); g.bezierCurveTo(38, -82, 46, -66, 27, -52); g.fill(); }
  g.fillStyle = trim; g.beginPath(); g.moveTo(0, -122); g.quadraticCurveTo(18, -132 + bill, 34, -120 + bill); g.quadraticCurveTo(18, -116, 0, -106); g.fill();
  g.beginPath(); g.moveTo(-60, -22); g.quadraticCurveTo(0, -12, 68, -28); g.quadraticCurveTo(54, 14, 34, 16); g.lineTo(-36, 16); g.quadraticCurveTo(-54, 10, -60, -22); g.closePath(); g.fillStyle = vgrad(g, -28, 16, light(hull, 0.18), hull, dark(hull, 0.35)); g.fill();
  g.strokeStyle = trim; g.lineWidth = 5; g.beginPath(); g.moveTo(-57, -14); g.quadraticCurveTo(0, -4, 64, -20); g.stroke();
  for (const q of [-24, 0, 24]) fillEll(g, o.pirate ? '#7a5cff' : '#ffe2a3', q, 4, 4.5);
  g.restore();
  const lamp = o.lamp ?? 0;
  if (lamp > 0) { const lx = x + (o.flip ? 1 : -1) * 46 * s, ly = y - 34 * s, c = o.pirate ? '#b26bff' : '#ffc14d'; glow(g, c, lx, ly, 48 * s, lamp); fillEll(g, light(c, 0.5), lx, ly, 6.5 * s); }
  if (o.happy) { g.globalAlpha = o.happy; g.fillStyle = '#ffd966'; star5(g, x, y - 150 * s, 16 * s); g.fill(); g.globalAlpha = 1; }
}
export function crystal(g: G, x: number, y: number, r: number, color: string, lit: number, t: number, seed = 0) {
  if (lit > 0.01) glow(g, color, x, y - r * 0.3, r * (1.9 + lit * 0.7), lit * 0.95);
  g.save(); g.translate(x, y); g.scale(r / 60, r / 60);
  const top = mix(color, '#ffffff', 0.35 + lit * 0.5), mid = mix(dark(color, 0.32), color, 0.3 + lit * 0.7), low = mix(dark(color, 0.62), color, lit * 0.6);
  const shard = (dx: number, hh: number, w: number, rot: number) => { g.save(); g.translate(dx, 34); g.rotate(rot); g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.95, -hh * 0.66); g.lineTo(0, -hh); g.lineTo(w * 0.95, -hh * 0.66); g.lineTo(w, 0); g.closePath(); g.fillStyle = vgrad(g, -hh, 0, top, mid, low); g.fill(); g.beginPath(); g.moveTo(-w * 0.2, 0); g.lineTo(-w * 0.28, -hh * 0.62); g.lineTo(0, -hh); g.lineTo(w * 0.95, -hh * 0.66); g.lineTo(w, 0); g.closePath(); g.fillStyle = 'rgba(10,10,60,.16)'; g.fill(); g.strokeStyle = `rgba(255,255,255,${0.25 + lit * 0.5})`; g.lineWidth = 2; g.beginPath(); g.moveTo(-w * 0.28, -hh * 0.62); g.lineTo(0, -hh); g.stroke(); g.restore(); };
  shard(-28, 58, 14, -0.38); shard(28, 64, 15, 0.36); shard(0, 98 + (seed % 3) * 5, 22, Math.sin(seed) * 0.05);
  g.restore();
}
export function pearl(g: G, x: number, y: number, r: number) { fillEll(g, rgrad(g, x - r * 0.3, y - r * 0.35, r * 1.5, '#ffffff', '#ffe9f3', '#c9a6d8'), x, y, r); fillEll(g, 'rgba(255,255,255,.95)', x - r * 0.32, y - r * 0.36, r * 0.24); }
export function chest(g: G, x: number, y: number, s: number, color: string, open: number) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (open > 0.05) glow(g, '#ffd166', 0, -50, 100, open);
  g.save(); g.translate(0, -48); g.rotate(-open * 0.22); g.translate(0, -open * 22); g.beginPath(); g.moveTo(-72, 0); g.quadraticCurveTo(-72, -46, 0, -48); g.quadraticCurveTo(72, -46, 72, 0); g.closePath(); g.fillStyle = vgrad(g, -48, 0, light(color, 0.22), color); g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.stroke(); g.restore();
  rr(g, -72, -48, 144, 62, 10); g.fillStyle = vgrad(g, -48, 14, color, dark(color, 0.35)); g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.stroke();
  for (const q of [-46, 46]) { g.beginPath(); g.moveTo(q, -48); g.lineTo(q, 14); g.stroke(); }
  rr(g, -13, -44, 26, 28, 7); g.fillStyle = '#ffd166'; g.fill(); fillEll(g, '#7a4b20', 0, -32, 4.5);
  g.restore();
}
export function fogBank(g: G, x: number, y: number, w: number, h: number, a: number, t: number, seed = 1) {
  if (a <= 0.01) return;
  const c = sprite('fog', 300, 160, q => { for (const [a1, b, r] of [[-80, 14, 62], [-30, -8, 70], [36, -4, 74], [88, 16, 56], [0, 26, 66]]) { q.fillStyle = rgrad(q, a1, b, r, 'rgba(196,208,240,.6)', 'rgba(190,203,238,.3)', 'rgba(190,203,238,0)'); q.fillRect(-150, -80, 300, 160); } });
  for (let i = 0; i < 6; i++) blit(g, c, x + (h1(seed * 9 + i) - 0.5) * w + Math.sin(t * 0.25 + i + seed) * 14, y + (h1(seed * 5 + i + 3) - 0.5) * h, (w / 260) * (0.8 + h1(i + seed) * 0.5), 0, Math.min(1, a * 1.25));
}
export function vignette(g: G, W: number, H: number, a: number) {
  blit(g, sprite(`vig${W | 0}`, W, H, q => { const l = q.createRadialGradient(0, 0, H * 0.45, 0, 0, W * 0.68); l.addColorStop(0, 'rgba(5,7,30,0)'); l.addColorStop(1, 'rgba(5,7,30,.9)'); q.fillStyle = l; q.fillRect(-W / 2, -H / 2, W, H); }), W / 2, H / 2, 1, 0, a);
}
export { ell };
