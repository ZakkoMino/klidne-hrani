import { S, btn, el } from '../core/engine';
import { G, getPixelScale } from '../core/gfx';
import { GameId } from '../core/logic';
import { DragonLook } from '../art/dragon';
import { st } from '../core/store';
import { I } from '../ui/icons';

export const look = (): DragonLook => ({ color: st.dragon.color, stage: st.dragon.stage, hat: st.dragon.hat, neck: st.dragon.neck, flame: st.dragon.flame });
export const INFO: Record<GameId, { name: string; skill: string; parent: string; color: string }> = {
  hlidka: { name: 'Noční hlídka', skill: 'dlouhé soustředění', parent: 'Bdělost (sustained attention)', color: '#5a6be0' },
  let: { name: 'Dračí let', skill: 'umět se zastavit', parent: 'Brzda impulzů (inhibice)', color: '#f0789a' },
  jeskyne: { name: 'Hudební jeskyně', skill: 'paměť', parent: 'Pracovní paměť', color: '#1fa89c' },
  trideni: { name: 'Přístav pokladů', skill: 'změna plánu', parent: 'Pružnost myšlení', color: '#e08a3c' },
  koraly: { name: 'Korálová zahrada', skill: 'pozorné hledání', parent: 'Výběrová pozornost', color: '#2596d1' },
  sepot: { name: 'Šepot moře', skill: 'naslouchání', parent: 'Sluchová pozornost', color: '#8a76d6' },
  dalekohled: { name: 'Dalekohled', skill: 'dálka a blízko', parent: 'Dálka–blízko s plakátem', color: '#4660a8' },
};
/** Malý obrázek v DOM kreslený stejným kódem jako scéna. */
export function thumb(w: number, h: number, draw: (g: G) => void, cls = ''): HTMLCanvasElement {
  const c = document.createElement('canvas'), k = Math.max(1, getPixelScale()) * 1.1; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; if (cls) c.className = cls;
  const g = c.getContext('2d')!; g.scale(k, k); g.translate(w / 2, h / 2); draw(g); return c;
}
export const backBtn = (f: () => void) => btn('round back', I.back, f, 'Zpět');
export const pearls = () => { const e = el('div', 'pearls', `${I.pearl}<b>${st.pearls}</b>`); e.setAttribute('aria-label', `Perly: ${st.pearls}`); return e; };
export function modal(cls: string, ...kids: (HTMLElement | string)[]) { const w = el('div', 'veil'), p = el('div', 'panel ' + cls); kids.forEach(k => p.append(typeof k === 'string' ? el('div', '', k) : k)); w.append(p); return { w, p }; }
export const half = () => S.W / 2;
export const plural = (n: number, a: string, b: string, c: string) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
