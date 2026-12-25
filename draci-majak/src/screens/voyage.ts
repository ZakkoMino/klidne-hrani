import { S, Scene, add, btn, el, pick, getScene, setScene, show } from '../core/engine';
import { G, TAU, clamp, ell, fillEll, glow, lerp } from '../core/gfx';
import { minutesLeft, openChest, rollDay } from '../core/logic';
import { hold, music, musicFocus, sfx, waves } from '../core/audio';
import { hush, noCaption, say } from '../core/voice';
import { save, st } from '../core/store';
import { dragonSit } from '../art/dragon';
import { chest, clouds, pearl, rockIsland, sea, sky, vignette } from '../art/world';
import { I } from '../ui/icons';
import { look } from './common';
import { home } from './home';
import { play } from './play';
import { Stage } from './stage';
import { sleep } from './sleep';

let posterFor = ''; // plakát nahrazuje oční přestávku jednou za výpravu
let near = 0; // sekundy hraní zblízka od poslední přestávky
export const addNear = (dt: number) => { near += dt; };
/** Co přijde po misi: přestávka pro oči nebo pro tělo, pak další mise, nakonec truhla. */
export function afterMission(free?: () => void) {
  if (free) { if (minutesLeft(st) <= 0) return sleep(); return near > 240 ? horizon(free) : free(); }
  const v = st.voyage; if (v.done >= v.list.length) return near > 60 ? horizon(chestScene) : chestScene();
  const next = () => play(v.list[v.done], { voyage: true });
  if (v.done === 1) { if (posterFor === v.d) return next(); if (st.settings.poster) { posterFor = v.d; near = 0; return play('dalekohled', { voyage: true }); } return horizon(next); }
  return moves(next);
}
export function startVoyage() { rollDay(st); const v = st.voyage; if (v.done >= v.list.length) return chestScene(); play(v.list[v.done], { voyage: true }); }

abstract class Break implements Scene { t = 0; done = false; constructor(public dur: number, public next: () => void) { near = 0; }
  update(dt: number) { this.t += dt; st.day.ms += dt * 1000; this.tick(dt); if (!this.done && this.t >= this.dur) { this.done = true; this.finish(); } }
  tick(_dt: number) {} abstract draw(g: G): void; abstract finish(): void;
  pause() { if (!S.running) return; S.running = false; hush(); hold(true); const w = el('div', 'veil'), p = el('div', 'panel mid'); p.append(el('h2', '', 'Pauza'), btn('big go', `${I.play}<span>Pokračovat</span>`, () => { w.remove(); hold(false); S.running = true; }), btn('soft', `${I.home}<span>Na maják</span>`, () => { hold(false); S.running = true; home(); })); w.append(p); add(w); }
  dispose() { waves(0); S.running = true; } }
const FAR = ['něco zeleného', 'něco kulatého', 'nejvyšší věc, kterou vidíš', 'něco, co se hýbe', 'něco červeného', 'nejvzdálenější okno', 'strom nebo střechu', 'mrak, který něco připomíná'];
/** Výhled na obzor: 25 s pohledu do dálky. Displej ztmavne, aby nebylo na co koukat. */
class Horizon extends Break {
  said = 0; draw(g: G) {
    const W = S.W, t = this.t; sky(g, W, 800, 'zapad', t, 460); clouds(g, W, 'zapad', t, 60, 280, 5, 0.4); sea(g, W, 800, 'zapad', t * 0.6, 460, 0.7); const d = clamp((t - 3) / 5) * (1 - clamp((t - this.dur) / 1)); g.fillStyle = `rgba(8,10,40,${0.35 + d * 0.5})`; g.fillRect(0, 0, W, 800);
    const k = clamp(t / this.dur), x = W / 2, y = 330; g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.14)'; ell(g, x, y, 120); g.stroke(); g.strokeStyle = '#ffd166'; g.globalAlpha = 0.65; g.beginPath(); g.arc(x, y, 120, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.globalAlpha = 1;
    // okno s výhledem
    g.globalAlpha = 1 - d * 0.55; g.fillStyle = '#fff4d8'; g.beginPath(); g.roundRect(x - 62, y - 70, 124, 140, 16); g.fill(); g.fillStyle = '#7cc4f2'; g.beginPath(); g.roundRect(x - 50, y - 58, 100, 116, 8); g.fill(); fillEll(g, '#ffe28a', x + 20, y - 26, 13); g.fillStyle = '#4fb98a'; g.beginPath(); g.moveTo(x - 50, y + 58); g.lineTo(x - 50, y + 26); g.quadraticCurveTo(x - 12, y - 8, x + 14, y + 24); g.quadraticCurveTo(x + 32, y + 8, x + 50, y + 26); g.lineTo(x + 50, y + 58); g.fill(); g.fillStyle = '#fff4d8'; g.fillRect(x - 4, y - 60, 8, 120); g.fillRect(x - 52, y - 4, 104, 8); g.globalAlpha = 1;
    dragonSit(g, x, 730, 0.9, look(), { t, lookX: Math.sin(t * 0.4), lookY: -0.9, mood: this.done ? 'happy' : 'calm' }); vignette(g, W, 800, 0.5);
  }
  tick() { const s = [[0.4, `Oči do dálky! Podívej se z okna a najdi ${this.what}.`], [11, 'Několikrát pomalu mrkni. A dívej se dál do dálky.'], [18, 'Zhluboka se nadechni. A vydechni.']] as [number, string][]; if (this.said < s.length && this.t > s[this.said][0]) say(s[this.said++][1]); }
  what = pick(FAR);
  finish() { sfx.gong(); say('Oči jsou odpočaté. Pokračujeme!'); st.pearls += 2; save(); add(btn('big go center', `<span>Dál</span>${I.next}`, () => this.next())); }
}
export function horizon(next: () => void) { music('ticho'); waves(0.6); setScene(new Horizon(25, next)); show(btn('round pause', I.pause, () => (getScene() as Break).pause(), 'Pauza')); }
const MOVES = [['Skákej jako delfín!', 0], ['Natáhni se vysoko jako maják!', 1], ['Dotkni se loktem druhého kolena. A vystřídej!', 2], ['Zamávej křídly jako drak!', 3], ['Stůj na jedné noze jako volavka!', 4], ['Dřepni si jako žába. A vyskoč!', 5]] as [string, number][];
/** Dračí rozcvička: tři pohyby po deseti vteřinách. */
class Moves extends Break {
  list = [...MOVES].sort(() => Math.random() - 0.5).slice(0, 3); i = -1;
  tick() { const i = Math.min(2, Math.floor(this.t / (this.dur / 3))); if (i !== this.i && !this.done) { this.i = i; sfx.count(true); say(this.list[i][0]); } }
  draw(g: G) {
    const W = S.W, t = this.t, x = W / 2; sky(g, W, 800, 'den', t, 560); clouds(g, W, 'den', t, 50, 260, 6, 0.8); sea(g, W, 800, 'den', t, 560); rockIsland(g, x, 748, 640, 150, '#6fce8c', '#7a6a9a');
    const m = this.done ? 3 : this.list[Math.max(0, this.i)][1], s = Math.sin(t * 5); let y = 640, o: Parameters<typeof dragonSit>[5] = { t, mood: 'happy' };
    if (m === 0) { y -= Math.abs(s) * 110; o = { ...o, arms: Math.abs(s), squash: -Math.abs(s) * 0.05 }; } else if (m === 1) { o = { ...o, arms: 1, squash: 0.09 + Math.sin(t * 1.6) * 0.07 }; } else if (m === 2) { const q = Math.sin(t * 2.6); o = { ...o, armL: q > 0 ? 0.25 : 0.6, armR: q > 0 ? 0.6 : 0.25, legL: Math.max(0, q), legR: Math.max(0, -q), lean: q * 0.13 }; } else if (m === 3) { o = { ...o, arms: 0.5 + s * 0.5, wing: 0.5 + s * 0.7 }; y -= Math.max(0, s) * 26; } else if (m === 4) { o = { ...o, legL: 1, arms: 0.7, lean: Math.sin(t * 1.4) * 0.06 }; } else { const k = (Math.sin(t * 3.4) + 1) / 2; o = { ...o, squash: lerp(-0.26, 0.05, k), arms: k }; y -= k * k * 90; }
    dragonSit(g, x, y, 1.6, look(), { ...o, shadow: y > 636 }); const k = clamp(t / this.dur); for (let i = 0; i < 3; i++) { const q = clamp(k * 3 - i); g.lineWidth = 12; g.lineCap = 'round'; const cx = x + (i - 1) * 84; g.strokeStyle = 'rgba(15,50,110,.22)'; ell(g, cx, 84, 28); g.stroke(); if (q > 0) { g.strokeStyle = q >= 1 ? '#2fc48d' : '#ff8a4c'; g.beginPath(); g.arc(cx, 84, 28, -Math.PI / 2, -Math.PI / 2 + TAU * q); g.stroke(); } }
  }
  finish() { sfx.fanfare(); say('Tělo je probuzené! Pokračujeme.'); st.pearls += 2; save(); add(btn('big go center', `<span>Dál</span>${I.next}`, () => this.next())); }
}
function moves(next: () => void) { music('poklad'); musicFocus(0.8); setScene(new Moves(30, next)); show(btn('round pause', I.pause, () => (getScene() as Break).pause(), 'Pauza')); }

class ChestScene extends Stage { open = 0; opened = false; got = 0; pr: { x: number; y: number; vx: number; vy: number }[] = [];
  update(dt: number) { super.update(dt); if (this.opened) this.open = Math.min(1, this.open + dt * 2); for (const p of this.pr) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
  draw(g: G) { super.draw(g); const x = S.W * 0.62, y = 620; if (!this.opened) glow(g, '#ffd166', x, y - 60, 210 + Math.sin(this.t * 4) * 20, 0.5); g.save(); g.translate(x, y); g.rotate(this.opened ? 0 : Math.sin(this.t * 14) * 0.03 * (Math.sin(this.t * 2) > 0 ? 1 : 0)); chest(g, 0, 0, 2, '#b0623a', this.open); g.restore(); for (const p of this.pr) if (p.y < 860) pearl(g, p.x, p.y, 15); }
  down(x: number, y: number) { super.down(x, y); if (!this.opened && Math.abs(x - S.W * 0.62) < 200 && y > 400) this.doOpen(); }
  doOpen() {
    if (this.opened) return; this.opened = true; const r = openChest(st); save(); sfx.fanfare(); this.hop = 1.4; for (let i = 0; i < 26; i++) this.pr.push({ x: S.W * 0.62, y: 540, vx: (Math.random() - 0.5) * 560, vy: -380 - Math.random() * 460 }); this.fx.burst(S.W * 0.62, 520, 50, ['#ffd166', '#fff3b8', '#ff7a59'], { kind: 1, speed: 560, up: 240, life: 1.6 });
    const n = r.constellation ? 5 : st.sky.count, b = el('div', 'chestmsg'); b.append(el('h1', '', r.constellation ? 'Celé souhvězdí svítí!' : 'Výprava dokončena!'), el('p', 'pearlgain', `${I.pearl}<b>+${r.pearls}</b>`)); const sk = el('div', 'stars five'); for (let i = 0; i < 5; i++) sk.append(el('span', i < n ? 'on pop' : '', I.star)); b.append(sk, btn('big go', `${I.home}<span>Na maják</span>`, home)); show(b);
    say(r.constellation ? 'Celé souhvězdí svítí! Je v něm pět výprav. To je velká trpělivost.' : `Výprava je hotová. Na obloze svítí ${n} ${n === 1 ? 'hvězda' : n < 5 ? 'hvězdy' : 'hvězd'} z pěti.`, { caption: false });
  }
}
export function chestScene() { if (st.voyage.chest) return home(); const s = new ChestScene('noc', 0.24); setScene(s); music('domov'); musicFocus(0.7); noCaption(); show(el('div', 'chestmsg', '<h1>Truhla je tvoje!</h1>')); say('Dnešní výprava je celá. Ťukni na truhlu!', { caption: false }); }
