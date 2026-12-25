import { Clock, S, rand } from '../core/engine';
import { G, Particles, TAU, clamp, ell, fillEll, glow, lerp, light, rgba, rr, star5, text } from '../core/gfx';
import { Ev, GameId, State } from '../core/logic';
import { Mood, musicFocus, sfx } from '../core/audio';
import { say } from '../core/voice';
import { gull } from '../art/creatures';
import { DragonLook, flame } from '../art/dragon';

export interface RunCfg { level: number; eff: number; storm?: boolean; first: boolean; look: DragonLook; st: State; practice?: boolean }
export abstract class Mini {
  clock = new Clock(); fx = new Particles(); ev: Ev[] = []; t = 0; over = false; lastLapse = 0; combo = 0; shake = 0;
  /** Zobrazená nápověda rukou, dokud dítě poprvé nesplní úkol. */
  hint: { x: number; y: number; dx?: number } | null = null;
  abstract readonly id: GameId; abstract readonly mood: Mood;
  gullEvery = 0; private gullAt = 0; protected g0: { x: number; y: number; dir: number; t: number; scream: number; hit: boolean } | null = null;
  constructor(public cfg: RunCfg) {}
  /** Mluvené zadání – krátké, bez čtení. */
  abstract brief(): string;
  /** Obrázkové zadání do karty 720×300 (počátek uprostřed). */
  abstract briefArt(g: G, t: number): void;
  abstract progress(): number;
  abstract step(dt: number): void;
  abstract render(g: G): void;
  begin() {}
  tap(_x: number, _y: number, _id: number) {}
  drag(_x: number, _y: number, _id: number) {}
  release(_x: number, _y: number, _id: number) {}
  end() {}
  hit(rt?: number, x?: number, y?: number) {
    this.ev.push({ t: this.t, k: 'hit', rt }); this.combo++; this.hint = null; sfx.good(this.combo - 1);
    if (x != null && y != null) this.fx.burst(x, y, 14, ['#fff3b8', '#ffd166', '#ffffff'], { kind: 1, speed: 240, r: 8 });
  }
  miss() { this.ev.push({ t: this.t, k: 'miss' }); this.lapse(); }
  fa(x?: number, y?: number) { this.ev.push({ t: this.t, k: 'fa' }); this.lapse(); sfx.soft(); if (x != null && y != null) this.fx.burst(x, y, 8, ['#8b93c9', '#c0c6ec'], { speed: 120, r: 10, grav: -40 }); }
  cr() { this.ev.push({ t: this.t, k: 'cr' }); }
  private lapse() { this.lastLapse = this.t; this.combo = 0; }
  streak() { return this.t - this.lastLapse; }
  update(dt: number) {
    this.t += dt; this.clock.tick(dt); this.fx.update(dt); this.shake = Math.max(0, this.shake - dt * 3); this.updGull(dt); this.step(dt);
    musicFocus(clamp(0.2 + this.streak() / 50));
  }
  // ---- racek Rušil
  private updGull(dt: number) {
    if (this.gullEvery && !this.g0) { if (!this.gullAt) this.gullAt = this.t + this.gullEvery * rand(0.5, 0.9); if (this.t > this.gullAt && this.progress() < 0.9) { const dir = Math.random() < 0.5 ? 1 : -1; this.g0 = { x: dir > 0 ? -90 : S.W + 90, y: rand(170, 420), dir, t: 0, scream: 0, hit: false }; if (!this.cfg.st.seen.rusil) { this.cfg.st.seen.rusil = true; say('To je racek Rušil. Chce tě vyrušit. Nevšímej si ho a hraj dál!'); } } }
    const b = this.g0; if (!b) return;
    b.t += dt; b.x += b.dir * (b.hit ? 620 : 210) * dt; b.y += Math.sin(b.t * 2.4) * 42 * dt - (b.hit ? 200 * dt : 0);
    const p = b.scream; b.scream = clamp(Math.sin(b.t * 2.2) * 2 - 0.9); if (p <= 0 && b.scream > 0 && !b.hit) sfx.rustle();
    if (b.x < -130 || b.x > S.W + 130) { this.g0 = null; this.gullAt = this.t + this.gullEvery * rand(0.7, 1.3); }
  }
  /** true = ťuknutí patřilo rackovi (nechalo se vyrušit). */
  gullTap(x: number, y: number, kind: 'fa' | 'miss' = 'fa') { const b = this.g0; if (!b || b.hit || Math.hypot(b.x - x, b.y - y) > 80) return false; b.hit = true; if (kind === 'fa') this.fa(x, y); else { this.miss(); sfx.soft(); } return true; }
  drawGull(g: G) { if (this.g0) gull(g, this.g0.x, this.g0.y, 1.15, this.g0.t, this.g0.scream, this.g0.dir < 0); }
}

export function hand(g: G, x: number, y: number, t: number, dx = 0) {
  const p = (t * 0.8) % 1, press = Math.sin(clamp(p * 2) * Math.PI), mx = dx ? lerp(0, dx, clamp((p - 0.2) / 0.6)) : 0;
  g.save(); g.translate(x + mx + 8, y + 12 + (1 - press) * 16); g.rotate(-0.35);
  if (!dx) { g.strokeStyle = rgba('#ffffff', 0.7 * (1 - p)); g.lineWidth = 5; ell(g, -8, -12, 20 + p * 46); g.stroke(); }
  g.fillStyle = '#fff'; g.strokeStyle = '#39406e'; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(-9, -8, 18, 54, 9); g.roundRect(-9, 26, 52, 46, 18); g.stroke(); g.fill();
  g.strokeStyle = 'rgba(57,64,110,.35)'; g.lineWidth = 3; g.beginPath(); for (const q of [12, 23]) { g.moveTo(q, 32); g.lineTo(q, 48); } g.stroke(); g.restore();
}
export function yes(g: G, x: number, y: number, r: number, ok: boolean) {
  fillEll(g, ok ? '#2fc48d' : '#f0566a', x, y, r); g.strokeStyle = '#fff'; g.lineWidth = r * 0.28; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (ok) { g.moveTo(x - r * 0.42, y + r * 0.04); g.lineTo(x - r * 0.1, y + r * 0.36); g.lineTo(x + r * 0.46, y - r * 0.32); } else { g.moveTo(x - r * 0.34, y - r * 0.34); g.lineTo(x + r * 0.34, y + r * 0.34); g.moveTo(x + r * 0.34, y - r * 0.34); g.lineTo(x - r * 0.34, y + r * 0.34); }
  g.stroke();
}
export function hud(g: G, m: Mini, best: number, look: DragonLook, level: number) {
  const W = S.W, w = Math.min(520, W * 0.42), x0 = W / 2 - w / 2, y = 44, p = clamp(m.progress());
  rr(g, x0 - 34, y - 26, w + 68, 52, 26); g.fillStyle = 'rgba(9,14,48,.5)'; g.fill();
  rr(g, x0, y - 7, w, 14, 7); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill();
  if (p > 0.01) { rr(g, x0, y - 7, w * p, 14, 7); const l = g.createLinearGradient(x0, 0, x0 + w, 0); l.addColorStop(0, '#5fe0c5'); l.addColorStop(1, '#ffd166'); g.fillStyle = l; g.fill(); }
  const bx = x0 + w * p, by = y - 4 + Math.sin(S.t * 3) * 1.5;
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx, by - 24); g.lineTo(bx + 15, by - 4); g.lineTo(bx, by - 4); g.fill(); g.fillStyle = '#ff7a59'; g.beginPath(); g.moveTo(bx - 17, by); g.lineTo(bx + 19, by); g.lineTo(bx + 11, by + 13); g.lineTo(bx - 11, by + 13); g.fill();
  g.fillStyle = p >= 1 ? '#ffd166' : 'rgba(255,255,255,.75)'; star5(g, x0 + w + 4, y, 13); g.fill();
  // plamen soustředění: roste, dokud nic neuteče; prstenec = cesta k osobnímu rekordu
  const s = m.streak(), fx = W - 62, fy = 58, k = clamp(s / 60), goal = Math.max(best, 15), f = clamp(s / goal), rec = s > goal;
  fillEll(g, 'rgba(9,14,48,.5)', fx, fy, 45);
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.16)'; ell(g, fx, fy, 39); g.stroke();
  g.strokeStyle = rec ? '#ffd166' : light('#ff9d5c', 0.1); g.beginPath(); g.arc(fx, fy, 39, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, f)); g.stroke();
  if (rec) glow(g, '#ffd166', fx, fy, 80, 0.5 + Math.sin(S.t * 3) * 0.15);
  flame(g, fx, fy + 10, 10 + k * 11, look.flame, S.t);
  rr(g, 104, 18, 108, 52, 26); g.fillStyle = 'rgba(9,14,48,.5)'; g.fill(); g.fillStyle = '#ffd166'; star5(g, 134, 43, 14); g.fill(); text(g, String(level), 178, 47, 32, '#fff');
}
