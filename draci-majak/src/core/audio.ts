// Všechny zvuky i hudba vznikají syntézou přímo v zařízení – žádné soubory, žádná síť.
let ctx: AudioContext | null = null, master: GainNode, sfxBus: GainNode, musBus: GainNode, duck: GainNode, wave: GainNode, noiseBuf: AudioBuffer;
export const vol = { music: true, sfx: true };
export function audioInit() {
  if (ctx) { if (ctx.state === 'suspended' && !held) void ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  build(ctx);
  timer = window.setInterval(schedule, 90); void ctx.resume();
}
function build(c: BaseAudioContext) {
  master = c.createGain(); master.gain.value = 0.85; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; master.connect(comp).connect(c.destination);
  sfxBus = c.createGain(); sfxBus.connect(master); duck = c.createGain(); duck.connect(master); musBus = c.createGain(); musBus.gain.value = 0.5; musBus.connect(duck);
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  wave = c.createGain(); wave.gain.value = 0; const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency); lfo.start(); n.connect(f).connect(wave).connect(duck); n.start();
  applyVol();
}
export function applyVol() { if (!ctx) return; sfxBus.gain.value = vol.sfx || forced ? 1 : 0; musBus.gain.value = vol.music ? 0.5 : 0; }
/** Poslechová hra potřebuje zvuk i tehdy, když jsou efekty vypnuté. */
export function forceSfx(on: boolean) { if (ctx) sfxBus.gain.value = on || vol.sfx ? 1 : 0; forced = on; }
let forced = false;
let held = false;
/** Pauza zmrazí i už naplánované tóny. */
export function hold(p: boolean) { held = p; if (!ctx) return; void (p ? ctx.suspend() : ctx.resume()); }
export const now = () => ctx?.currentTime ?? 0;
export function duckMusic(on: boolean) { if (ctx) duck.gain.setTargetAtTime(on ? 0.3 : 1, ctx.currentTime, 0.15); }
export function waves(v: number) { if (ctx) wave.gain.setTargetAtTime(vol.sfx ? v * 0.5 : 0, ctx.currentTime, 0.6); }

interface T { f: number; f2?: number; d: number; v?: number; type?: OscillatorType; a?: number; at?: number; lp?: number; vib?: number; bus?: GainNode }
function tone(o: T) {
  if (!ctx) return; const t = ctx.currentTime + (o.at ?? 0), s = ctx.createOscillator(), a = ctx.createGain(), v = o.v ?? 0.2, at = o.a ?? 0.008;
  s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
  if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.f * 0.03; l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + o.d); }
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + at); a.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
  let node: AudioNode = s; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); node = f; }
  node.connect(a).connect(o.bus ?? sfxBus); s.start(t); s.stop(t + o.d + 0.05);
}
function noise(d: number, v: number, f0: number, f1: number, q = 1, at = 0, type: BiquadFilterType = 'bandpass', atk = 0.01) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + atk); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(a).connect(sfxBus); s.start(t, Math.random()); s.stop(t + d + 0.05);
}
const bell = (f: number, v: number, d: number, at = 0, bus?: GainNode) => { tone({ f, d, v, at, bus }); tone({ f: f * 2.01, d: d * 0.6, v: v * 0.45, at, bus }); tone({ f: f * 3.02, d: d * 0.35, v: v * 0.22, at, bus }); };
export const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
export const sfx = {
  tap: () => tone({ f: 520, f2: 760, d: 0.09, v: 0.13 }),
  good: (n = 0) => { const f = PENTA[Math.min(10, 4 + (n % 7))]; bell(f, 0.2, 0.5); },
  coin: () => { bell(988, 0.12, 0.18); bell(1319, 0.14, 0.4, 0.08); },
  soft: () => { tone({ f: 230, f2: 150, d: 0.32, v: 0.2, type: 'triangle' }); },
  whoosh: () => noise(0.35, 0.18, 400, 1800, 0.8),
  fire: () => { noise(0.42, 0.3, 1500, 260, 0.6); tone({ f: 170, f2: 80, d: 0.28, v: 0.16, type: 'sawtooth', lp: 500 }); },
  ice: () => { for (let i = 0; i < 4; i++) bell(1200 + Math.random() * 1500, 0.07, 0.25, i * 0.035); noise(0.2, 0.1, 5000, 2600, 1); },
  turn: () => { tone({ f: 660, f2: 990, d: 0.14, v: 0.16, type: 'triangle' }); tone({ f: 990, f2: 660, d: 0.16, v: 0.13, type: 'triangle', at: 0.13 }); },
  note: (i: number, d = 0.7) => bell(PENTA[i % 11], 0.24, d),
  star: (i: number) => { bell([523, 659, 784][i] ?? 784, 0.24, 0.9); noise(0.3, 0.06, 3000, 7000, 1); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => { bell(f, 0.2, i === 3 ? 1.3 : 0.32, i * 0.13); tone({ f: f / 2, d: i === 3 ? 1 : 0.26, v: 0.1, type: 'triangle', at: i * 0.13 }); }),
  grow: () => { for (let i = 0; i < 11; i++) bell(PENTA[i], 0.13, 0.6, i * 0.09); tone({ f: 110, f2: 440, d: 1.3, v: 0.13, type: 'triangle' }); },
  crack: () => noise(0.09, 0.4, 2400, 900, 2),
  tick: () => tone({ f: 880, d: 0.06, v: 0.09, type: 'triangle' }),
  count: (last: boolean) => tone({ f: last ? 880 : 440, d: last ? 0.5 : 0.18, v: 0.2, type: 'triangle' }),
  rustle: () => gullSnd(0.14), giggle: () => [620, 780, 700, 900].forEach((f, i) => tone({ f, f2: f * 1.2, d: 0.09, v: 0.12, type: 'triangle', at: i * 0.09 })),
  thunder: () => { noise(1.8, 0.32, 160, 50, 0.4, 0, 'lowpass', 0.08); },
  gong: () => { bell(196, 0.34, 3); bell(294, 0.16, 2.4, 0.05); },
};
const gullSnd = (v = 0.2) => [0, 0.24, 0.46].forEach((at, i) => { tone({ f: 1250 - i * 90, f2: 760, d: 0.2, v, type: 'sawtooth', at, lp: 2600 }); });
/** Zvuky pro Šepot moře. Každý má jiný tvar, výšku i délku. */
export type Snd = 'zvon' | 'velryba' | 'buben' | 'racek' | 'zaba' | 'sova' | 'vysoky' | 'hluboky';
export const listen: Record<Snd, () => void> = {
  zvon: () => { bell(698, 0.34, 1.5); bell(698, 0.2, 1.2, 0.28); },
  velryba: () => { tone({ f: 280, f2: 500, d: 0.8, v: 0.42, vib: 5, a: 0.2, type: 'triangle' }); tone({ f: 500, f2: 210, d: 0.85, v: 0.4, vib: 5, at: 0.68, a: 0.08, type: 'triangle' }); },
  buben: () => { for (const at of [0, 0.22]) { tone({ f: 270, f2: 100, d: 0.24, v: 0.7, at, type: 'triangle' }); noise(0.07, 0.5, 1300, 400, 0.8, at); } },
  racek: () => gullSnd(0.2),
  zaba: () => { for (const at of [0, 0.3]) for (let i = 0; i < 5; i++) tone({ f: 300 + i * 22, d: 0.055, v: 0.6, type: 'sawtooth', at: at + i * 0.042, lp: 2200 }); },
  sova: () => { tone({ f: 392, f2: 370, d: 0.24, v: 0.28, a: 0.05 }); tone({ f: 392, f2: 330, d: 0.62, v: 0.32, at: 0.36, a: 0.07 }); },
  vysoky: () => bell(1046, 0.42, 1.1), hluboky: () => bell(330, 0.5, 1.3),
};

// ---- generativní hudba -------------------------------------------------------
export type Mood = 'domov' | 'noc' | 'let' | 'jeskyne' | 'poklad' | 'more' | 'ticho' | 'boure';
const M: Record<Mood, { bpm: number; ch: number[][]; pad: number; pl: number; bass: number }> = {
  domov: { bpm: 76, ch: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], pad: 0.05, pl: 0.075, bass: 0.09 },
  noc: { bpm: 62, ch: [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 14], [7, 11, 14, 16]], pad: 0.055, pl: 0.055, bass: 0.08 },
  let: { bpm: 104, ch: [[5, 9, 12, 16], [7, 11, 14, 19], [4, 7, 11, 14], [9, 12, 16, 19]], pad: 0.035, pl: 0.075, bass: 0.11 },
  jeskyne: { bpm: 56, ch: [[2, 9, 12, 17], [7, 14, 17, 21]], pad: 0.045, pl: 0, bass: 0.05 },
  poklad: { bpm: 96, ch: [[0, 4, 7, 12], [5, 9, 12, 17], [2, 5, 9, 14], [7, 11, 14, 19]], pad: 0.03, pl: 0.075, bass: 0.11 },
  more: { bpm: 72, ch: [[5, 9, 12, 19], [0, 4, 7, 16], [2, 5, 9, 16], [10, 14, 17, 21]], pad: 0.055, pl: 0.06, bass: 0.07 },
  ticho: { bpm: 60, ch: [[0, 7, 12, 16]], pad: 0, pl: 0, bass: 0 },
  boure: { bpm: 112, ch: [[9, 12, 16, 21], [5, 9, 12, 17], [2, 5, 9, 14], [4, 8, 11, 16]], pad: 0.045, pl: 0.065, bass: 0.14 },
};
let mood: Mood = 'ticho', step = 0, next = 0, timer = 0, focusLvl = 0.3;
export function music(m: Mood) { if (m !== mood) { mood = m; step = 0; if (ctx) next = ctx.currentTime + 0.25; } }
/** Hudba houstne s délkou soustředění – dítě slyší, že se daří. */
export function musicFocus(v: number) { focusLvl = v; }
const hz = (n: number) => 130.81 * Math.pow(2, n / 12);
function schedule() {
  if (!ctx || ctx.state !== 'running' || !vol.music) return;
  const m = M[mood], sp = 60 / m.bpm / 2; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.3) {
    const bar = Math.floor(step / 8), c = m.ch[bar % m.ch.length], k = step % 8, at = next - ctx.currentTime;
    if (k === 0 && m.pad) for (const n of c) tone({ f: hz(n + 12), d: sp * 8.6, v: m.pad * 0.6, type: 'triangle', at, a: sp * 2, lp: 900 + focusLvl * 900, bus: musBus });
    if (m.bass && (k === 0 || (k === 4 && focusLvl > 0.4) || (mood === 'boure' && k % 2 === 0))) tone({ f: hz(c[0] - (c[0] > 6 ? 12 : 0)), d: sp * 3, v: m.bass, at, bus: musBus });
    if (m.pl) { const p = [1, 0, 0.5, 0.3, 0.8, 0.2, 0.6, 0.35][k] * (0.45 + focusLvl * 0.9); if (Math.random() < p) bell(hz(c[(Math.random() * 4) | 0] + (Math.random() < 0.3 + focusLvl * 0.3 ? 24 : 12)), m.pl * (0.5 + focusLvl * 0.5), 0.9, at, musBus); }
    step++; next += sp;
  }
}
/** Jen pro testy: vykreslí poslechový zvuk do bufferu. */
export async function renderListen(k: Snd): Promise<Float32Array> {
  const keep = ctx, o = new OfflineAudioContext(1, 44100 * 2, 44100); ctx = o as unknown as AudioContext; const saved = [master, sfxBus, duck, musBus, wave, noiseBuf] as const; build(o); listen[k](); const b = await o.startRendering();
  ctx = keep; [master, sfxBus, duck, musBus, wave, noiseBuf] = saved as unknown as [GainNode, GainNode, GainNode, GainNode, GainNode, AudioBuffer]; return b.getChannelData(0);
}
export const audioState = () => ({ state: ctx?.state ?? 'none', mood, timer, focusLvl });
