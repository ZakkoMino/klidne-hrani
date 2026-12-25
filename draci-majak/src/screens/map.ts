import { S, Scene, add, btn, el, setScene, show } from '../core/engine';
import { G, dist, fillEll, glow, lerp } from '../core/gfx';
import { CREATURE_LEVELS, GameId, MAX_LEVEL, minutesLeft } from '../core/logic';
import { music, musicFocus, sfx } from '../core/audio';
import { say } from '../core/voice';
import { st } from '../core/store';
import { clouds, fogBank, sea } from '../art/world';
import { isle } from '../art/isles';
import { ALBUM, albumCreature } from '../art/creatures';
import { I } from '../ui/icons';
import { INFO, backBtn, modal, thumb } from './common';
import { home } from './home'; import { afterMission } from './voyage'; import { play } from './play';

const POS: [GameId, number, number][] = [['hlidka', 0.17, 250], ['let', 0.42, 205], ['jeskyne', 0.7, 235], ['sepot', 0.85, 480], ['koraly', 0.58, 500], ['trideni', 0.27, 540]];
class MapScene implements Scene {
  t = 0; hot = ''; list = [...POS, ...(st.settings.poster ? [['dalekohled', 0.5, 690] as [GameId, number, number]] : [])];
  update(dt: number) { this.t += dt; }
  draw(g: G) {
    const W = S.W, t = this.t; sea(g, W, 800, 'den', t * 0.6, -40, 0.7); g.fillStyle = 'rgba(12,50,120,.16)'; g.fillRect(0, 0, W, 800);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([2, 17]); g.beginPath(); this.list.forEach(([, x, y], i) => { const px = x * W, py = y + 50; if (!i) g.moveTo(px, py); else { const p = this.list[i - 1]; g.quadraticCurveTo((p[1] * W + px) / 2, (p[2] + 50 + py) / 2 + 46, px, py); } }); g.stroke(); g.setLineDash([]);
    this.list.forEach(([id, x, y], i) => { const lv = st.games[id].level, px = x * W, py = y; fillEll(g, 'rgba(255,255,255,.18)', px, py + 56, 150, 32); if (st.voyage.list[st.voyage.done] === id) glow(g, '#ffe28a', px, py, 190, 0.45 + Math.sin(t * 3) * 0.1); isle(g, id, px, py, id === 'dalekohled' ? 0.9 : 1.22, t, st.paint); if (id !== 'dalekohled') fogBank(g, px + 20, py + 26, 210, 74, lerp(0.62, 0, Math.min(1, (lv - 1) / 11)), t, i + 1); });
    clouds(g, W, 'den', t, 60, 640, 3, 0.35);
  }
  down(x: number, y: number) { const q = this.list.find(p => dist(p[1] * S.W, p[2] + 14, x, y) < 128); if (q) { sfx.tap(); panel(q[0]); } }
}
const medal = (id: GameId) => { const l = st.games[id].level; return l >= 20 ? 'diamant' : l >= 15 ? 'zlato' : l >= 10 ? 'stribro' : l >= 5 ? 'bronz' : ''; };
export function map() {
  const sc = new MapScene(); setScene(sc); music('more'); musicFocus(0.3); show(backBtn(home), el('h1', 'title', 'Mapa ostrovů'));
  for (const [id, x, y] of sc.list) { const l = el('div', 'isl', `<b>${INFO[id].name}</b><span class="lv ${medal(id)}">${I.star}${st.games[id].level}</span>`); l.style.left = x * S.W + 'px'; l.style.top = y + (id === 'dalekohled' ? 52 : 78) + 'px'; add(l); }
  if (!st.seen.map) { st.seen.map = true; say('Mlha mizí, když na ostrově postupuješ. Ťukni na ostrov!'); }
}
function panel(id: GameId) {
  const gs = st.games[id], out = minutesLeft(st) <= 0; let sel = gs.level; const inf = INFO[id];
  const path = el('div', 'path'); const go = btn('big go', '', () => { const f = () => play(id, { level: sel }); afterMission(f); }); const label = () => { go.innerHTML = `${I.play}<span>Úroveň ${sel}</span>`; };
  for (let l = 1; l <= MAX_LEVEL; l++) { const b = gs.best[l] ?? 0, open = l <= gs.level, n = btn(`node${open ? ' open' : ''}${l === gs.level ? ' cur' : ''}`, `<b>${l}</b><span>${[0, 1, 2].map(i => `<i class="${i < b ? 'on' : ''}">${I.star}</i>`).join('')}</span>`, () => { if (!open) return; sel = l; path.querySelectorAll('.cur').forEach(q => q.classList.remove('cur')); n.classList.add('cur'); label(); }, `Úroveň ${l}`); if (!open) n.disabled = true; if (CREATURE_LEVELS.includes(l) && id !== 'dalekohled' && !st.creatures.includes(id + CREATURE_LEVELS.indexOf(l))) n.append(el('em', 'gift')); path.append(n); }
  const cr = el('div', 'crow'); ALBUM.filter(a => a.game === id).forEach(e => { const k = st.creatures.includes(e.id), d = el('div', 'cr'); d.append(thumb(92, 92, g => albumCreature(g, e, 0, 0, 76, 0, k)), el('span', '', k ? e.name : `úroveň ${e.level}`)); cr.append(d); });
  label(); const { w, p } = modal('isleP', el('h2', '', inf.name), el('p', 'skill', `Trénuje: ${inf.skill}${gs.focus ? ` · nejdelší soustředění ${gs.focus} s` : ''}`), path, cr); const acts = el('div', 'acts'); if (out) acts.append(el('p', 'hintline', 'Dráček odpočívá. Zítra zase vyplujeme.')); else acts.append(go); p.append(acts, btn('round x', I.close, () => w.remove(), 'Zavřít')); add(w);
}
