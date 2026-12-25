// Malý kreslicí základ nad Canvas 2D. Všechny souřadnice jsou v jednotkách scény (výška 800).
export type G = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const outBack = (t: number) => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const outCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

const mixMemo = new Map<string, string>();
const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Smíchá dvě hex barvy. */
export function mix(a: string, b: string, t: number): string {
  const k = a + b + t.toFixed(3);
  let v = mixMemo.get(k);
  if (!v) {
    const A = rgb(a), B = rgb(b);
    v = '#' + A.map((x, i) => Math.round(lerp(x, B[i], t)).toString(16).padStart(2, '0')).join('');
    if (mixMemo.size > 4000) mixMemo.clear();
    mixMemo.set(k, v);
  }
  return v;
}
export const light = (h: string, t: number) => mix(h, '#ffffff', t);
export const dark = (h: string, t: number) => mix(h, '#0b1030', t);
export function rgba(h: string, a: number): string {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
}

export function ell(g: G, x: number, y: number, rx: number, ry = rx, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
}
export function fillEll(g: G, c: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, rot = 0) {
  ell(g, x, y, rx, ry, rot);
  g.fillStyle = c;
  g.fill();
}
export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}
export function vgrad(g: G, y0: number, y1: number, ...c: string[]) {
  const l = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((s, i) => l.addColorStop(c.length === 1 ? 0 : i / (c.length - 1), s));
  return l;
}
export function rgrad(g: G, x: number, y: number, r: number, ...c: string[]) {
  const l = g.createRadialGradient(x, y, 0, x, y, Math.max(0.01, r));
  c.forEach((s, i) => l.addColorStop(c.length === 1 ? 0 : i / (c.length - 1), s));
  return l;
}
/** Hladká křivka přes body. */
export function spline(g: G, p: number[][], close = false) {
  const n = p.length;
  const at = (i: number) => (close ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (close) g.closePath();
}
/** Zužující se tvar (ocas, chapadlo) podél bodů. */
export function taper(g: G, p: number[][], w0: number, w1: number) {
  const L: number[][] = [], R: number[][] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    const w = lerp(w0, w1, i / (p.length - 1)) / 2;
    L.push([p[i][0] + nx * w, p[i][1] + ny * w]);
    R.unshift([p[i][0] - nx * w, p[i][1] - ny * w]);
  }
  g.beginPath();
  spline(g, L);
  const s = R[0];
  g.lineTo(s[0], s[1]);
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  g.closePath();
}

// --- cache předkreslených obrázků -------------------------------------------------
let pixelScale = 1;
const sprites = new Map<string, HTMLCanvasElement>();
export function setPixelScale(s: number) {
  if (Math.abs(s - pixelScale) > 0.001) { pixelScale = s; sprites.clear(); }
}
export const getPixelScale = () => pixelScale;
/** Velké kulisy předchozí obrazovky uvolníme, ať hra běží i na tabletech s malou pamětí. */
export function dropLarge() { for (const [k, c] of sprites) if (c.width * c.height > 500000) { c.width = c.height = 1; sprites.delete(k); } }
/** Předkreslí obrázek w×h; `draw` má počátek uprostřed. */
export function sprite(key: string, w: number, h: number, draw: (g: G) => void): HTMLCanvasElement {
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 260) sprites.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil(w * pixelScale);
    c.height = Math.ceil(h * pixelScale);
    const g = c.getContext('2d')!;
    g.scale(pixelScale, pixelScale);
    g.translate(w / 2, h / 2);
    draw(g);
    sprites.set(key, c);
  }
  return c;
}
export function blit(g: G, c: HTMLCanvasElement, x: number, y: number, s = 1, rot = 0, alpha = 1, sx = 1) {
  const w = c.width / pixelScale, h = c.height / pixelScale;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(s * sx, s);
  if (alpha < 1) g.globalAlpha *= Math.max(0, alpha);
  g.drawImage(c, -w / 2, -h / 2, w, h);
  g.restore();
}
/** Měkká záře. */
export function glow(g: G, color: string, x: number, y: number, r: number, a = 1) {
  const c = sprite('glow' + color, 128, 128, q => {
    q.fillStyle = rgrad(q, 0, 0, 64, rgba(color, 0.9), rgba(color, 0.36), rgba(color, 0.1), rgba(color, 0));
    q.fillRect(-64, -64, 128, 128);
  });
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha *= clamp(a);
  g.drawImage(c, x - r, y - r, r * 2, r * 2);
  g.restore();
}
export function star5(g: G, x: number, y: number, r: number, inner = 0.5, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5, q = i % 2 ? r * inner : r;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}
export function text(g: G, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', weight = 800) {
  g.font = `${weight} ${size}px "Baloo 2", system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(s, x, y);
}

// --- částice -----------------------------------------------------------------------
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; grav: number; kind: 0 | 1 | 2; rot: number; vr: number }
export class Particles {
  list: P[] = [];
  burst(x: number, y: number, n: number, colors: string[], o: { speed?: number; r?: number; life?: number; grav?: number; kind?: 0 | 1 | 2; up?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (o.speed ?? 220) * (0.35 + Math.random() * 0.75);
      const life = (o.life ?? 0.8) * (0.6 + Math.random() * 0.6);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 0), life, max: life, r: (o.r ?? 8) * (0.5 + Math.random() * 0.8),
        c: colors[(Math.random() * colors.length) | 0], grav: o.grav ?? 260, kind: o.kind ?? 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8 });
    }
    if (this.list.length > 260) this.list.splice(0, this.list.length - 260);
  }
  update(dt: number) {
    for (const p of this.list) {
      p.life -= dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.4 * dt; p.rot += p.vr * dt;
    }
    this.list = this.list.filter(p => p.life > 0);
  }
  draw(g: G) {
    for (const p of this.list) {
      const k = clamp(p.life / p.max);
      g.globalAlpha = Math.min(1, k * 1.8);
      g.fillStyle = p.c;
      if (p.kind === 0) { ell(g, p.x, p.y, p.r * (0.4 + k * 0.6)); g.fill(); }
      else if (p.kind === 1) { star5(g, p.x, p.y, p.r * 1.4, 0.48, p.rot); g.fill(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); g.restore(); }
    }
    g.globalAlpha = 1;
  }
}
