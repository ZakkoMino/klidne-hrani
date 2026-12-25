import { S, Scene, add, btn, el, setScene, show } from '../core/engine';
import { G, TAU, clamp, ell, glow } from '../core/gfx';
import { timerResult } from '../core/logic';
import { music, sfx } from '../core/audio';
import { hush, say } from '../core/voice';
import { st, save } from '../core/store';
import { dragonSit, egg } from '../art/dragon';
import { clouds, rockIsland, sea, sky, vignette } from '../art/world';
import { I } from '../ui/icons';
import { backBtn, look, modal, plural } from './common';
import { Stage } from './stage'; import { home } from './home';

/** Tichá hlídka: časovač na skutečnou práci (úkol, čtení, skládání). Tablet leží stranou – most mezi hrou a školou. */
export function timer() {
  const sc = new Stage('noc', 0.24); sc.mood = 'calm'; setScene(sc); music('domov'); let min = st.timer.min;
  const c = el('div', 'tcard'), n = el('div', 'tnum'), upd = () => { n.innerHTML = `<b>${min}</b><span>${plural(min, 'minuta', 'minuty', 'minut')}</span>`; };
  const pickRow = el('div', 'tpick'); pickRow.append(btn('round soft2', '−', () => { min = Math.max(3, min - 1); upd(); }, 'Méně'), n, btn('round soft2', '+', () => { min = Math.min(25, min + 1); upd(); }, 'Více')); upd();
  c.append(el('h2', '', 'Tichá hlídka'), el('p', '', 'Vezmi si úkol, knížku nebo stavebnici. Tablet polož stranou. Dráček bude zahřívat perlové vajíčko, dokud pracuješ.'), pickRow, btn('big go', `${I.play}<span>Začít</span>`, () => run(min)));
  const good = st.timer.recs.filter(r => r.how === 'sam').sort((a, b) => b.min - a.min)[0]; if (good) c.append(el('p', 'hintline', `Nejdelší samostatná hlídka: ${good.min} min`));
  show(backBtn(home), c); if (!st.seen.timer) { st.seen.timer = true; say('Tichá hlídka je na opravdovou práci. Tablet polož stranou a pracuj, dokud nezazní gong.'); }
}
class Watch implements Scene {
  t = 0; t0 = Date.now(); done = false; constructor(public min: number) {}
  k() { return clamp((Date.now() - this.t0) / (this.min * 60000)); }
  update(dt: number) { this.t += dt; if (!this.done && this.k() >= 1) { this.done = true; sfx.gong(); window.setTimeout(() => sfx.gong(), 2600); ask(this.min); } }
  draw(g: G) {
    const W = S.W, t = this.t * 0.5, k = this.k(), x = W / 2; sky(g, W, 800, 'noc', t, 540); clouds(g, W, 'noc', t, 80, 260, 4, 0.2); sea(g, W, 800, 'noc', t, 540, 0.6); rockIsland(g, x, 752, 620, 170);
    glow(g, '#ffd166', x + 96, 560, 90 + k * 170, 0.15 + k * 0.5); egg(g, x + 100, 640, 0.95, st.dragon.color, k >= 1 ? 0.8 : 0, t); dragonSit(g, x - 70, 652, 1.15, look(), { t, mood: k >= 1 ? 'happy' : 'sleepy' });
    g.fillStyle = 'rgba(5,8,32,.42)'; g.fillRect(0, 0, W, 800); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.12)'; ell(g, x, 230, 104); g.stroke(); g.strokeStyle = '#ffd166'; g.beginPath(); g.arc(x, 230, 104, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.002, k)); g.stroke(); glow(g, '#ffd166', x, 230, 80, 0.25 + k * 0.4); vignette(g, W, 800, 0.6);
  }
}
let lockW: { release(): Promise<void> } | null = null;
function run(min: number) {
  hush(); music('ticho'); setScene(new Watch(min)); say('Hlídka začíná. Pusť se do práce, já hlídám čas.');
  (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then(l => { lockW = l; }).catch(() => {});
  show(btn('round pause', I.close, () => { const { w, p } = modal('mid', el('h2', '', 'Skončit hlídku?')); p.append(btn('big go', `${I.play}<span>Hlídat dál</span>`, () => w.remove()), btn('soft', '<span>Skončit</span>', () => { void lockW?.release(); home(); })); add(w); }, 'Skončit'));
}
function ask(min: number) {
  void lockW?.release(); lockW = null; const { w, p } = modal('mid ask', el('h2', '', 'Hlídka skončila! Jak to šlo?'), el('p', '', 'Odpovězte společně s rodičem.'));
  const f = (how: 'sam' | 'pomoc' | 'ne') => { const r = timerResult(st, min, how); save(); const s = new Stage('noc', 0.5); s.mood = how === 'ne' ? 'calm' : 'happy'; setScene(s); if (how !== 'ne') { sfx.fanfare(); s.hop = 1.2; s.fx.burst(S.W / 2, 420, 50, ['#ffd166', '#fff3b8', '#ff7a59'], { kind: 1, speed: 520, up: 160, life: 1.5 }); }
    const b = el('div', 'stormend'); b.append(el('h1', '', how === 'ne' ? 'Nevadí, zítra kratší hlídka' : `${min} ${plural(min, 'minuta', 'minuty', 'minut')} práce!`), el('p', 'pearlgain', r.pearls ? `${I.pearl}<b>+${r.pearls}</b>` : `Příště zkusíme ${r.next} min.`)); const a = el('div', 'acts'); a.append(btn('big go', `${I.home}<span>Na maják</span>`, home)); b.append(a); show(b); say(how === 'sam' ? `Samostatná práce! Příště zkusíme ${r.next} ${plural(r.next, 'minutu', 'minuty', 'minut')}.` : how === 'pomoc' ? 'Hlídka je hotová. Připomenutí nevadí, důležité je vrátit se k práci.' : 'Nevadí. Příště začneme kratší hlídkou.', { caption: false }); };
  p.append(btn('big go', '<span>Bez připomínání</span>', () => f('sam')), btn('soft', '<span>S připomenutím</span>', () => f('pomoc')), btn('soft', '<span>Dnes to nešlo</span>', () => f('ne'))); add(w); say('Hlídka skončila! Jak to šlo?', { caption: false });
}
