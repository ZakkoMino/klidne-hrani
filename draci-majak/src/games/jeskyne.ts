import { S, rand, shuffle } from '../core/engine';
import { G, dist, ell, fillEll, glow, rgba, sprite, blit, spline, vgrad, dark } from '../core/gfx';
import { levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { dragonSit } from '../art/dragon';
import { crystal, h1, vignette } from '../art/world';
import { Mini, RunCfg, hand } from './base';

const COL = ['#ff6b8b', '#ffc14d', '#5fe08a', '#4dd6e8', '#7f8cff', '#d07bff', '#ff9f5a', '#8ff0d0', '#ffe066'];
/** Hudební jeskyně – pracovní paměť: zapamatovat si melodii krystalů a zopakovat ji (později i pozpátku). */
export class Jeskyne extends Mini {
  id = 'jeskyne' as const; mood = 'jeskyne' as const; p; nodes: { x: number; y: number; c: string; lit: number; r: number }[] = []; round = 0; seq: number[] = []; at = 0; phase: 'wait' | 'show' | 'hold' | 'go' | 'done' = 'wait'; back = false; backs: boolean[] = []; clean = true; lastOk = true; t0 = 0; pose = 0; sad = 0; bonus = false; marks: ('ok' | 'no' | '')[] = [];
  constructor(cfg: RunCfg) {
    super(cfg); const p = (this.p = levels.jeskyne(cfg.eff)), W = S.W, n = p.nodes, cx = W / 2;
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 + (0.96 * i) / (n - 1)), odd = n > 6 && i % 2; this.nodes.push({ x: cx + Math.cos(a) * W * (odd ? 0.25 : 0.385), y: 575 + Math.sin(a) * (odd ? 185 : 330), c: COL[i], lit: 0, r: n > 7 ? 60 : 68 }); }
    this.backs = shuffle([...Array(p.rounds)].map((_, i) => i < p.back)); if (this.backs[0] && p.back) { const j = this.backs.indexOf(false); if (j > 0) [this.backs[0], this.backs[j]] = [this.backs[j], this.backs[0]]; }
    this.marks = Array(p.rounds).fill(''); if (cfg.first) this.hint = { x: -500, y: 0 };
  }
  brief() { return this.p.back ? 'Zapamatuj si, jak krystaly svítí, a zopakuj to. Když uvidíš fialovou šipku, ťukej pozpátku – od konce!' : 'Dívej se a poslouchej. Krystaly se rozsvítí jeden po druhém. Potom na ně ťukni ve stejném pořadí.'; }
  briefArt(g: G, t: number) {
    const k = Math.floor((t * 1.4) % 5); [0, 1, 2].forEach(i => { const lit = k === i ? 1 : 0; crystal(g, (i - 1) * 170, 50, 66, COL[i * 2], lit, t, i); if (k >= i && k < 4) { fillEll(g, 'rgba(255,255,255,.92)', (i - 1) * 170, -78, 24); g.fillStyle = '#283067'; g.font = '800 30px "Baloo 2"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(this.p.back ? 3 - i : i + 1), (i - 1) * 170, -75); } });
    if (this.p.back) this.arrow(g, 0, 118, 0.7);
  }
  arrow(g: G, x: number, y: number, s: number) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#b07bff'; g.beginPath(); g.moveTo(-70, 0); g.lineTo(-26, -36); g.lineTo(-26, -15); g.lineTo(64, -15); g.lineTo(64, 15); g.lineTo(-26, 15); g.lineTo(-26, 36); g.closePath(); g.fill(); g.strokeStyle = '#efe2ff'; g.lineWidth = 4; g.stroke(); g.restore(); }
  progress() { return (this.round + (this.phase === 'done' ? 1 : 0)) / this.p.rounds; }
  begin() { this.clock.after(0.7, () => this.newRound()); }
  newRound() {
    const p = this.p; let len = this.round === 0 ? Math.max(2, p.len - 1) : this.lastOk ? p.len : Math.max(2, p.len - 1);
    this.bonus = this.round === p.rounds - 1 && this.clean && this.round > 0 && p.len < 8; if (this.bonus) len = p.len + 1;
    this.back = this.backs[this.round]; this.seq = []; while (this.seq.length < len) { const i = (Math.random() * this.nodes.length) | 0; if (this.seq[this.seq.length - 1] !== i && (this.seq.filter(q => q === i).length < (len > this.nodes.length - 1 ? 2 : 1))) this.seq.push(i); }
    this.phase = 'show'; this.at = 0; let d = 0.5;
    if (this.back) { say('Pozpátku!', { caption: true }); d = 1.3; } else if (this.bonus) { say('Zlaté kolo! O jeden krystal víc.'); d = 1.9; }
    this.seq.forEach((i, k) => this.clock.after(d + k * p.beat, () => { this.nodes[i].lit = 1; sfx.note(i, p.beat * 1.1); }));
    if (p.sparks) for (let k = 0; k < this.seq.length; k++) this.clock.after(d + (k + 0.5) * p.beat, () => { const o = this.nodes[(Math.random() * this.nodes.length) | 0]; this.fx.burst(o.x + rand(-60, 60), o.y - 60, 5, ['#ffffff', o.c], { speed: 70, r: 5, grav: -20 }); });
    this.clock.after(d + this.seq.length * p.beat + 0.15, () => { this.phase = 'hold'; this.clock.after(p.delay + 0.05, () => { this.phase = 'go'; this.t0 = this.t; sfx.tick(); if (this.back) this.seq.reverse(); }); });
  }
  tap(x: number, y: number) {
    if (this.phase !== 'go') return; const i = this.nodes.map((n, k) => [dist(n.x, n.y - 14, x, y), k]).sort((a, b) => a[0] - b[0])[0]; if (i[0] > 96) return; const n = this.nodes[i[1]];
    if (i[1] === this.seq[this.at]) {
      n.lit = 1; sfx.note(i[1]); buzz(10); this.at++; this.fx.burst(n.x, n.y - 30, 6, [n.c, '#ffffff'], { speed: 130, r: 6 });
      if (this.at >= this.seq.length) { this.phase = 'done'; this.marks[this.round] = 'ok'; this.lastOk = true; this.pose = 1; this.clock.after(0.35, () => { this.hit(this.t - this.t0, S.W / 2, 560); this.seq.forEach((q, k) => this.clock.after(k * 0.09, () => { this.nodes[q].lit = 1; })); }); this.clock.after(1.5, () => this.nextRound()); }
    } else {
      this.phase = 'done'; this.lastOk = false; this.sad = 1; sfx.soft(); buzz(50); const right = this.nodes[this.seq[this.at]]; if (this.bonus) this.marks[this.round] = 'ok'; else { this.miss(); this.clean = false; this.marks[this.round] = 'no'; }
      this.clock.after(0.55, () => { right.lit = 1; sfx.note(this.seq[this.at], 0.9); }); this.clock.after(1.9, () => this.nextRound());
    }
  }
  nextRound() { this.round++; this.phase = 'wait'; if (this.round >= this.p.rounds) { this.round = this.p.rounds; this.over = true; } else this.clock.after(0.35, () => this.newRound()); }
  step(dt: number) {
    for (const n of this.nodes) n.lit = Math.max(0, n.lit - dt / Math.max(0.34, this.p.beat * 0.75)); this.pose = Math.max(0, this.pose - dt * 0.8); this.sad = Math.max(0, this.sad - dt * 0.8);
    // Dlouhé přemýšlení je v pořádku; po 12 s jen jemně napovíme první krystal na nízkých úrovních.
    if (this.hint) { const n = this.phase === 'go' ? this.nodes[this.seq[this.at]] : null; this.hint = n ? { x: n.x, y: n.y } : { x: -500, y: 0 }; }
    if (this.phase === 'go' && !this.hint && this.at === 0 && this.t - this.t0 > 12 && this.cfg.eff < 8) { this.nodes[this.seq[0]].lit = 0.6; this.t0 = this.t - 6; }
  }
  render(g: G) {
    const W = S.W, t = this.t;
    blit(g, sprite(`cave${W}`, W, 800, q => {
      q.translate(-W / 2, -400); q.fillStyle = vgrad(q, 0, 800, '#0d2f4a', '#15506a', '#1d3f73', '#141f4d'); q.fillRect(0, 0, W, 800);
      glow(q, '#2fd6c4', W / 2, 330, 520, 0.4); glow(q, '#7a5bff', W * 0.15, 620, 360, 0.35); glow(q, '#ff7ab8', W * 0.88, 600, 320, 0.22);
      for (let L = 0; L < 2; L++) { q.fillStyle = L ? '#0c1c44' : '#123a5c'; for (let i = 0; i < 16; i++) { const x = (i / 15) * W + (h1(i + L * 30) - 0.5) * 60, h = 60 + h1(i * 3 + L) * (L ? 110 : 190), w = 40 + h1(i + 7) * 60; q.beginPath(); q.moveTo(x - w, -5); q.quadraticCurveTo(x - 6, h * 0.5, x, h); q.quadraticCurveTo(x + 6, h * 0.5, x + w, -5); q.fill(); } q.fillRect(0, 0, W, 22); }
      q.fillStyle = dark('#1b4a6a', 0.2); q.beginPath(); q.moveTo(0, 800); spline(q, [[0, 690], [W * 0.2, 640], [W * 0.4, 672], [W * 0.62, 650], [W * 0.82, 668], [W, 620]]); q.lineTo(W, 800); q.lineTo(0, 800); q.fill();
      for (let i = 0; i < 40; i++) { q.globalAlpha = 0.2 + h1(i) * 0.4; fillEll(q, '#9ff5e6', h1(i + 9) * W, h1(i + 44) * 640, 1 + h1(i + 2) * 2.2); }
    }), W / 2, 400);
    if (this.back && this.phase !== 'wait') { g.globalAlpha = 0.95; this.arrow(g, W / 2, 200, 1 + Math.sin(t * 4) * 0.04); g.globalAlpha = 1; }
    for (const [i, n] of this.nodes.entries()) { ell(g, n.x, n.y + 40, 52, 12); g.fillStyle = 'rgba(5,10,40,.4)'; g.fill(); if (this.phase === 'go') glow(g, n.c, n.x, n.y, 86, 0.16 + Math.sin(t * 3 + i) * 0.05); crystal(g, n.x, n.y, n.r * (1 + n.lit * 0.12), n.c, n.lit, t, i); if (n.lit > 0.3) { g.strokeStyle = rgba('#ffffff', (n.lit - 0.3) * 0.8); g.lineWidth = 4; ell(g, n.x, n.y - 10, 70 + (1 - n.lit) * 60); g.stroke(); } }
    dragonSit(g, W / 2, 705, 0.95, this.cfg.look, { t, mood: this.sad > 0.1 ? 'oops' : this.pose > 0 ? 'happy' : this.phase === 'show' ? 'focus' : 'calm', arms: this.pose > 0 ? 1 : 0, lookX: this.phase === 'show' ? Math.sin(t * 2) * 0.6 : 0, lookY: this.phase === 'show' ? -0.6 : 0, wing: this.pose });
    // co se právě děje: oko = dívej se, ruka = ťukej
    const px = W / 2, py = 758; for (let i = 0; i < this.p.rounds; i++) { const x = px + (i - (this.p.rounds - 1) / 2) * 34; fillEll(g, this.marks[i] === 'ok' ? '#ffd166' : this.marks[i] === 'no' ? '#6a78b8' : i === this.round ? '#ffffff' : 'rgba(255,255,255,.25)', x, py, i === this.round ? 11 : 9); }
    if (this.phase === 'go') for (let i = 0; i < this.seq.length; i++) { const x = px + (i - (this.seq.length - 1) / 2) * 30; ell(g, x, 480, 9); g.fillStyle = i < this.at ? '#ffd166' : 'rgba(255,255,255,.28)'; g.fill(); }
    if (this.phase === 'show' || this.phase === 'hold') { const y = 478; ell(g, px, y, 32, 18); g.fillStyle = '#fff'; g.fill(); fillEll(g, '#283067', px + Math.sin(t * 2) * 8, y, 12); fillEll(g, '#fff', px + Math.sin(t * 2) * 8 - 4, y - 4, 4); }
    vignette(g, W, 800, 0.45); this.fx.draw(g); if (this.hint) hand(g, this.hint.x, this.hint.y, t); 
  }
}
