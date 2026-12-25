import { btn, el, setScene, show } from '../core/engine';
import { music, waves } from '../core/audio';
import { say } from '../core/voice';
import { save } from '../core/store';
import { I } from '../ui/icons';
import { Stage } from './stage'; import { home } from './home';
/** Denní čas vypršel: klidné zakončení bez trestu a bez lákání k dalšímu hraní. */
export function sleep() { save(); const s = new Stage('noc', 0.5); s.mood = 'sleepy'; setScene(s); music('ticho'); waves(0.4); const b = el('div', 'stormend'); b.append(el('h1', '', 'Dráček usnul'), el('p', '', 'Dnes už máme hotovo. Zítra zase vyplujeme.')); const a = el('div', 'acts'); a.append(btn('big go', `${I.home}<span>Dobrou noc</span>`, () => { waves(0); home(); })); b.append(a); show(b); say('Dráček usnul. Dnes už máme hotovo. Teď je čas na opravdové dobrodružství venku nebo na odpočinek.', { caption: false }); }
