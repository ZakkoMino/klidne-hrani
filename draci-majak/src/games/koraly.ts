import { S, pick, rand, shuffle } from '../core/engine';
import { G, blit, clamp, dist, ell, fillEll, glow, lerp, rgba, rr, spline, sprite, vgrad } from '../core/gfx';
import { levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { dragonSit } from '../art/dragon';
import { HUES, Hue, SPECIES, Species, creature } from '../art/creatures';
import { h1 } from '../art/world';
import { Mini, RunCfg, hand, yes } from './base';

interface Kind { sp: Species; hue: Hue; pat: boolean }
interface Fish extends Kind { x: number; y: number; bx: number; by: number; target: number; found: number; wrong: number; ph: number; flip: boolean }
const same = (a: Kind, b: Kind) => a.sp === b.sp && a.hue === b.hue && a.pat === b.pat;
/** Korálová zahrada – výběrová pozornost: najít všechny hledané tvory mezi podobnými. */
export class Koraly extends Mini {
  id = 'koraly' as const; mood = 'more' as const; p; round = 0; goals: Kind[] = []; fish: Fish[] = []; rt0 = 0; left = 0; size = 110; phase: 'play' | 'end' | 'wait' = 'wait'; bub: { x: number; y: number; r: number; v: number }[] = []; happy = 0; peek = 0; wrongs = 0; last = 0; enter = 0;
  constructor(cfg: RunCfg) { super(cfg); this.p = levels.koraly(cfg.eff); for (let i = 0; i < 22; i++) this.bub.push({ x: rand(0, S.W), y: rand(0, 800), r: rand(3, 11), v: rand(20, 60) }); this.goals = [{ sp: 'zelva', hue: 'zelená', pat: false }]; if (cfg.first) this.hint = { x: -900, y: 0 }; if (this.p.gull) this.gullEvery = 19; }
  brief() { return this.p.hide ? 'Prohlédni si, koho hledáme, a dobře si ho zapamatuj. Obrázek se schová! Pak najdi všechny.' : this.p.kinds > 1 ? 'Nahoře vidíš, koho hledáme. Najdi všechny! Hledej po řádcích, jako když čteš.' : 'Nahoře vidíš, koho hledáme. Najdi všechny stejné a ťukni na ně. Hledej pomalu, řádek po řádku.'; }
  briefArt(g: G, t: number) {
    const a: Kind = { sp: 'zelva', hue: 'zelená', pat: false }; rr(g, -330, -70, 170, 170, 34); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); creature(g, a.sp, a.hue, -245, 15, 120, { frame: t * 5 });
    [['zelva', 'zelená'], ['ryba', 'zelená'], ['zelva', 'růžová'], ['zelva', 'zelená'], ['krab', 'oranž'], ['ryba', 'růžová']].forEach(([s, h], i) => { const x = -70 + (i % 3) * 150, y = -50 + ((i / 3) | 0) * 130; creature(g, s as Species, h as Hue, x, y, 104); if (i === 0 || i === 3) yes(g, x + 44, y - 40, 17, true); });
    const k = (t * 0.6) % 2; hand(g, -70 + (k > 1 ? 0 : 0), k > 1 ? 80 : -50, t);
  }
  progress() { return (this.round + (this.fish.length ? this.fish.filter(f => f.found && f.target >= 0).length / this.p.targets : 0)) / this.p.rounds; }
  begin() { this.newRound(); }
  newRound() {
    const p = this.p; this.goals = []; this.wrongs = 0;
    while (this.goals.length < Math.min(p.kinds, p.targets)) { const k: Kind = { sp: pick(SPECIES), hue: pick(Object.keys(HUES) as Hue[]), pat: p.similar > 1 && Math.random() < 0.5 }; if (!this.goals.some(q => q.sp === k.sp || q.hue === k.hue)) this.goals.push(k); }
    const all: { k: Kind; target: number }[] = []; for (let i = 0; i < p.targets; i++) all.push({ k: this.goals[i % this.goals.length], target: i % this.goals.length });
    const hues = Object.keys(HUES) as Hue[]; let guard = 0;
    while (all.length < p.set && guard++ < 900) {
      const b = pick(this.goals), r = Math.random(); let k: Kind;
      if (!p.similar) k = { sp: pick(SPECIES), hue: pick(hues), pat: false };
      else if (p.similar > 1 && r < 0.3) k = { ...b, pat: !b.pat }; else if (r < 0.62) k = { sp: b.sp, hue: pick(hues), pat: b.pat }; else if (r < 0.9) k = { sp: pick(SPECIES), hue: b.hue, pat: b.pat }; else k = { sp: pick(SPECIES), hue: pick(hues), pat: false };
      if (this.goals.some(q => same(q, k) || (!p.similar && (q.sp === k.sp || q.hue === k.hue)))) continue; all.push({ k, target: -1 });
    }
    const W = S.W, x0 = 70, y0 = 196, w = W - 140, h = 520, cols = Math.ceil(Math.sqrt((all.length * w) / h)), rows = Math.ceil(all.length / cols), cw = w / cols, chh = h / rows; this.size = Math.min(132, Math.min(cw, chh) * 0.86);
    const cells = shuffle([...Array(cols * rows)].map((_, i) => i)); shuffle(all);
    this.fish = all.map((a, i) => { const c = cells[i], x = x0 + ((c % cols) + 0.5) * cw + rand(-1, 1) * Math.max(0, (cw - this.size) * 0.4), y = y0 + (((c / cols) | 0) + 0.5) * chh + rand(-1, 1) * Math.max(0, (chh - this.size) * 0.4); return { ...a.k, target: a.target, x, y, bx: x, by: y, found: 0, wrong: 0, ph: rand(0, 6), flip: Math.random() < 0.5 }; });
    this.left = p.time + (p.hide ? 3 : 0); this.rt0 = this.t; this.last = this.t; this.phase = 'play'; this.peek = p.hide ? 3 : 0; this.enter = 0; sfx.whoosh();
  }
  hidden() { return this.p.hide && this.peek <= 0; }
  tap(x: number, y: number) {
    if (this.phase !== 'play') return; if (Math.abs(x - S.W / 2) < 200 && y > 80 && y < 190 && this.hidden()) { this.peek = 1.8; sfx.tap(); return; }
    const f = this.fish.filter(q => !q.found && dist(q.x, q.y, x, y) < Math.max(62, this.size * 0.62)).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!f) { this.gullTap(x, y); return; }
    if (f.target >= 0) { f.found = 0.01; this.hit(this.t - this.last, f.x, f.y); this.last = this.t; buzz(12); if (!this.fish.some(q => q.target >= 0 && !q.found)) this.endRound(true); }
    else { f.wrong = 1; this.wrongs++; this.fa(f.x, f.y); buzz(45); }
  }
  endRound(all: boolean) {
    this.phase = 'end'; for (let i = 0; i < Math.max(0, 3 - this.wrongs); i++) this.cr(); if (all) { this.happy = 1.3; this.clock.after(0.25, () => sfx.star(1)); } else this.fish.filter(f => f.target >= 0 && !f.found).forEach(() => this.miss());
    this.clock.after(all ? 1.25 : 2.6, () => { this.round++; this.fish = []; if (this.round >= this.p.rounds) this.over = true; else { this.newRound(); if (this.p.hide && this.round === 1) say('Zapamatuj si je!'); } });
  }
  step(dt: number) {
    this.happy = Math.max(0, this.happy - dt); this.peek = Math.max(0, this.peek - dt); this.enter = Math.min(1, this.enter + dt * 1.6); for (const b of this.bub) { b.y -= b.v * dt; b.x += Math.sin(this.t + b.r) * 8 * dt; if (b.y < -20) { b.y = 820; b.x = rand(0, S.W); } }
    for (const f of this.fish) { const d = this.p.drift; f.x = f.bx + Math.sin(this.t * 0.7 + f.ph) * d; f.y = f.by + Math.cos(this.t * 0.9 + f.ph * 1.7) * d * 0.6 + Math.sin(this.t * 2 + f.ph) * 2.5; if (f.found) f.found = Math.min(1, f.found + dt * 1.9); f.wrong = Math.max(0, f.wrong - dt * 1.8); }
    if (this.phase === 'play') { this.left -= dt; if (this.left <= 0) { sfx.soft(); this.endRound(false); } }
    if (this.hint) { const f = this.fish.find(q => q.target >= 0 && !q.found); this.hint = f ? { x: f.x, y: f.y } : { x: -500, y: 0 }; }
  }
  render(g: G) {
    const W = S.W, t = this.t;
    blit(g, sprite(`reef${W}`, W, 800, q => {
      q.translate(-W / 2, -400); q.fillStyle = vgrad(q, 0, 800, '#58d6e0', '#2aa3cf', '#1a6fb0', '#184f8c'); q.fillRect(0, 0, W, 800);
      q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = W * (0.08 + i * 0.18); q.fillStyle = vgrad(q, 0, 640, 'rgba(255,255,255,.2)', 'rgba(255,255,255,0)'); q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 70, 0); q.lineTo(x + 200 - i * 20, 640); q.lineTo(x + 20 - i * 20, 640); q.fill(); } q.globalCompositeOperation = 'source-over';
      q.fillStyle = vgrad(q, 690, 800, '#f3dca4', '#cfa873'); q.beginPath(); q.moveTo(0, 800); spline(q, [[0, 742], [W * 0.25, 762], [W * 0.5, 744], [W * 0.75, 764], [W, 736]]); q.lineTo(W, 800); q.lineTo(0, 800); q.fill();
      const co = ['#ff7f8f', '#ff9f68', '#c58bff', '#ff8cc6', '#58d0a4']; for (let i = 0; i < 15; i++) { const x = h1(i + 2) * W, hh = 34 + h1(i) * 66, side = x < W * 0.22 || x > W * 0.78 ? 1.6 : 0.6; q.strokeStyle = co[i % 5]; q.lineWidth = 13 * side; q.lineCap = 'round'; q.globalAlpha = 0.9; const y = 772; q.beginPath(); q.moveTo(x, y); q.lineTo(x, y - hh * side); q.moveTo(x, y - hh * 0.4 * side); q.quadraticCurveTo(x + 26 * side, y - hh * 0.5 * side, x + 24 * side, y - hh * 0.9 * side); q.moveTo(x, y - hh * 0.25 * side); q.quadraticCurveTo(x - 24 * side, y - hh * 0.35 * side, x - 24 * side, y - hh * 0.75 * side); q.stroke(); } q.globalAlpha = 1;
    }), W / 2, 400);
    for (const b of this.bub) { ell(g, b.x, b.y, b.r); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; g.stroke(); }
    const px = W / 2, py = 136;
    for (const f of this.fish) {
      const k = clamp(this.enter * 1.5 - h1(f.ph) * 0.4); if (f.found) { const q = f.found, sz = this.size * (1 + Math.sin(clamp(q * 2) * Math.PI) * 0.25) * lerp(1, 0.4, clamp((q - 0.4) / 0.6)); creature(g, f.sp, f.hue, lerp(f.x, px, clamp((q - 0.35) / 0.65)), lerp(f.y, py, clamp((q - 0.35) / 0.65)), sz, { stripes: f.pat, alpha: q > 0.9 ? 0 : 1, frame: t * 6 }); continue; }
      if (this.phase === 'end' && f.target >= 0) { g.strokeStyle = '#ffe28a'; g.lineWidth = 6; ell(g, f.x, f.y, this.size * 0.58 + Math.sin(t * 6) * 3); g.stroke(); glow(g, '#ffe28a', f.x, f.y, this.size * 0.9, 0.5); }
      creature(g, f.sp, f.hue, f.x, f.y, this.size * (0.6 + 0.4 * k), { stripes: f.pat, flip: f.flip && !f.pat, frame: t * 5 + f.ph, rot: Math.sin(t * 34) * f.wrong * 0.18, alpha: k * (this.phase === 'end' && f.target < 0 ? 0.35 : 1) });
    }
    // koho hledáme
    const n = this.goals.length, w = 60 + n * 104; rr(g, px - w / 2, 80, w, 106, 34); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); g.lineWidth = 7; g.strokeStyle = rgba('#0f4f86', 0.25); g.stroke();
    const kk = clamp(this.left / this.p.time); g.save(); rr(g, px - w / 2, 80, w, 106, 34); g.setLineDash([(2 * (w + 106) - 60) * kk, 9999]); g.strokeStyle = kk > 0.3 ? '#2fc4b2' : '#ffb347'; g.stroke(); g.restore();
    this.goals.forEach((k, i) => { const x = px + (i - (n - 1) / 2) * 104, tot = this.fish.filter(f => f.target === i).length, got = this.fish.filter(f => f.target === i && f.found).length; if (this.hidden()) { fillEll(g, '#dce8f5', x, 128, 36); g.fillStyle = '#6f86b5'; g.font = '800 42px "Baloo 2"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, 132); } else creature(g, k.sp, k.hue, x, 126, 78, { stripes: k.pat, frame: t * 5 }); for (let q = 0; q < tot; q++) fillEll(g, q < got ? '#2fc48d' : '#c9d6ea', x + (q - (tot - 1) / 2) * 16, 174, 5.5); });
    dragonSit(g, 84, 814, 0.52, { ...this.cfg.look, hat: this.cfg.look.hat && this.cfg.look.hat !== 'none' ? this.cfg.look.hat : 'potapec' }, { t, mood: this.happy > 0 ? 'happy' : 'calm', arms: this.happy > 0 ? 1 : 0.1, shadow: false, lookX: 0.6, lookY: -0.6 });
    this.drawGull(g); this.fx.draw(g); if (this.hint) hand(g, this.hint.x, this.hint.y, t); 
  }
}
