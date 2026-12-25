import { duckMusic } from './audio';
import { add, el } from './engine';
/** Most do Android aplikace (MainActivity.java). V prohlížeči chybí a použije se Web Speech. */
interface Bridge { speak(t: string): void; stop(): void; save(json: string): void; load(): string; vibrate(ms: number): void; voiceState(): string }
export const native = (window as unknown as { DraciMajak?: Bridge }).DraciMajak;
export const voice = { on: true, last: '' };
let bubble: HTMLElement | null = null, hide = 0;
let doneCb: (() => void) | null = null, guard = 0;
const finish = () => { clearTimeout(guard); duckMusic(false); const f = doneCb; doneCb = null; f?.(); };
(window as unknown as { __voiceDone: () => void }).__voiceDone = finish;

/** Řekne větu nahlas a zároveň ji ukáže jako titulek. `then` se zavolá vždy, i když hlas není k dispozici. */
export function say(t: string, o: { quiet?: boolean; then?: () => void; caption?: boolean } = {}) {
  hush(); voice.last = t;
  if (o.caption !== false) {
    bubble?.remove(); bubble = add(el('div', document.querySelector('.round.pause') ? 'say low' : 'say')); bubble.textContent = t; bubble.setAttribute('aria-live', 'polite');
    clearTimeout(hide); const b = bubble; hide = window.setTimeout(() => b.classList.add('out'), 1800 + t.length * 75);
  }
  doneCb = o.then ?? null;
  const est = 700 + t.length * 85;
  if (!voice.on || o.quiet) { guard = window.setTimeout(finish, Math.min(est, 3500)); return; }
  duckMusic(true); guard = window.setTimeout(finish, est + 2500);
  if (native) { native.speak(t); return; }
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(t); u.lang = 'cs-CZ'; u.rate = 0.95; u.pitch = 1.12;
    const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith('cs')); if (v) u.voice = v;
    u.onend = finish; u.onerror = e => { if (e.error !== 'canceled' && e.error !== 'interrupted') { clearTimeout(guard); guard = window.setTimeout(finish, est); } };
    speechSynthesis.speak(u);
  }
}
export function hush() { doneCb = null; clearTimeout(guard); duckMusic(false); if (native) native.stop(); else if ('speechSynthesis' in window) speechSynthesis.cancel(); }
export function noCaption() { bubble?.remove(); bubble = null; }
export function buzz(ms: number) { if (native) native.vibrate(ms); else try { navigator.vibrate?.(ms); } catch { /* nevadí */ } }
