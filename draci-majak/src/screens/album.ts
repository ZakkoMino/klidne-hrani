import { S, add, btn, el, setScene, show } from '../core/engine';
import { ALBUM, albumCreature } from '../art/creatures';
import { st, save } from '../core/store';
import { say } from '../core/voice';
import { I } from '../ui/icons';
import { INFO, backBtn, modal, thumb } from './common';
import { Stage } from './stage'; import { home } from './home';
import { GameId } from '../core/logic';
export function album() {
  setScene(new Stage('den', -0.5)); const grid = el('div', 'album'); const n = st.creatures.length; grid.style.width = Math.min(1180, S.W - 60) + 'px';
  for (const e of ALBUM) { const k = st.creatures.includes(e.id), c = btn('acard' + (k ? '' : ' no') + (e.legend ? ' leg' : ''), '', () => { if (!k) { say(`Tenhle tvor čeká na ostrově ${INFO[e.game as GameId].name}. Objeví se na úrovni ${e.level}.`); return; } const { w, p } = modal('mid', thumb(260, 230, g => albumCreature(g, e, 0, 0, 200, 0, true)), el('h2', '', e.name), el('p', 'fact', e.fact)); p.append(btn('round again', I.sound, () => say(e.fact, { caption: false }), 'Přečíst'), btn('round x', I.close, () => w.remove(), 'Zavřít')); add(w); say(`${e.name}. ${e.fact}`, { caption: false }); }, k ? e.name : 'Neznámý tvor'); c.append(thumb(112, 100, g => albumCreature(g, e, 0, 0, 82, 0, k)), el('span', '', k ? e.name : '?')); if (st.fresh.includes(e.id)) c.append(el('i', 'dot')); grid.append(c); }
  show(backBtn(home), el('h1', 'title', `Album tvorů <small>${n} / ${ALBUM.length}</small>`), grid); st.fresh = []; save();
}
