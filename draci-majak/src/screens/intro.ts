import { S, Scene, btn, el, setScene, show } from '../core/engine';
import { G, TAU, clamp, ell, glow, lerp } from '../core/gfx';
import { music, musicFocus, sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { st, save } from '../core/store';
import { DRAGON_COLORS, DragonColor, dragonSit, egg } from '../art/dragon';
import { cloud, clouds, fogBank, lighthouse, rockIsland, sea, sky, vignette } from '../art/world';
import { hand } from '../games/base';
import { I } from '../ui/icons';
import { look } from './common'; import { home } from './home';

const COLS: DragonColor[] = ['smaragd', 'ohen', 'safir', 'ametyst'];
const NAMES = ['Jiskra', 'Blesk', 'Bublina', 'Mráček', 'Rubín', 'Oříšek'];
/** Úvod: maják zhasl, dítě vybere vejce a vlastním soustředěním ho vysedí. */
class Intro implements Scene {
  t = 0; step: 'egg' | 'hold' | 'hatch' | 'name' | 'light' = 'egg'; held = false; k = 0; lit = 0; ht = 0; sel = -1; told = 0;
  update(dt: number) {
    this.t += dt;
    if (this.step === 'hold') { const b = this.k; this.k = clamp(this.k + (this.held ? dt / 5 : -dt / 9)); if (Math.floor(b * 5) < Math.floor(this.k * 5)) { sfx.crack(); buzz(20); } if (this.k >= 1) { this.step = 'hatch'; this.ht = 0; sfx.grow(); say('Vylíhl se dráček! To dokázalo tvoje soustředění.'); window.setTimeout(() => this.naming(), 4200); } }
    if (this.step === 'hatch') this.ht += dt; if (this.step === 'light') this.lit = Math.min(1, this.lit + dt * 0.7);
  }
  get W() { return S.W; } ex(i: number) { return S.W / 2 + (i - 1.5) * 190; }
  draw(g: G) {
    const W = S.W, t = this.t, x = W / 2; sky(g, W, 800, 'noc', t, 500); clouds(g, W, 'noc', t, 60, 300, 5, 0.3); sea(g, W, 800, 'noc', t, 500);
    lighthouse(g, W * 0.14, 560, 0.95, 'cervena', this.lit, t); rockIsland(g, W * 0.14, 640, 300, 110, '#2f7f6d', '#3c3a72'); for (let i = 0; i < 4; i++) fogBank(g, W * (0.15 + i * 0.24), 520, 360, 110, lerp(0.55, 0.1, this.lit), t, i + 2);
    rockIsland(g, x, 768, W * 0.68, 200, '#3f9e86', '#4a4a86');
    if (this.step === 'egg') COLS.forEach((c, i) => { glow(g, DRAGON_COLORS[c].main, this.ex(i), 560, 120, 0.35 + Math.sin(t * 2 + i) * 0.12); egg(g, this.ex(i), 640 + Math.sin(t * 2 + i) * 4, 1, c, 0, t); });
    else if (this.step === 'hold') { const y = 650; egg(g, x, y, 1.6, st.dragon.color, this.k, t); g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.18)'; ell(g, x, y - 120, 175); g.stroke(); if (this.k > 0.005) { g.strokeStyle = '#ffd166'; g.beginPath(); g.arc(x, y - 120, 175, -Math.PI / 2, -Math.PI / 2 + TAU * this.k); g.stroke(); } if (!this.held) hand(g, x, y - 100, t); }
    else { const q = this.step === 'hatch' ? clamp(this.ht * 2.2) : 1; if (this.step === 'hatch') glow(g, '#ffd166', x, 540, 420 * (1 - clamp(this.ht / 2) * 0.6), 1 - clamp(this.ht / 2.5) * 0.6); dragonSit(g, x, 655, 1.55 * (0.4 + 0.6 * q), look(), { t, mood: 'happy', arms: this.step === 'hatch' ? Math.abs(Math.sin(this.ht * 4)) : this.lit, mouth: this.step === 'hatch' ? 0.8 : 0 }); }
    cloud(g, W * 0.9, 470, 1.3, '#8a96d6', 0.3); vignette(g, W, 800, 0.5);
  }
  down(x: number, y: number) {
    if (this.step === 'egg') { const i = COLS.findIndex((_, k) => Math.abs(x - this.ex(k)) < 90 && y > 440 && y < 690); if (i >= 0) { st.dragon.color = COLS[i]; this.step = 'hold'; sfx.good(i); say('Polož na vajíčko prst a klidně ho drž. Soustřeď se, dokud se kruh nezaplní.'); } }
    else if (this.step === 'hold' && Math.hypot(x - S.W / 2, y - 530) < 220) this.held = true;
  }
  up() { this.held = false; }
  naming() {
    this.step = 'name'; const b = el('div', 'names'); b.append(el('h1', '', 'Jak se bude jmenovat?')); const r = el('div', 'nameg'); const ok = btn('big go', `<span>Hotovo</span>${I.next}`, () => this.finish()); ok.style.visibility = 'hidden';
    NAMES.forEach(n => { const q = btn('nameb', n, () => { st.dragon.name = n; r.querySelectorAll('.on').forEach(e => e.classList.remove('on')); q.classList.add('on'); ok.style.visibility = 'visible'; say(n, { caption: false }); }); r.append(q); }); b.append(r, ok); show(b); say('Jak se bude dráček jmenovat? Ťukni na jméno.', { caption: false });
  }
  finish() { this.step = 'light'; show(); sfx.fanfare(); st.intro = true; save(); say('Dráčkův plamen sílí, když se soustředíš. Společně rozsvítíme maják a najdeme ztracené ostrovy!', { then: () => { if (this.step === 'light' && document.querySelector('#ui .topbar') === null) home(); } }); }
}
export function intro() {
  const s = new Intro(); s.step = 'light'; setScene(s); s.lit = 0; s.update = function (dt: number) { this.t += dt; }; const b = el('div', 'splash'); 
  b.append(el('h1', 'logo', 'Dračí maják'), btn('big go', `${I.play}<span>Začít příběh</span>`, () => { const n = new Intro(); setScene(n); show(); music('noc'); musicFocus(0.4); say('Daleko na moři stojí starý maják. Jeho světlo zhaslo a ostrovy zmizely v mlze. Ale podívej, zůstala tu dračí vajíčka! Vyber si jedno.'); })); show(b);
}
