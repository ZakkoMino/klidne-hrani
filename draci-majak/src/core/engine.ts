import { G, clamp, dropLarge, setPixelScale } from './gfx';

export interface Scene { update(dt: number): void; draw(g: G): void; down?(x: number, y: number, id: number): void; move?(x: number, y: number, id: number): void; up?(x: number, y: number, id: number): void; dispose?(): void }
/** Rozměry scény: výška je vždy 800 jednotek, šířka podle poměru stran tabletu. */
export const S = { W: 1280, H: 800, scale: 1, ox: 0, oy: 0, t: 0, speed: 1, running: true, quality: 1 };
let canvas: HTMLCanvasElement, g: G, scene: Scene | null = null, last = 0;
const ui = () => document.getElementById('ui')!;

export function resize() {
  const iw = window.innerWidth, ih = window.innerHeight, asp = iw / ih;
  S.W = Math.round(clamp(800 * asp, 1066, 1800)); S.scale = Math.min(iw / S.W, ih / 800);
  S.ox = (iw - S.W * S.scale) / 2; S.oy = (ih - 800 * S.scale) / 2;
  // Strop počtu pixelů drží plynulost i na levnějších tabletech s jemným displejem.
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = iw * ih * dpr * dpr; if (px > 2.6e6) dpr *= Math.sqrt(2.6e6 / px);
  dpr *= S.quality;
  canvas.width = Math.round(iw * dpr); canvas.height = Math.round(ih * dpr);
  canvas.style.width = iw + 'px'; canvas.style.height = ih + 'px';
  setPixelScale(S.scale * dpr);
  g.setTransform(S.scale * dpr, 0, 0, S.scale * dpr, S.ox * dpr, S.oy * dpr);
  const u = ui(); u.style.width = S.W + 'px'; u.style.height = '800px'; u.style.transform = `translate(${S.ox}px,${S.oy}px) scale(${S.scale})`;
}
export function setScene(s: Scene) { scene?.dispose?.(); dropLarge(); scene = s; }
export const getScene = () => scene;

/** Na slabém tabletu ubere rozlišení kresby (texty a tlačítka zůstanou ostré), aby hra neběžela trhaně ani zpomaleně. */
let fSum = 0, fN = 0, slowRuns = 0, before = 0, drops = 0, fixed = false;
function adapt(raw: number) {
  if (fixed) return;
  if (raw <= 0 || raw > 0.4 || document.hidden) { fSum = fN = 0; return; } // návrat z pozadí není pomalost
  fSum += raw; if (++fN < 24 || fSum < 1.2) return;
  const avg = fSum / fN; fSum = fN = 0;
  if (avg <= 1 / 40) { slowRuns = 0; return; }
  if (++slowRuns < 2) return; // jedno zadrhnutí při načítání nestačí
  if (drops === 2 && avg > before * 0.88) { S.quality = 1; fixed = true; resize(); return; } // brzdí displej (např. úsporných 30 Hz), ne kreslení
  if (S.quality <= 0.45) { fixed = true; return; }
  if (!drops++) before = avg;
  S.quality = Math.max(0.45, S.quality * 0.82); slowRuns = 1; resize();
}
export function start(c: HTMLCanvasElement) {
  canvas = c; g = c.getContext('2d', { alpha: false })!;
  resize(); window.addEventListener('resize', resize);
  const pos = (e: PointerEvent): [number, number] => [(e.clientX - S.ox) / S.scale, (e.clientY - S.oy) / S.scale];
  c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* nevadí */ } if (S.running) scene?.down?.(...pos(e), e.pointerId); });
  c.addEventListener('pointermove', e => { if (S.running) scene?.move?.(...pos(e), e.pointerId); });
  const up = (e: PointerEvent) => scene?.up?.(...pos(e), e.pointerId);
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  document.addEventListener('contextmenu', e => e.preventDefault());
  const frame = (now: number) => {
    const raw = (now - last) / 1000 || 0, dt = Math.min(0.05, raw); last = now; adapt(raw);
    if (scene) {
      if (S.running) for (let i = 0; i < S.speed; i++) { S.t += dt; scene.update(dt); }
      g.save(); g.beginPath(); g.rect(0, 0, S.W, 800); g.clip(); scene.draw(g); g.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
/** Časovač scény – respektuje pauzu, na rozdíl od setTimeout. */
export class Clock {
  t = 0; private q: { at: number; f: () => void }[] = [];
  after(s: number, f: () => void) { this.q.push({ at: this.t + s, f }); }
  tick(dt: number) { this.t += dt; const due = this.q.filter(x => x.at <= this.t); if (due.length) { this.q = this.q.filter(x => x.at > this.t); due.sort((a, b) => a.at - b.at).forEach(x => x.f()); } }
  clear() { this.q = []; }
}
// ---- DOM pomocníci -----------------------------------------------------------
export function el(tag: string, cls = '', html = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
export function btn(cls: string, html: string, f: () => void, label = ''): HTMLButtonElement {
  const b = el('button', cls, html) as HTMLButtonElement; b.type = 'button'; if (label) b.setAttribute('aria-label', label);
  let lock = 0; b.addEventListener('click', () => { const n = performance.now(); if (n - lock < 280) return; lock = n; tapSound(); f(); }); return b;
}
let tapSound = () => {}; export const onTap = (f: () => void) => { tapSound = f; };
export function show(...e: HTMLElement[]) { ui().replaceChildren(...e); }
export function add(e: HTMLElement) { ui().append(e); return e; }
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
export function shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
