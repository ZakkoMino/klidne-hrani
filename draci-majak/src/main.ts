import { S, getScene, onTap, start } from './core/engine';
import { audioInit, audioState, hold, renderListen, sfx } from './core/audio';
import { hush, native } from './core/voice';
import { load, save, st, replace } from './core/store';
import * as logic from './core/logic';
import { home } from './screens/home';
import { intro } from './screens/intro';
import { Play, play, playStorm } from './screens/play';
import { parents } from './screens/parents';

// Starší WebView neumí roundRect.
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x: number, y: number, w: number, h: number, r?: number | DOMPointInit | (number | DOMPointInit)[]) { const q = typeof r === 'number' ? r : 0; this.moveTo(x + q, y); this.arcTo(x + w, y, x + w, y + h, q); this.arcTo(x + w, y + h, x, y + h, q); this.arcTo(x, y + h, x, y, q); this.arcTo(x, y, x + w, y, q); this.closePath(); };
load(); start(document.getElementById('c') as HTMLCanvasElement);
window.addEventListener('pointerdown', audioInit, true); onTap(sfx.tap); if (native) audioInit();
const pauseIfPlaying = () => { const s = getScene() as unknown as { pause?: () => void }; s?.pause?.(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hush(); pauseIfPlaying(); hold(true); } else if (S.running) hold(false); });
window.addEventListener('pagehide', save);
/** Tlačítko Zpět v Androidu: nejdřív zavřít okno, pak pauza, pak domů; teprve z domova ven. */
(window as unknown as { __back: () => boolean }).__back = () => {
  const s = getScene(), v = document.querySelector<HTMLElement>('#ui .veil:last-child'); if (v && S.running) { v.remove(); return true; } if (v) return true;
  if ((s as unknown as Play)?.pause) { pauseIfPlaying(); return true; } const b = document.querySelector<HTMLButtonElement>('#ui .back'); if (b) { b.click(); return true; } return false;
};
void document.fonts.load('800 30px "Baloo 2"').finally(() => (st.intro ? home() : intro()));
// Testovací háčky se zapínají jen parametrem adresy; v aplikaci se nepoužívají.
if (location.hash === '#qa') Object.assign(window, { qa: { S, getScene, st: () => st, replace, play, playStorm, home, parents, logic, audioState, renderListen } });
