import { S, shuffle } from '../core/engine';
import { G, dist, fillEll, glow, rr, star5, text } from '../core/gfx';
import { POSTER, POSTER_ROWS, POSTER_SYMBOLS, PSymbol, levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { dragonSit } from '../art/dragon';
import { Hue, Species, creature } from '../art/creatures';
import { clouds, sea, sky, vignette } from '../art/world';
import { Mini, RunCfg, yes } from './base';

export const ROW_HUE: Record<string, Hue> = { ryba: 'oranž', krab: 'korál', zelva: 'zelená', velryba: 'modrá' };
const ROW_SAY: Record<string, string> = { ryba: 'ryba', krab: 'krab', zelva: 'želva', velryba: 'velryba' };
export function symbol(g: G, k: PSymbol, x: number, y: number, r: number, c = '#1c2454') {
  g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (k === 'hvezda') { star5(g, 0, 3, 46, 0.46); g.fill(); }
  else if (k === 'srdce') { g.moveTo(0, 40); g.bezierCurveTo(-60, 0, -44, -44, -18, -38); g.quadraticCurveTo(-4, -34, 0, -18); g.quadraticCurveTo(4, -34, 18, -38); g.bezierCurveTo(44, -44, 60, 0, 0, 40); g.fill(); }
  else if (k === 'kotva') { g.moveTo(0, -20); g.lineTo(0, 38); g.moveTo(-20, -6); g.lineTo(20, -6); g.moveTo(-36, 12); g.quadraticCurveTo(-30, 38, 0, 38); g.quadraticCurveTo(30, 38, 36, 12); g.stroke(); g.beginPath(); g.arc(0, -31, 10, 0, 7); g.lineWidth = 9; g.stroke(); }
  else if (k === 'klic') { g.arc(0, -24, 16, 0, 7); g.moveTo(0, -8); g.lineTo(0, 42); g.moveTo(0, 40); g.lineTo(18, 40); g.moveTo(0, 20); g.lineTo(16, 20); g.stroke(); }
  else if (k === 'mesic') { g.arc(0, 0, 42, 0.62, Math.PI * 2 - 0.62); g.quadraticCurveTo(-22, 0, 34, 24.5); g.fill(); }
  else { for (const q of [-20, 12]) { g.moveTo(-42, q + 6); g.bezierCurveTo(-28, q - 18, -14, q - 18, 0, q + 4); g.bezierCurveTo(14, q + 24, 28, q + 24, 42, q); } g.lineWidth = 12; g.stroke(); }
  g.restore();
}
/** Dalekohled – střídání dálka/blízko s plakátem na zdi a krátkou pamětí. Zapíná ho rodič. */
export class Dalekohled extends Mini {
  id = 'dalekohled' as const; mood = 'noc' as const; p; round = 0; ask: { r: number; c: number }[] = []; opts: PSymbol[] = []; at = 0; t0 = 0; phase: 'ask' | 'end' = 'ask'; good = true; picked: { k: PSymbol; ok: boolean }[] = []; happy = 0; sad = 0;
  constructor(cfg: RunCfg) { super(cfg); this.p = levels.dalekohled(cfg.eff); }
  brief() { return 'Postav se nebo sedni tři velké kroky od plakátu. Tablet ti řekne řadu a číslo. Podívej se na plakát a pak tady ťukni na obrázek, který tam je.'; }
  briefArt(g: G, t: number) {
    rr(g, -330, -100, 220, 180, 14); g.fillStyle = '#fff'; g.fill(); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) symbol(g, POSTER[r][c], -296 + c * 31, -74 + r * 42, 12); const k = (Math.sin(t * 1.6) + 1) / 2;
    g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(-90, -10); g.lineTo(60, 10); g.stroke(); g.setLineDash([]); fillEll(g, '#ffd166', -90 + k * 150, -10 + k * 20, 12); rr(g, 90, -40, 170, 110, 16); g.fillStyle = '#2b356f'; g.fill(); rr(g, 100, -30, 150, 90, 10); g.fillStyle = '#eaf1ff'; g.fill(); symbol(g, 'hvezda', 140, 15, 24); symbol(g, 'kotva', 210, 15, 24);
  }
  progress() { return this.round / this.p.rounds; }
  begin() { this.next(); }
  next() {
    this.ask = []; while (this.ask.length < this.p.seq) { const q = { r: (Math.random() * 4) | 0, c: (Math.random() * 6) | 0 }; if (!this.ask.some(a => POSTER[a.r][a.c] === POSTER[q.r][q.c])) this.ask.push(q); }
    const need = this.ask.map(a => POSTER[a.r][a.c]); this.opts = shuffle([...need, ...shuffle(POSTER_SYMBOLS.filter(k => !need.includes(k))).slice(0, this.p.options - need.length)]); this.at = 0; this.picked = []; this.phase = 'ask'; this.t0 = this.t; this.good = true;
    say(this.ask.map(a => `${ROW_SAY[POSTER_ROWS[a.r]]} ${a.c + 1}`).join(', potom ') + '.', { caption: false });
  }
  pos(i: number) { const n = this.opts.length, w = Math.min(180, (S.W - 420) / n); return { x: S.W / 2 + 90 + (i - (n - 1) / 2) * w, y: 560 }; }
  tap(x: number, y: number) {
    if (y > 150 && y < 390) { say(this.ask.map(a => `${ROW_SAY[POSTER_ROWS[a.r]]} ${a.c + 1}`).join(', potom ') + '.', { caption: false }); return; }
    if (this.phase !== 'ask') return; const i = this.opts.findIndex((_, k) => { const q = this.pos(k); return dist(q.x, q.y, x, y) < 86; }); if (i < 0) return;
    const a = this.ask[this.at], ok = this.opts[i] === POSTER[a.r][a.c]; this.picked.push({ k: this.opts[i], ok }); const q = this.pos(i); buzz(ok ? 12 : 50); if (ok) this.hit(this.t - this.t0, q.x, q.y); else { this.miss(); sfx.soft(); this.good = false; } this.t0 = this.t; this.at++;
    if (this.at >= this.ask.length) { this.phase = 'end'; if (this.good) this.happy = 1.2; else this.sad = 1; this.clock.after(this.good ? 1.2 : 2.2, () => { this.round++; if (this.round >= this.p.rounds) this.over = true; else this.next(); }); }
  }
  step(dt: number) { this.happy = Math.max(0, this.happy - dt); this.sad = Math.max(0, this.sad - dt); if (this.phase === 'ask') this.lastLapse = Math.max(this.lastLapse, 0); }
  render(g: G) {
    const W = S.W, t = this.t; sky(g, W, 800, 'noc', t, 640); clouds(g, W, 'noc', t, 80, 300, 5, 0.25); sea(g, W, 800, 'noc', t, 640); vignette(g, W, 800, 0.4);
    const n = this.ask.length, w = 250; this.ask.forEach((a, i) => { const x = W / 2 + (i - (n - 1) / 2) * (w + 34), y = 262, on = i === this.at && this.phase === 'ask'; if (on) glow(g, '#ffd166', x, y, 210, 0.6); rr(g, x - w / 2, y - 78, w, 156, 36); g.fillStyle = 'rgba(255,255,255,.96)'; g.fill(); g.strokeStyle = on ? '#ffd166' : 'rgba(255,255,255,.3)'; g.lineWidth = 8; g.stroke(); creature(g, POSTER_ROWS[a.r] as Species, ROW_HUE[POSTER_ROWS[a.r]], x - 56, y, 116); text(g, String(a.c + 1), x + 62, y + 8, 110, '#1c2454'); const pk = this.picked[i]; if (pk) yes(g, x + w / 2 - 10, y - 72, 22, pk.ok); if (pk && !pk.ok && this.phase === 'end') { fillEll(g, '#fff6d8', x, y + 112, 38); symbol(g, POSTER[a.r][a.c], x, y + 112, 24); } });
    this.opts.forEach((k, i) => { const q = this.pos(i), used = this.picked.some(p => p.k === k); g.globalAlpha = used ? 0.45 : 1; const rad = Math.min(72, (S.W - 420) / this.opts.length * 0.44); fillEll(g, '#ffffff', q.x, q.y, rad); g.strokeStyle = '#9fb2ea'; g.lineWidth = 6; g.stroke(); symbol(g, k, q.x, q.y, rad * 0.62); g.globalAlpha = 1; });
    dragonSit(g, 150, 740, 1, this.cfg.look, { t, mood: this.happy > 0 ? 'happy' : this.sad > 0 ? 'oops' : 'calm', arms: this.happy > 0 ? 1 : 0, lookX: 0.7, lookY: -0.5 }); this.fx.draw(g); 
  }
}
