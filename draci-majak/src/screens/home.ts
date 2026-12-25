import { S, Scene, btn, el, pick, setScene, show } from '../core/engine';
import { G, clamp, fillEll, glow, lerp, star5 } from '../core/gfx';
import { keeper, minutesLeft, nextStorm, rank, rollDay, stormReady } from '../core/logic';
import { music, musicFocus, sfx } from '../core/audio';
import { say } from '../core/voice';
import { save, st } from '../core/store';
import { FLAMES, dragonSit } from '../art/dragon';
import { beam, clouds, lighthouse, palm, rockIsland, sea, ship, sky } from '../art/world';
import { isle } from '../art/isles';
import { I } from '../ui/icons';
import { INFO, look, pearls, thumb } from './common';
import { startVoyage } from './voyage';
import { playStorm } from './play';
import { map } from './map'; import { album } from './album'; import { shop } from './shop'; import { timer } from './timer'; import { gate } from './parents';

const HELLO = ['Ahoj! Dneska vyplujeme?', 'Svítíme! Moře je klidné.', 'Hihi, to lechtá!', 'Můj plamen sílí, když se soustředíš.', 'Když přiletí Rušil, nadechni se a pokračuj.', 'Pojď, ostrovy čekají!'];
const SKY = [[0, 60], [90, 8], [188, 44], [262, -10], [352, 34]];
class Home implements Scene {
  t = 0; hop = 0; tired = minutesLeft(st) <= 0; chat = 0;
  update(dt: number) { this.t += dt; this.hop = Math.max(0, this.hop - dt); }
  get ix() { return Math.min(S.W * 0.3, (S.W - 560) / 2); }
  draw(g: G) {
    const W = S.W, t = this.t, x = this.ix, lit = this.tired ? 0.25 : lerp(0.3, 1, st.voyage.done / 3), fc = FLAMES[st.dragon.flame]?.[1] ?? '#ffc94d';
    sky(g, W, 800, 'noc', t, 520); clouds(g, W, 'noc', t, 70, 300, 5, 0.3);
    // souhvězdí z dokončených výprav
    const sx = W * 0.5, sy = 118, n = st.sky.count; g.lineWidth = 3; g.strokeStyle = 'rgba(255,230,160,.55)'; g.beginPath(); for (let i = 0; i < n; i++) g[i ? 'lineTo' : 'moveTo'](sx + SKY[i][0], sy + SKY[i][1]); g.stroke();
    SKY.forEach(([a, b], i) => { const on = i < n; if (on) glow(g, '#ffe28a', sx + a, sy + b, 34, 0.8); g.fillStyle = on ? '#fff3b8' : 'rgba(255,255,255,.22)'; star5(g, sx + a, sy + b, on ? 13 + Math.sin(t * 2 + i) * 1.5 : 10, 0.42); g.fill(); });
    for (let i = 0; i < Math.min(st.sky.total, 9); i++) { g.fillStyle = '#ffd166'; star5(g, sx + i * 24, sy + 104, 8, 0.45); g.fill(); }
    ship(g, W * 0.62 + Math.sin(t * 0.08) * 90, 548, 0.42, { t, lamp: 0.8 }); sea(g, W, 800, 'noc', t, 520);
    beam(g, x - 118, 218, Math.sin(t * 0.32) * 0.34 - 0.02, 1100, 0.13, '#ffe9b0', lit * 1.1);
    rockIsland(g, x, 742, 760, 250); palm(g, x - 262, 596, 1.35, t); lighthouse(g, x - 118, 566, 1.22, st.paint, lit, t, fc);
    const j = Math.abs(Math.sin(this.hop * 7)) * 52 * clamp(this.hop); dragonSit(g, x + 120, 690 - j, 1.5, look(), { t, mood: this.tired ? 'sleepy' : this.hop > 0 ? 'happy' : 'calm', arms: this.hop > 0 ? 1 : 0.05, mouth: this.hop > 0.3 ? 0.7 : 0, wing: this.hop > 0 ? 0.9 : 0.35 });
    if (stormReady(st) && !this.tired) { for (let i = 0; i < 4; i++) fillEll(g, `rgba(60,50,110,${0.5})`, W - 150 + i * 60 - 60, 250 + Math.sin(t + i) * 5, 70, 34); }
  }
  down(x: number, y: number) { if (Math.abs(x - this.ix - 120) < 140 && y > 330 && y < 710) { this.hop = 1; sfx.giggle(); say(this.tired ? 'Chrrr… Dráček odpočívá. Zítra zase vyplujeme.' : HELLO[this.chat++ % HELLO.length]); } }
}
export function home() {
  rollDay(st); save(); const sc = new Home(); setScene(sc); music('domov'); musicFocus(0.35);
  const k = keeper(st.xp), v = st.voyage, ns = nextStorm(st), storm = stormReady(st);
  const top = el('div', 'topbar'), who = el('div', 'who', `<div class="badge">${k.n}</div><div class="barwrap"><div class="barlab"><b>${rank(k.n)}</b></div><div class="bar"><i style="width:${(k.into / k.need) * 100}%"></i></div></div>`); top.append(who, pearls(), btn('round small', I.lock, gate, 'Pro rodiče'));
  const card = el('div', 'voy'); const done = v.done >= v.list.length;
  card.append(el('h2', '', sc.tired ? 'Dnes už stačí' : done ? 'Výprava hotová!' : 'Dnešní výprava'));
  const list = el('div', 'chips'); v.list.forEach((g, i) => { const c = el('div', 'chip' + (i < v.done ? ' ok' : i === v.done ? ' now' : '')); c.append(thumb(124, 96, q => isle(q, g, 0, 6, 0.56, 1, st.paint)), el('span', '', INFO[g].name)); if (i < v.done) c.append(el('i', 'tick', I.check)); list.append(c); }); card.append(list);
  if (storm && !sc.tired) card.append(btn('big storm', `${I.bolt}<span>Velká bouře!</span>`, playStorm));
  if (!done && !(sc.tired && v.done === 0)) card.append(btn('big go', `${I.play}<span>${v.done ? 'Pokračovat' : 'Vyplout'}</span>`, startVoyage));
  else if (done && !v.chest) card.append(btn('big go', `<span>Otevřít truhlu</span>`, startVoyage));
  else if (!sc.tired) card.append(el('p', 'hintline', storm ? 'Bouře čeká na tebe.' : 'Volná plavba: vyber si ostrov na mapě.'));
  else card.append(el('p', 'hintline', 'Zítra zase vyplujeme.'));
  if (!storm && ns) card.append(el('p', 'grow', `Dráček vyroste, až bude strážce na úrovni <b>${ns}</b>`));
  const nav = el('div', 'nav'); const nb = (ic: string, l: string, f: () => void, dot = false) => { const b = btn('navb', `${ic}<span>${l}</span>`, f); if (dot) b.append(el('i', 'dot')); return b; };
  nav.append(nb(I.map, 'Mapa', map), nb(I.book, 'Album', album, st.fresh.length > 0), nb(I.bag, 'Krámek', shop), nb(I.glass, 'Tichá hlídka', timer)); show(top, card, nav);
  if (!st.seen.home) { st.seen.home = true; save(); say('Tady bydlíme! Ťukni na Vyplout a začne první výprava.'); } else if (storm && !sc.tired) say(pick(['Blíží se Velká bouře! Když ji zvládneme, dráček vyroste.', 'Slyšíš hrom? Velká bouře čeká na strážce majáku.']));
}
