import { S, pick, rand } from '../core/engine';
import { G, clamp, dist, ell, fillEll, glow, lerp, rgba } from '../core/gfx';
import { levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { FLAMES, dragonFly, flame } from '../art/dragon';
import { Hue, Species, creature } from '../art/creatures';
import { clouds, crystal, sea, sky } from '../art/world';
import { Mini, RunCfg, hand, yes } from './base';

interface Ob { y: number; x: number; born: number; dur: number; kind: 'led' | 'pritel'; change: boolean; changed: number; state: 'fly' | 'done'; st: number; sp: Species; hue: Hue; seed: number; hitAt: number; ok: boolean; wob: number }
const FR: [Species, Hue][] = [['ryba', 'oranž'], ['jezura', 'zlatá'], ['ryba', 'růžová'], ['medúza' as Species, 'korál']].map(([a, b]) => [a === ('medúza' as Species) ? 'meduza' : a, b]) as [Species, Hue][];
/** Dračí let – brzda: rychle reagovat na led, ale zastavit prst, když letí kamarád nebo když se led promění. */
export class Let extends Mini {
  id = 'let' as const; mood = 'let' as const; p; obs: Ob[] = []; next = 1; dy = 420; ty = 420; mouth = 0; oops = 0; shots: { x: number; y: number; o: Ob; k: number; sx: number; sy: number }[] = []; n = 0; run = 0;
  constructor(cfg: RunCfg) { super(cfg); this.p = levels.let(cfg.eff); this.gullEvery = this.p.gull; if (cfg.first) this.hint = { x: -900, y: 0 }; }
  brief() { return this.p.change ? 'Ťukej na led a dráček ho rozpustí. Kamarády v bublině nech letět. A pozor: led se může změnit v kamaráda! Pak se zastav.' : 'Ťukni na ledový krystal a dráček ho rozpustí ohněm. Kamarády v bublině nech v klidu proletět!'; }
  briefArt(g: G, t: number) {
    const ch = this.p.change > 0, xs = ch ? [-240, 0, 230] : [-150, 160];
    crystal(g, xs[0], 40, 70, '#7fdcff', 0.4, t); hand(g, xs[0] + 6, 30, t); yes(g, xs[0] + 74, -64, 24, true);
    this.bubble(g, xs[1], 30, 62, 'ryba', 'oranž', t, false); yes(g, xs[1] + 74, -64, 24, false);
    if (ch) { const k = (t * 0.7) % 2; if (k < 1) crystal(g, xs[2], 40, 70, '#7fdcff', 0.4, t); else { this.bubble(g, xs[2], 30, 62, 'jezura', 'zlatá', t, false); g.strokeStyle = rgba('#ffd166', 2 - k); g.lineWidth = 7; ell(g, xs[2], 30, 62 + (k - 1) * 50); g.stroke(); yes(g, xs[2] + 74, -64, 24, false); } }
  }
  progress() { return this.t / this.p.dur; }
  bubble(g: G, x: number, y: number, r: number, sp: Species, hue: Hue, t: number, icy: boolean, startled = 0) {
    creature(g, sp, hue, x, y + Math.sin(t * 4) * 3, r * 1.5, { flip: true, frame: t * 6, rot: startled * Math.sin(t * 30) * 0.4 });
    ell(g, x, y, r); g.fillStyle = icy ? 'rgba(127,220,255,.34)' : 'rgba(255,255,255,.14)'; g.fill(); g.strokeStyle = icy ? 'rgba(170,236,255,.95)' : 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.stroke();
    fillEll(g, 'rgba(255,255,255,.8)', x - r * 0.42, y - r * 0.48, r * 0.17, r * 0.1, -0.7);
  }
  tap(x: number, y: number) {
    const o = this.obs.filter(q => q.state === 'fly' && dist(q.x, q.y, x, y) < 100).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0];
    if (!o) { if (this.gullTap(x, y)) return; this.fx.burst(x, y, 4, ['#ffffff'], { speed: 60, r: 5, grav: 0, life: 0.4 }); return; }
    this.ty = clamp(o.y + 20, 190, 640);
    if (o.kind === 'led') { o.state = 'done'; o.ok = true; o.st = 0; o.hitAt = 0.16; this.mouth = 1; sfx.fire(); this.shots.push({ x: 0, y: 0, o, k: 0, sx: 300, sy: this.dy - 20 }); this.hit(this.t - o.born); this.combo > 4 && buzz(12); }
    else { o.state = 'done'; o.ok = false; o.st = 0; this.fa(o.x, o.y); this.oops = 1; buzz(60); if (!this.cfg.st.seen.pritel) { this.cfg.st.seen.pritel = true; say('Tohle je kamarád. Toho necháme letět.'); } }
  }
  step(dt: number) {
    const p = this.p, W = S.W; this.dy += (this.ty + Math.sin(this.t * 1.4) * 10 - this.dy) * Math.min(1, dt * 6); this.mouth = Math.max(0, this.mouth - dt * 3.4); this.oops = Math.max(0, this.oops - dt * 1.5);
    if (this.t > this.next && this.t < p.dur - p.travel * 0.8) {
      this.next = this.t + p.gap * rand(0.82, 1.22); this.n++;
      const last = this.obs[this.obs.length - 1]; let y = rand(200, 640); for (let i = 0; i < 8 && last && Math.abs(last.y - y) < 120; i++) y = rand(200, 640);
      const r = Math.random(), fr = this.n > 2 && this.run < 2 && r < p.friends, ch = !fr && this.n > 3 && r < p.friends + p.change; this.run = fr || ch ? this.run + 1 : 0;
      const [sp, hue] = pick(FR); this.obs.push({ x: W + 90, y, born: this.t, dur: p.travel * rand(0.9, 1.1), kind: fr ? 'pritel' : 'led', change: ch, changed: 0, state: 'fly', st: 0, sp, hue, seed: this.n, hitAt: 0, ok: false, wob: rand(0, 6) });
    }
    for (const o of this.obs) {
      o.st += dt; const k = (this.t - o.born) / o.dur;
      if (o.state === 'fly') {
        o.x = lerp(W + 90, 250, k); o.y += Math.sin(this.t * 2 + o.wob) * 16 * dt;
        if (o.change && !o.changed && k > p.changeAt) { o.changed = this.t; o.kind = 'pritel'; sfx.turn(); }
        if (k >= 1) { o.state = 'done'; o.st = 0; if (o.kind === 'led') { o.ok = false; this.miss(); this.oops = 0.8; sfx.ice(); this.fx.burst(280, this.dy, 12, ['#bff2ff', '#ffffff'], { speed: 200 }); } else { o.ok = true; this.cr(); } }
      } else if (o.kind === 'pritel') o.x -= 330 * dt;
    }
    for (const s of this.shots) { s.k += dt / 0.17; s.x = lerp(s.sx, s.o.x, clamp(s.k)); s.y = lerp(s.sy, s.o.y, clamp(s.k)); if (s.k >= 1) { sfx.ice(); this.fx.burst(s.o.x, s.o.y, 18, ['#bff2ff', '#7fdcff', '#ffffff'], { speed: 320 }); this.fx.burst(s.o.x, s.o.y, 6, ['#ffd166'], { kind: 1, speed: 160, up: 80 }); s.o.st = 9; } }
    this.shots = this.shots.filter(s => s.k < 1); this.obs = this.obs.filter(o => o.state === 'fly' || (o.kind === 'pritel' ? o.x > -120 : o.st < 0.5));
    if (this.hint) { const o = this.obs.find(q => q.state === 'fly' && q.kind === 'led' && q.x < W - 160); this.hint = { x: o?.x ?? -500, y: o?.y ?? 0 }; }
    if (this.t >= p.dur && !this.obs.some(o => o.state === 'fly')) this.over = true;
  }
  render(g: G) {
    const W = S.W, t = this.t; sky(g, W, 800, 'zapad', t, 600); clouds(g, W, 'zapad', -t * 7 + 4000, 90, 440, 7, 0.5); sea(g, W, 800, 'zapad', t * 1.6, 600, 1);
    for (const o of this.obs) {
      if (o.kind === 'led') { if (o.state === 'fly' || o.st < 0.2) { glow(g, '#7fdcff', o.x, o.y, 100, 0.5); g.save(); g.translate(o.x, o.y); g.rotate(Math.sin(t * 1.5 + o.wob) * 0.14); crystal(g, 0, 14, 66, '#7fdcff', 0.35, t, o.seed); g.restore(); } }
      else { const c = o.changed ? clamp((t - o.changed) * 2.5) : 1; this.bubble(g, o.x, o.y, 60, o.sp, o.hue, t + o.wob, this.p.alike && !o.changed, o.state === 'done' && !o.ok ? clamp(1 - o.st) : 0); if (c < 1) { g.strokeStyle = rgba('#ffd166', 1 - c); g.lineWidth = 9; ell(g, o.x, o.y, 60 + c * 70); g.stroke(); } if (o.state === 'done' && o.ok && o.st < 0.9) { g.globalAlpha = 1 - o.st / 0.9; fillEll(g, '#ff7fa8', o.x - 10, o.y - 76 - o.st * 40, 11); fillEll(g, '#ff7fa8', o.x + 8, o.y - 76 - o.st * 40, 11); g.beginPath(); g.moveTo(o.x - 20, o.y - 72 - o.st * 40); g.lineTo(o.x + 18, o.y - 72 - o.st * 40); g.lineTo(o.x - 1, o.y - 50 - o.st * 40); g.fill(); g.globalAlpha = 1; } }
    }
    dragonFly(g, 190, this.dy, 0.98, this.cfg.look, { t, mouth: this.mouth, mood: this.oops > 0.1 ? 'oops' : 'calm', tilt: clamp((this.ty - this.dy) / 500, -0.35, 0.35), lookY: clamp((this.ty - this.dy) / 160, -1, 1) });
    for (const s of this.shots) { const c = FLAMES[this.cfg.look.flame ?? 'zlaty']; glow(g, c[1], s.x, s.y, 90, 0.9); g.save(); g.translate(s.x, s.y); g.rotate(Math.PI / 2 + Math.atan2(s.o.y - s.sy, s.o.x - s.sx) + Math.PI); flame(g, 0, 0, 24, this.cfg.look.flame, t * 2); g.restore(); }
    this.drawGull(g); this.fx.draw(g); if (this.hint) hand(g, this.hint.x, this.hint.y, t);
  }
}
