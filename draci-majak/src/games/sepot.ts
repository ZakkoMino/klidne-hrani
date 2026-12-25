import { S, pick } from '../core/engine';
import { G, ell, fillEll, glow, lerp, rgba, taper, blit, sprite } from '../core/gfx';
import { ListenMode, levels } from '../core/logic';
import { Snd, forceSfx, listen, sfx, waves } from '../core/audio';
import { buzz } from '../core/voice';
import { dragonSit } from '../art/dragon';
import { Mini, RunCfg, hand, yes } from './base';
import { clouds, sea, sky, vignette } from '../art/world';

/** Obrázek zvuku – jen do zadání, při hře se dívat nemusí. */
export function sndIcon(g: G, k: Snd, x: number, y: number, r: number, t = 0) {
  g.save(); g.translate(x, y); g.scale(r / 50, r / 50); fillEll(g, 'rgba(255,255,255,.95)', 0, 0, 50);
  const bellI = (c: string, s: number) => { g.save(); g.scale(s, s); g.rotate(Math.sin(t * 8) * 0.12); g.fillStyle = c; g.beginPath(); g.moveTo(-26, 18); g.quadraticCurveTo(-18, 8, -17, -8); g.quadraticCurveTo(-14, -28, 0, -28); g.quadraticCurveTo(14, -28, 17, -8); g.quadraticCurveTo(18, 8, 26, 18); g.closePath(); g.fill(); fillEll(g, '#a8603a', 0, 23, 6); g.restore(); };
  if (k === 'zvon') bellI('#ffb52e', 1); else if (k === 'vysoky') { bellI('#4db8ff', 0.72); g.fillStyle = '#2f6fd0'; g.beginPath(); g.moveTo(28, -34); g.lineTo(40, -16); g.lineTo(16, -16); g.fill(); } else if (k === 'hluboky') { bellI('#8e62ea', 1.05); g.fillStyle = '#5a35b8'; g.beginPath(); g.moveTo(30, 40); g.lineTo(42, 22); g.lineTo(18, 22); g.fill(); }
  else if (k === 'buben') { g.fillStyle = '#ff6b6b'; g.fillRect(-24, -8, 48, 28); fillEll(g, '#d9484f', 0, 20, 24, 9); fillEll(g, '#fff0cf', 0, -8, 24, 10); g.strokeStyle = '#a8603a'; g.lineWidth = 5; g.beginPath(); g.moveTo(8, -12); g.lineTo(28, -34); g.stroke(); }
  else if (k === 'velryba') { g.fillStyle = '#4d8dff'; g.beginPath(); g.moveTo(-34, 2); g.bezierCurveTo(-20, -24, 32, -30, 34, 4); g.bezierCurveTo(32, 26, -16, 26, -34, 2); g.fill(); taper(g, [[-28, 4], [-38, -8], [-42, -22]], 12, 3); g.fill(); fillEll(g, '#fff', 18, -4, 5); fillEll(g, '#231b45', 19, -4, 3); }
  else if (k === 'racek') { g.strokeStyle = '#6b7aa8'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-32, -6); g.quadraticCurveTo(-16, -24, 0, 2); g.quadraticCurveTo(16, -24, 32, -6); g.stroke(); fillEll(g, '#ff9a3c', 0, 8, 6); }
  else if (k === 'zaba') { fillEll(g, '#5fd38d', 0, 8, 30, 22); for (const q of [-15, 15]) { fillEll(g, '#5fd38d', q, -12, 12); fillEll(g, '#fff', q, -13, 7); fillEll(g, '#231b45', q, -13, 4); } g.strokeStyle = '#1f7a4c'; g.lineWidth = 4; g.beginPath(); g.arc(0, 6, 14, 0.3, 2.8); g.stroke(); }
  else { fillEll(g, '#a8713f', 0, 2, 27, 31); for (const q of [-11, 11]) { fillEll(g, '#fff', q, -8, 11); fillEll(g, '#231b45', q, -8, 5.5); } g.fillStyle = '#ffb52e'; g.beginPath(); g.moveTo(-5, 1); g.lineTo(5, 1); g.lineTo(0, 11); g.fill(); }
  g.restore();
}
interface Cue { k: Snd; at: number; target: boolean; state: 0 | 1 | 2; }
/** Šepot moře – sluchová pozornost s očima v dálce. Nejblíž tomu, co dítě dělá ve škole: poslouchat a zareagovat včas. */
export class Sepot extends Mini {
  id = 'sepot' as const; mood = 'ticho' as const; p; cues: Cue[] = []; idx = 0; rip: { x: number; y: number; k: number; ok: boolean }[] = []; dim = 0; target: Snd = 'zvon'; prime: Snd = 'velryba'; total = 0; ok = 0;
  constructor(cfg: RunCfg) { super(cfg); this.p = levels.sepot(cfg.eff); this.plan(); if (cfg.first) this.hint = null; }
  private plan() {
    const p = this.p, m: ListenMode = p.mode, n = Math.round(p.dur / p.gap), oth: Snd[] = (['velryba', 'buben', 'zaba', 'sova'] as Snd[]).slice(0, p.kinds); let at = 1.6; let prev: Snd | null = null;
    if (m === 'vyska') this.target = 'vysoky';
    for (let i = 0; i < n; i++) {
      let k: Snd, target = false; const r = Math.random(), lt = this.cues.slice(-2).filter(c => c.target).length, force = i > 1 && this.cues.slice(-5).every(c => !c.target);
      if (m === 'najdi') { target = (r < 0.42 && lt < 2) || force; k = target ? 'zvon' : pick(oth); }
      else if (m === 'vyska') { target = (r < 0.42 && lt < 2) || force; k = target ? 'vysoky' : r > 0.86 && p.kinds > 2 ? pick(['buben', 'sova'] as Snd[]) : 'hluboky'; }
      else if (m === 'po') { if (prev === 'velryba') { target = r < 0.68; k = target ? 'zvon' : pick(oth.filter(q => q !== 'velryba')); } else k = force || r < 0.46 ? 'velryba' : r < 0.7 ? 'zvon' : pick(oth); target = prev === 'velryba' && k === 'zvon'; }
      else { target = !!prev && ((r < 0.34 && lt < 1) || force); k = target ? prev! : pick(([...oth, 'zvon'] as Snd[]).filter(q => q !== prev)); }
      this.cues.push({ k, at, target, state: 0 }); prev = k; at += p.gap * (0.9 + Math.random() * 0.25);
    }
    this.total = at + 0.4;
  }
  brief() { return { najdi: 'Teď si oči odpočinou. Dívej se z okna do dálky a poslouchej. Když uslyšíš zvon, ťukni kamkoli na tablet.', vyska: 'Dívej se z okna do dálky a poslouchej. Ťukni jen na vysoký zvonek. Na hluboký ne!', po: 'Dívej se do dálky a poslouchej. Na zvon ťukni, jen když před ním zazpívala velryba.', stejny: 'Dívej se do dálky a poslouchej. Ťukni, když uslyšíš dvakrát za sebou stejný zvuk.' }[this.p.mode]; }
  /** Ukázka zvuků po zadání, aby dítě vědělo, na co čeká. */
  samples(): Snd[] { return { najdi: ['zvon'], vyska: ['vysoky', 'hluboky'], po: ['velryba', 'zvon'], stejny: ['buben', 'buben'] }[this.p.mode] as Snd[]; }
  briefArt(g: G, t: number) {
    const m = this.p.mode, row = (x: number, ks: Snd[], ok: boolean) => { ks.forEach((k, i) => sndIcon(g, k, x + (i - (ks.length - 1) / 2) * 104, 10, 46, t)); yes(g, x, 92, 22, ok); if (ok) hand(g, x + 46, 84, t); };
    if (m === 'najdi') { row(-170, ['zvon'], true); row(160, ['velryba', 'buben'], false); } else if (m === 'vyska') { row(-170, ['vysoky'], true); row(170, ['hluboky'], false); } else if (m === 'po') { row(-180, ['velryba', 'zvon'], true); row(180, ['buben', 'zvon'], false); } else { row(-180, ['buben', 'buben'], true); row(180, ['buben', 'zvon'], false); }
  }
  begin() { forceSfx(true); waves(this.p.waves); }
  end() { forceSfx(false); waves(0); }
  progress() { return this.t / this.total; }
  tap(x: number, y: number) {
    const c = this.cues[this.idx - 1]; const live = c && c.state === 0 && this.t - c.at > 0.12;
    if (live && c.target) { c.state = 1; this.ok++; this.ev.push({ t: this.t, k: 'hit', rt: this.t - c.at }); this.combo++; this.rip.push({ x, y, k: 0, ok: true }); buzz(25); sfx.coin(); }
    else if (live) { c.state = 2; this.fa(); this.rip.push({ x, y, k: 0, ok: false }); buzz(70); } else this.rip.push({ x, y, k: 0.4, ok: true });
  }
  close(c: Cue) { if (c.state === 0) { c.state = 2; if (c.target) { this.miss(); buzz(40); } else this.cr(); } }
  step(dt: number) {
    this.dim = Math.min(1, this.dim + dt / 6); for (const r of this.rip) r.k += dt * 0.9; this.rip = this.rip.filter(r => r.k < 1);
    const n = this.cues[this.idx]; if (n && this.t >= n.at) { if (this.idx) this.close(this.cues[this.idx - 1]); listen[n.k](); this.idx++; } else if (!n && this.t >= this.total) { this.close(this.cues[this.cues.length - 1]); this.over = true; }
  }
  render(g: G) {
    const W = S.W, t = this.t; sky(g, W, 800, 'svit', t, 430); clouds(g, W, 'svit', t * 0.6, 60, 280, 6, 0.8); sea(g, W, 800, 'svit', t * 0.5, 430, 0.6);
    g.fillStyle = `rgba(18,24,66,${0.62 * this.dim})`; g.fillRect(0, 0, W, 800);
    const b = 0.5 + 0.5 * Math.sin(t * 0.9), cx = W / 2, cy = 420; glow(g, '#ffe9b0', cx, cy, 210 + b * 60, 0.35);
    blit(g, sprite('eyeoff', 300, 200, q => { q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 9; q.lineCap = 'round'; q.beginPath(); q.arc(-62, -26, 44, 0.35, Math.PI - 0.35); q.moveTo(106, -10); q.arc(62, -26, 44, 0.35, Math.PI - 0.35); q.stroke(); for (const s of [-62, 62]) for (const a of [-0.6, 0, 0.6]) { q.beginPath(); q.moveTo(s + Math.sin(a) * 46, -26 + Math.cos(a) * 46); q.lineTo(s + Math.sin(a) * 60, -26 + Math.cos(a) * 62); q.stroke(); } }), cx, cy, 0.7 + b * 0.05, 0, 0.55);
    dragonSit(g, cx, 742, 1, { ...this.cfg.look, hat: this.cfg.look.hat && this.cfg.look.hat !== 'none' ? this.cfg.look.hat : 'sluchatka' }, { t, mood: 'calm', lookX: Math.sin(t * 0.3) * 0.8, lookY: -0.7 });
    for (const r of this.rip) { g.strokeStyle = r.ok ? rgba('#ffe28a', 1 - r.k) : rgba('#aeb6e6', 1 - r.k); g.lineWidth = 8 * (1 - r.k) + 2; ell(g, r.x, r.y, lerp(30, 230, r.k)); g.stroke(); }
    for (let i = 0; i < this.ok; i++) fillEll(g, '#ffd166', 40 + (i % 20) * 22, 770 - ((i / 20) | 0) * 20, 6); vignette(g, W, 800, 0.5); 
  }
}
