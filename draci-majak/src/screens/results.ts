import { S, btn, el, pick, setScene, show } from '../core/engine';
import { GameId, Outcome, keeper, minutesLeft, nextCreature, rank } from '../core/logic';
import { music, musicFocus, sfx } from '../core/audio';
import { say } from '../core/voice';
import { st } from '../core/store';
import { ALBUM, albumCreature } from '../art/creatures';
import { I } from '../ui/icons';
import { INFO, plural, thumb } from './common';
import { Stage } from './stage';
import { afterMission } from './voyage';
import { home } from './home';
import { play, playStorm } from './play';
import { sleep } from './sleep';
import { map } from './map';

const PRAISE = { 3: ['Tři hvězdy! Dráček září pýchou.', 'Skvělá práce! Soustředění drželo až do konce.', 'Paráda! Přesně a v klidu.'], 2: ['Dvě hvězdy! Jde to pořád líp.', 'Dobrá práce! Trpělivost se vyplatila.', 'Výborně! Další úroveň čeká.'], 1: ['Mise je hotová. Každý pokus dráčka posílí.', 'Dobře, že to nevzdáváme. Zkusíme to znovu v klidu.', 'Hotovo! Teď už víme, na co si dát pozor.'] };
export function results(id: GameId, level: number, o: Outcome, voyage: boolean) {
  const sc = new Stage(); sc.mood = o.stars > 1 ? 'happy' : 'calm'; setScene(sc); music('domov'); musicFocus(0.5);
  const card = el('div', 'result'), stars = el('div', 'stars'); for (let i = 0; i < 3; i++) stars.append(el('span', i < o.stars ? 'on' : '', I.star));
  const k = keeper(st.xp), lvl = el('div', 'lvl'); const from = (o.keeperTo > o.keeperFrom ? 0 : Math.max(0, k.into - o.xp)) / k.need;
  lvl.innerHTML = `<div class="badge">${k.n}</div><div class="barwrap"><div class="barlab"><b>${rank(k.n)}</b><span>+${o.xp}</span></div><div class="bar"><i style="width:${from * 100}%"></i></div></div><div class="gain">${I.pearl}<b>+${o.pearls}</b></div>`;
  const news = el('div', 'news');
  const row = (cls: string, icon: string | HTMLElement, h: string) => { const r = el('div', 'nrow ' + cls); const ic = el('div', 'nic'); if (typeof icon === 'string') ic.innerHTML = icon; else { ic.append(icon); ic.classList.add('pic'); } r.append(ic, el('div', '', h)); news.append(r); };
  if (o.jump) row('hot', I.bolt, `<b>Dračí skok!</b> Rovnou úroveň ${o.level}`); else if (o.levelUp) row('hot', I.star, `<b>Úroveň ${o.level}</b> ${INFO[id].name}`); else if (o.wind) row('', I.wind, '<b>Fouká pomocný vítr.</b> Příště to půjde snáz.'); else if (o.improved) row('hot', I.star, '<b>Víc hvězd než minule!</b>');
  if (o.record) row('hot', I.glass, `<b>Rekord soustředění: ${o.focus} s</b> (dřív ${o.prevFocus} s)`); else row('', I.glass, `Soustředění bez přerušení: <b>${o.focus} s</b>`);
  for (const c of o.creatures) { const e = ALBUM.find(a => a.id === c)!; row('hot', thumb(74, 74, g => albumCreature(g, e, 0, 0, 62, 0, true)), `<b>Nový tvor: ${e.name}!</b>`); }
  const nc = nextCreature(st, id); if (!o.creatures.length && nc) { const e = ALBUM.find(a => a.id === id + nc.index)!; row('', thumb(74, 74, g => albumCreature(g, e, 0, 0, 62, 0, false)), nc.level === 20 && nc.left <= 1 ? 'Legenda čeká na 2 hvězdy v úrovni 20' : `Ještě ${nc.left} ${plural(nc.left, 'úroveň', 'úrovně', 'úrovní')} a poznáš nového tvora`); }
  if (o.rankUp) row('hot', I.star, `<b>Nová hodnost: ${o.rankUp}!</b>`);
  if (o.storm) row('storm', I.bolt, '<b>Blíží se Velká bouře!</b> Dráček může vyrůst.');
  const acts = el('div', 'acts'); const out = minutesLeft(st) <= 0;
  if (voyage) acts.append(btn('big go', `<span>Dál</span>${I.next}`, () => afterMission()));
  else { if (!out) acts.append(btn('big go', `${I.play}<span>${o.levelUp ? 'Další úroveň' : 'Ještě jednou'}</span>`, () => afterMission(() => play(id)))); acts.append(btn('soft', `${I.map}<span>Mapa</span>`, () => (out ? sleep() : map()))); }
  card.append(el('h2', '', `${INFO[id].name} · úroveň ${level}`), stars, lvl, news, acts); show(card);
  [...stars.children].forEach((s, i) => { if (i < o.stars) window.setTimeout(() => { if (!card.isConnected) return; s.classList.add('pop'); sfx.star(i); sc.hop = 0.6; }, 350 + i * 420); });
  window.setTimeout(() => { const b = card.querySelector<HTMLElement>('.bar i'); if (b) b.style.width = `${(k.into / k.need) * 100}%`; }, 1500);
  let msg = pick(PRAISE[o.stars]); if (o.creatures.length) msg = `Podívej! ${ALBUM.find(a => a.id === o.creatures[0])!.name} se přidává do alba.`; else if (o.record) msg = 'Nový rekord! Tak dlouhé soustředění tu ještě nebylo.'; else if (o.jump) msg = 'Dračí skok! Přeskakujeme jednu úroveň.'; if (o.storm) msg += ' A na obzoru se zvedá velká bouře.';
  window.setTimeout(() => { if (card.isConnected) { say(msg, { caption: false }); if (o.levelUp) sc.fx.burst(S.W * 0.2, 420, 40, ['#ffd166', '#ff7a59', '#5fe0c5', '#ffffff'], { kind: 1, speed: 480, up: 200, life: 1.4 }); } }, 1400);
}
const STAGE_NAMES = ['mládě', 'dráček', 'mladý drak', 'silný drak', 'velký drak', 'dračí mistr'];
export function stormDone(grew: boolean) {
  const sc = new Stage('noc', 0.5); setScene(sc); music('domov'); sc.mood = grew ? 'happy' : 'calm'; const box = el('div', 'stormend'); 
  if (grew) { sc.from = st.dragon.stage - 1; sc.grow = 0.01; sfx.grow(); window.setTimeout(() => { sfx.fanfare(); sc.hop = 1.6; sc.fx.burst(S.W / 2, 430, 80, ['#ffd166', '#fff3b8', '#ff7a59', '#5fe0c5'], { kind: 1, speed: 640, up: 160, life: 1.8, r: 11 }); }, 1700); box.append(el('h1', '', `Dráček ${st.dragon.name} vyrostl!`), el('p', '', `Teď je to ${STAGE_NAMES[st.dragon.stage]}. Bouře je pryč.`)); say(`Bouře je pryč a dráček ${st.dragon.name} vyrostl! To dokázalo tvoje soustředění.`, { caption: false }); }
  else { box.append(el('h1', '', 'Bouře se zatím drží'), el('p', '', 'Nic jsme neztratili. Zkusíme to, až budeme odpočatí.')); say('Bouře se zatím drží. Nic jsme neztratili, zkusíme to příště.', { caption: false }); }
  const a = el('div', 'acts'); if (!grew && minutesLeft(st) > 0) a.append(btn('soft', `${I.bolt}<span>Zkusit znovu</span>`, playStorm)); a.append(btn('big go', `${I.home}<span>Na maják</span>`, home)); box.append(a); show(box);
}
