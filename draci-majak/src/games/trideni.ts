import { S, pick } from '../core/engine';
import { G, TAU, blit, clamp, dist, fillEll, glow, lerp, rgba, rr, sprite, vgrad } from '../core/gfx';
import { Rule, levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { dragonSit } from '../art/dragon';
import { HUES, Hue, Species, creature, drawCreature } from '../art/creatures';
import { chest, clouds, h1, palm, sea, sky } from '../art/world';
import { Mini, RunCfg, hand, yes } from './base';

interface It { sp: number; hue: number; pat: number; side: number; rule: Rule }
const SAY: Record<Rule, string> = { barva: 'Teď podle barvy!', tvar: 'Teď podle zvířátka!', vzor: 'Teď podle proužků!' };
/** Přístav pokladů – pružnost: třídit podle platného pravidla a umět ho včas změnit. */
export class Trideni extends Mini {
  id = 'trideni' as const; mood = 'poklad' as const; p; sp: Species[]; hu: Hue[]; items: It[] = []; i = 0; x = 0; y = 0; enter = 0; dragId = -1; gx = 0; gy = 0; since = 0; state: 'in' | 'fly' = 'in'; flyTo = 0; fk = 0; good = false; rule: Rule; flip = 1; open = [0, 0]; wig = [0, 0]; pauseRule = 0; happy = 0; sad = 0; filled = [0, 0];
  constructor(cfg: RunCfg) {
    super(cfg); const p = (this.p = levels.trideni(cfg.eff)); this.gullEvery = p.gull;
    const [a, b] = pick([['ryba', 'krab'], ['zelva', 'chobotnice'], ['hvezdice', 'velryba'], ['nautilus', 'ryba'], ['meduza', 'krab']] as Species[][]), [c, d] = pick([['modrá', 'oranž'], ['fialová', 'zlatá'], ['tyrkys', 'korál'], ['růžová', 'modrá']] as Hue[][]);
    this.sp = [a, b]; this.hu = [c, d]; let rule = pick(p.rules), left = p.block; if (cfg.level === 3) rule = 'barva';
    for (let i = 0; i < p.count; i++) {
      if (i && (p.random ? Math.random() < 0.45 : left <= 0)) { rule = pick(p.rules.filter(r => r !== rule)) ?? rule; left = p.block; } left--;
      const side = i > 1 && this.items[i - 1].side === this.items[i - 2].side ? 1 - this.items[i - 1].side : Math.random() < 0.5 ? 0 : 1, other = Math.random() < p.conflict ? 1 - side : side;
      this.items.push({ rule, side, sp: rule === 'tvar' ? side : other, hue: rule === 'barva' ? side : p.rules.length > 2 && rule === 'vzor' && Math.random() < 0.5 ? 1 - other : other, pat: p.rules.length < 3 ? 0 : rule === 'vzor' ? side : Math.random() < 0.5 ? 0 : 1 });
    }
    this.rule = this.items[0].rule; this.x = S.W / 2; this.y = 470; if (cfg.first) this.hint = { x: -900, y: 0 };
  }
  begin() { this.clock.after(0.2, () => say(this.rule === 'barva' ? 'Třiď podle barvy!' : this.rule === 'tvar' ? 'Třiď podle zvířátka!' : 'Třiď podle proužků!')); this.pauseRule = 1.2; }
  brief() { return this.p.rules.length > 1 ? 'Pošli tvora do správné truhly. Podívej se na tabuli: někdy se třídí podle barvy, někdy podle zvířátka. Pravidlo se mění!' : this.p.rules[0] === 'barva' ? 'Pošli každého tvora do truhly stejné barvy. Na tvaru teď nezáleží. Přetáhni ho, nebo ťukni na truhlu.' : 'Teď na barvě nezáleží. Pošli tvora do truhly, kde je stejné zvířátko.'; }
  briefArt(g: G, t: number) {
    const r = this.p.rules[Math.floor(t / 2) % this.p.rules.length]; this.sign(g, 0, -70, r, 0.72);
    for (const s of [0, 1]) { const x = s ? 230 : -230; chest(g, x, 112, 0.78, HUES[this.hu[s]], 0.5); creature(g, this.sp[s], this.hu[s], x, -8, 84, { stripes: this.p.rules.length > 2 && s === 1 }); }
    const k = (t % 2) / 2, side = 0, sp = r === 'tvar' ? side : 1, hue = r === 'barva' ? side : 1, q = clamp((k - 0.25) / 0.45); creature(g, this.sp[sp], this.hu[hue], lerp(0, -170, q), 62 - Math.sin(q * Math.PI) * 24, 96, { stripes: this.p.rules.length > 2 && r !== 'vzor' }); if (k > 0.72) yes(g, -170, -20, 20, true);
  }
  progress() { return this.i / this.p.count; }
  sign(g: G, x: number, y: number, r: Rule, s: number, sx = 1) {
    g.save(); g.translate(x, y); g.scale(s * sx, s); g.fillStyle = '#7a4b2c'; g.fillRect(-7, 40, 14, 60); rr(g, -112, -66, 224, 124, 26); g.fillStyle = vgrad(g, -66, 58, '#c98d55', '#9a6236'); g.fill(); rr(g, -100, -54, 200, 100, 18); g.fillStyle = '#fff3d6'; g.fill();
    if (r === 'barva') this.hu.forEach((h, i) => { const q = i ? 46 : -46; g.fillStyle = HUES[h]; g.beginPath(); g.moveTo(q, -42); g.bezierCurveTo(q + 14, -16, q + 32, -4, q + 28, 14); g.bezierCurveTo(q + 24, 38, q - 24, 38, q - 28, 14); g.bezierCurveTo(q - 32, -4, q - 14, -16, q, -42); g.fill(); fillEll(g, 'rgba(255,255,255,.65)', q - 10, 8, 6, 10, 0.4); });
    else if (r === 'tvar') this.sp.forEach((k, i) => blit(g, sprite(`shape${k}`, 120, 120, q => { drawCreature(q, k, '#8892b8'); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#4c5688'; q.fillRect(-60, -60, 120, 120); }), i ? 48 : -48, -4, 0.8));
    else for (const i of [0, 1]) { const q = i ? 46 : -46; g.save(); rr(g, q - 32, -36, 64, 64, 16); g.fillStyle = '#8892b8'; g.fill(); g.clip(); if (i) { g.fillStyle = '#fff'; for (let k = -2; k < 3; k++) g.fillRect(q + k * 20 - 5, -40, 9, 80); } g.restore(); }
    g.restore();
  }
  cx(s: number) { return s ? S.W - 190 : 190; }
  tap(x: number, y: number, id: number) {
    // cíl má přednost před rackem, aby dítě nepřišlo o správnou odpověď jen proto, že kolem proletěl
    if (this.state === 'in' && this.pauseRule <= 0.5) {
      for (const s of [0, 1]) if (Math.abs(x - this.cx(s)) < 150 && y > 420) return this.send(s);
      if (dist(x, y, this.x, this.y) < 150) { this.dragId = id; this.gx = x - this.x; this.gy = y - this.y; return; }
    }
    this.gullTap(x, y, 'miss');
  }
  drag(x: number, y: number, id: number) { if (id === this.dragId && this.state === 'in') { this.x = x - this.gx; this.y = clamp(y - this.gy, 260, 640); } }
  release(_x: number, _y: number, id: number) { if (id !== this.dragId) return; this.dragId = -1; const d = this.x - S.W / 2; if (this.state === 'in' && Math.abs(d) > 120) this.send(d > 0 ? 1 : 0); }
  send(side: number) {
    const it = this.items[this.i]; this.dragId = -1; this.state = 'fly'; this.flyTo = side; this.fk = 0; this.good = side === it.side; this.gx = this.x; this.gy = this.y; sfx.whoosh();
    if (this.good) { this.hit(this.since); this.happy = 0.8; buzz(12); } else { this.miss(); sfx.soft(); this.sad = 0.9; this.wig[side] = 1; buzz(55); }
  }
  step(dt: number) {
    this.happy = Math.max(0, this.happy - dt); this.sad = Math.max(0, this.sad - dt); this.flip = Math.min(1, this.flip + dt * 3); this.enter = Math.min(1, this.enter + dt * 3.4); for (const s of [0, 1]) { this.open[s] = lerp(this.open[s], this.state === 'fly' && this.flyTo === s && this.good ? 1 : 0.12, Math.min(1, dt * 9)); this.wig[s] = Math.max(0, this.wig[s] - dt * 2); }
    if (this.pauseRule > 0) { this.pauseRule -= dt; return; }
    const it = this.items[this.i]; if (!it) return;
    if (this.state === 'in') { this.since += dt; if (this.dragId < 0) { this.x = lerp(this.x, S.W / 2, Math.min(1, dt * 12)); this.y = lerp(this.y, 470 + Math.sin(this.t * 2.4) * 8, Math.min(1, dt * 12)); } if (this.since > this.p.limit && this.dragId < 0) { this.miss(); sfx.soft(); this.sad = 0.7; this.state = 'fly'; this.flyTo = -1; this.fk = 0; this.gx = this.x; this.gy = this.y; } }
    else { this.fk += dt / 0.42; const k = clamp(this.fk); if (this.flyTo < 0) { this.y = this.gy + k * k * 300; } else { const tx = this.cx(this.flyTo); this.x = lerp(this.gx, tx, this.good ? k : Math.sin(k * Math.PI) * 0.7); this.y = lerp(this.gy, this.good ? 610 : this.gy, k * k) - Math.sin(k * Math.PI) * 90; } if (k >= 1) { if (this.good && this.flyTo >= 0) { this.fx.burst(this.cx(this.flyTo), 600, 12, ['#ffd166', '#fff3b8'], { kind: 1, up: 160, speed: 180 }); this.filled[this.flyTo]++; } this.advance(); } }
    if (this.hint) { const s = it.side; this.hint = this.state === 'in' ? { x: S.W / 2, y: 470, dx: s ? 260 : -260 } : { x: -900, y: 0 }; }
  }
  advance() { this.i++; if (this.i >= this.items.length) { this.over = true; return; } this.state = 'in'; this.since = 0; this.enter = 0; this.x = S.W / 2; this.y = 470; const r = this.items[this.i].rule; if (r !== this.rule) { this.rule = r; this.flip = -1; sfx.turn(); say(SAY[r]); this.pauseRule = this.p.random ? 0.55 : 0.95; } }
  render(g: G) {
    const W = S.W, t = this.t; sky(g, W, 800, 'den', t, 380); clouds(g, W, 'den', t, 60, 200, 5, 0.75); sea(g, W, 800, 'den', t, 380, 0.8);
    g.save(); g.translate(0, 640); g.fillStyle = vgrad(g, 0, 160, '#c4875a', '#8a5636'); g.fillRect(0, 0, W, 170); g.strokeStyle = 'rgba(70,36,20,.4)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 6 + i * 42); g.lineTo(W, 6 + i * 42); g.stroke(); for (let k = 0; k < 8; k++) { const x = (h1(i * 9 + k) * 0.8 + k) * (W / 8); g.beginPath(); g.moveTo(x, 6 + i * 42); g.lineTo(x, 48 + i * 42); g.stroke(); } } g.restore();
    palm(g, 40, 650, 1.6, t); g.save(); g.translate(W - 30, 650); g.scale(-1, 1); palm(g, 0, 0, 1.5, t + 1); g.restore();
    dragonSit(g, W / 2, 742, 0.72, this.cfg.look, { t, mood: this.sad > 0.1 ? 'oops' : this.happy > 0.1 ? 'happy' : 'calm', arms: this.happy > 0.1 ? 1 : 0, lookX: clamp((this.x - W / 2) / 240, -1, 1), lookY: -0.4 });
    for (const s of [0, 1]) { const x = this.cx(s) + Math.sin(t * 40) * this.wig[s] * 8; const hot = this.dragId >= 0 && (s ? this.x > W / 2 + 90 : this.x < W / 2 - 90); if (hot) glow(g, '#fff3b8', x, 600, 210, 0.7); chest(g, x, 700, 1.45, '#a8603a', this.open[s]); fillEll(g, 'rgba(255,255,255,.93)', x, 498, 66); g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.stroke(); creature(g, this.sp[s], this.hu[s], x, 498, 100, { stripes: this.p.rules.length > 2 && s === 1 }); }
    const f = this.flip; if (f < 1) glow(g, '#ffd166', W / 2, 190, 240, 1 - Math.abs(f)); this.sign(g, W / 2, 180, this.rule, 1.12, Math.max(0.06, Math.abs(f)));
    const it = this.items[this.i];
    if (it && this.pauseRule < 0.4) { const sc = clamp(this.enter * 1.2) * (this.state === 'fly' && this.good ? 1 - clamp(this.fk) * 0.45 : 1); if (this.state === 'in') { const k = clamp(1 - this.since / this.p.limit); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(this.x, this.y, 100, 0, TAU); g.stroke(); g.strokeStyle = k > 0.35 ? '#ffffff' : '#ffd166'; g.beginPath(); g.arc(this.x, this.y, 100, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); fillEll(g, rgba('#0f4f86', 0.28), this.x, this.y, 94); } creature(g, this.sp[it.sp], this.hu[it.hue], this.x, this.y, 160 * sc, { stripes: it.pat === 1, frame: t * 6, alpha: this.flyTo < 0 && this.state === 'fly' ? 1 - this.fk : 1 }); }
    this.drawGull(g); this.fx.draw(g); if (this.hint && this.pauseRule <= 0) hand(g, this.hint.x, this.hint.y, t, this.hint.dx); 
  }
}
