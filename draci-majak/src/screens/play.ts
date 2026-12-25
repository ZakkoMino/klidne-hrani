import { S, Scene, add, btn, el, setScene, show } from '../core/engine';
import { G, clamp, fillEll, outBack, rr, text } from '../core/gfx';
import { GameId, Measures, Outcome, applyRun, effective, measure, starsFor, stormLevel, stormReady, stormResult } from '../core/logic';
import { hold, listen, music, musicFocus, sfx } from '../core/audio';
import { hush, noCaption, say } from '../core/voice';
import { save, st } from '../core/store';
import { Mini, hud } from '../games/base';
import { make } from '../games';
import { Sepot } from '../games/sepot';
import { I } from '../ui/icons';
import { INFO, look } from './common';
import { results, stormDone } from './results';
import { home } from './home';
import { addNear } from './voyage';

export interface PlayOpt { voyage?: boolean; storm?: boolean; level?: number }
export class Play implements Scene {
  mini: Mini; phase: 'brief' | 'count' | 'run' | 'end' = 'brief'; ct = 0; paused = false; lvl: number; bt = 0; private last = -1; private pauseEl: HTMLElement | null = null; private card: HTMLElement | null = null;
  constructor(public id: GameId, public opt: PlayOpt) {
    const gs = st.games[id]; this.lvl = opt.storm ? stormLevel(st) : opt.level ?? gs.level;
    this.mini = make(id, { level: this.lvl, eff: opt.storm ? this.lvl : effective(gs, this.lvl), storm: opt.storm, first: gs.runs === 0 && !opt.storm, look: look(), st });
    show(btn('round pause', I.pause, () => this.pause(), 'Pauza')); music(opt.storm ? 'boure' : this.mini.mood); musicFocus(0.2); this.brief();
  }
  brief() {
    const c = (this.card = el('div', 'brief')); const go = btn('big go', `${I.play}<span>Hrajeme!</span>`, () => this.count());
    c.append(el('h2', '', this.opt.storm ? 'Velká bouře' : INFO[this.id].name), el('p', '', this.mini.brief()), btn('round again', I.sound, () => this.speak(), 'Přečíst znovu'), go); add(c); this.speak();
  }
  speak() {
    const m = this.mini; say(m.brief(), { caption: false, then: () => { if (m instanceof Sepot && this.phase === 'brief') m.samples().forEach((k, i) => window.setTimeout(() => { if (this.phase === 'brief' && !this.paused) listen[k](); }, 250 + i * 1500)); } });
  }
  count() { if (this.phase !== 'brief') return; hush(); noCaption(); this.card?.remove(); this.phase = 'count'; this.ct = 0; }
  update(dt: number) {
    this.bt += dt; st.day.ms += dt * 1000; if (this.id !== 'sepot' && this.id !== 'dalekohled') addNear(dt);
    if (this.phase === 'count') { this.ct += dt * 1.25; const n = Math.floor(this.ct); if (n !== this.last && n < 4) { this.last = n; sfx.count(n === 3); } if (this.ct >= 3.4) { this.phase = 'run'; this.mini.begin(); } }
    else if (this.phase === 'run') { this.mini.update(dt); if (this.mini.over) this.finish(); }
    else if (this.phase === 'end') { this.mini.fx.update(dt); this.ct += dt; if (this.ct > 0.9) { this.phase = 'brief'; this.done(); } }
  }
  private m!: Measures;
  finish() { this.mini.end(); this.phase = 'end'; this.ct = 0; this.m = measure(this.mini.ev, this.mini.t); sfx.fanfare(); this.mini.fx.burst(S.W / 2, 360, 60, ['#ffd166', '#ff7a59', '#5fe0c5', '#ffffff', '#a47bff'], { speed: 620, r: 10, kind: 2, up: 200, life: 1.6 }); }
  done() {
    if (this.opt.storm) { const s = starsFor(this.m.quality), grew = stormResult(st, s); save(); stormDone(grew); return; }
    const o: Outcome = applyRun(st, this.id, this.lvl, this.m, this.mini.t, { voyage: this.opt.voyage }); save(); results(this.id, this.lvl, o, !!this.opt.voyage);
  }
  draw(g: G) {
    this.mini.render(g); if (this.phase === 'run' || this.phase === 'end') hud(g, this.mini, st.games[this.id].focus, this.mini.cfg.look, this.lvl);
    if (this.phase === 'brief' && this.card?.isConnected) {
      g.fillStyle = 'rgba(8,12,44,.55)'; g.fillRect(0, 0, S.W, 800); const k = outBack(this.bt * 2.4), x = S.W / 2, y = 380; g.save(); g.translate(x, y); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
      rr(g, -420, -300, 840, 600, 48); g.fillStyle = '#fff8e7'; g.fill(); rr(g, -390, -204, 780, 310, 36); g.save(); g.clip(); g.fillStyle = INFO[this.id].color; g.fillRect(-390, -204, 780, 310); g.fillStyle = 'rgba(10,14,50,.38)'; g.fillRect(-390, -204, 780, 310); g.translate(0, -50); this.mini.briefArt(g, this.bt); g.restore(); g.restore();
    }
    if (this.phase === 'count') { const n = Math.floor(this.ct), f = this.ct - n; g.fillStyle = `rgba(8,12,44,${0.45 * clamp(3.4 - this.ct)})`; g.fillRect(0, 0, S.W, 800); if (n < 4) { const s = outBack(clamp(f * 3)); g.globalAlpha = clamp(1.4 - f); fillEll(g, 'rgba(255,255,255,.14)', S.W / 2, 400, 130 * s); text(g, n < 3 ? String(3 - n) : 'Teď!', S.W / 2, 412, (n < 3 ? 190 : 150) * s, '#ffffff'); g.globalAlpha = 1; } }
  }
  down(x: number, y: number, id: number) { if (this.phase === 'run') this.mini.tap(x, y, id); }
  move(x: number, y: number, id: number) { if (this.phase === 'run') this.mini.drag(x, y, id); }
  up(x: number, y: number, id: number) { if (this.phase === 'run') this.mini.release(x, y, id); }
  pause() {
    if (this.paused || this.phase === 'end') return; this.paused = true; S.running = false; hush(); noCaption(); hold(true);
    const w = (this.pauseEl = el('div', 'veil')), p = el('div', 'panel mid'); p.append(el('h2', '', 'Pauza'), btn('big go', `${I.play}<span>Pokračovat</span>`, () => this.resume()), btn('soft', `${I.home}<span>Skončit misi</span>`, () => this.quit())); w.append(p); add(w);
  }
  resume() { if (!this.paused) return; this.paused = false; this.pauseEl?.remove(); hold(false); S.running = true; if (this.phase === 'brief') this.speak(); }
  /** Nedokončená mise se neukládá jako chyba – prostě se nepočítá. */
  quit() { this.paused = false; this.mini.end(); hold(false); S.running = true; save(); home(); }
  dispose() { hush(); S.running = true; this.mini.end(); }
}
export const play = (id: GameId, opt: PlayOpt = {}) => setScene(new Play(id, opt));
export const playStorm = () => { if (stormReady(st)) play('hlidka', { storm: true }); };
