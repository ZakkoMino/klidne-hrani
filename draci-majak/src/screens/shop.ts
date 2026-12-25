import { btn, el, setScene, show } from '../core/engine';
import { ITEMS, Item, buyOrWear } from '../core/logic';
import { st, save } from '../core/store';
import { sfx } from '../core/audio';
import { say } from '../core/voice';
import { dragonSit, flame, hat } from '../art/dragon';
import { lighthouse } from '../art/world';
import { I } from '../ui/icons';
import { backBtn, look, pearls, thumb } from './common';
import { Stage } from './stage'; import { home } from './home';
const TABS: [Item['kind'], string][] = [['hat', 'Čepice'], ['neck', 'Ozdoby'], ['flame', 'Plameny'], ['paint', 'Maják']];
class ShopScene extends Stage { draw(g: CanvasRenderingContext2D) { super.draw(g); } }
export function shop() { const sc = new ShopScene('zapad', 0.2); sc.mood = 'calm'; setScene(sc); view('hat', sc); }
function view(kind: Item['kind'], sc: Stage) {
  const box = el('div', 'shop'), tabs = el('div', 'tabs'), grid = el('div', 'goods'); for (const [k, l] of TABS) tabs.append(btn(k === kind ? 'tab on' : 'tab', l, () => view(k, sc)));
  for (const it of ITEMS.filter(i => i.kind === kind)) {
    const own = st.owned.includes(it.id), worn = (kind === 'paint' ? st.paint : st.dragon[kind]) === it.key, can = own || st.pearls >= it.price;
    const c = btn(`good${worn ? ' worn' : ''}${can ? '' : ' far'}`, '', () => { const r = buyOrWear(st, it.id); if (r === 'poor') { sfx.soft(); say(`Ještě chybí ${it.price - st.pearls} perel. Za každou misi nějaké získáš.`); return; } save(); if (r === 'bought') { sfx.fanfare(); sc.hop = 1.2; sc.mood = 'happy'; } else { sfx.good(2); sc.hop = 0.5; } view(kind, sc); }, it.name);
    c.append(thumb(130, 104, g => { if (it.kind === 'hat') { if (it.key === 'none') none(g); else hat(g, it.key, 0, it.key === 'carodej' ? 44 : it.key === 'potapec' ? -12 : it.key === 'sluchatka' ? -14 : 26, it.key === 'carodej' ? 0.92 : 1); } else if (it.kind === 'neck') { if (it.key === 'none') none(g); else { g.beginPath(); g.roundRect(-62, -50, 124, 100, 18); g.clip(); g.fillStyle = '#bfe3f5'; g.fillRect(-65, -52, 130, 104); g.scale(1.05, 1.05); dragonSit(g, 0, 64, 1, { ...look(), hat: 'none', neck: it.key, stage: 0 }, { t: 1, shadow: false }); } } else if (it.kind === 'flame') flame(g, 0, 22, 27, it.key, 1); else lighthouse(g, 0, 50, 0.27, it.key, 0.7, 1); }), el('span', 'nm', it.name), el('span', 'pr', worn ? `${I.check}Má na sobě` : own ? 'Vzít si' : `${I.pearl}${it.price}`)); if (worn && kind === 'paint') c.querySelector('.pr')!.innerHTML = `${I.check}Na majáku`; grid.append(c);
  }
  box.append(tabs, grid); show(backBtn(home), el('h1', 'title', 'Krámek'), pearls(), box);
}
const none = (g: CanvasRenderingContext2D) => { g.strokeStyle = '#a9b4d6'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.moveTo(-18, 18); g.lineTo(18, -18); g.stroke(); };
