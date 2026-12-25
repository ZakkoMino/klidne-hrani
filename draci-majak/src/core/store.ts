import { State, newState, rollDay, sanitize } from './logic';
import { native, voice } from './voice';
import { applyVol, vol } from './audio';
const KEY = 'draci-majak-v1';
export let st: State = newState();
export function load() {
  const cand: State[] = [];
  for (const read of [() => native?.load(), () => localStorage.getItem(KEY)]) { try { const s = read(); if (s) { const p = JSON.parse(s); if (p?.v === 1) cand.push(sanitize(p)); } } catch { /* poškozené úložiště přeskočíme */ } }
  if (cand.length) st = cand.sort((a, b) => b.savedAt - a.savedAt)[0];
  rollDay(st); applySettings();
}
export function save() {
  st.savedAt = Date.now(); const j = JSON.stringify(st);
  try { native?.save(j); } catch { /* zkusíme aspoň web */ } try { localStorage.setItem(KEY, j); } catch { /* bez úložiště hra běží dál */ }
}
export function replace(s: State) { st = s; rollDay(st); applySettings(); save(); }
export function applySettings() { vol.music = st.settings.music; vol.sfx = st.settings.sfx; voice.on = st.settings.voice; applyVol(); document.body.classList.toggle('calm', st.settings.calm); }
