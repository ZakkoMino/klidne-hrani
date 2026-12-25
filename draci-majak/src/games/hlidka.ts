import { S, rand } from '../core/engine';
import { G, TAU, clamp, dist, ell, fillEll, glow, lerp, rgba, rgrad } from '../core/gfx';
import { levels } from '../core/logic';
import { sfx } from '../core/audio';
import { buzz, say } from '../core/voice';
import { FLAMES, dragonSit } from '../art/dragon';
import { clouds, fogBank, lighthouse, rockIsland, sea, ship, sky, vignette } from '../art/world';
import { Mini, RunCfg, hand, yes } from './base';

interface Ship { x: number; y: number; s: number; pirate: boolean; born: number; charge: number; state: 'in' | 'home' | 'gone'; st: number; flip: boolean; hue: string; bell: boolean }
/** Noční hlídka – bdělost: dlouho hlídat, najít slabé světlo, posvítit příteli a nenechat se zlákat pirátem. */
export class Hlidka extends Mini {
  id = 'hlidka' as const; mood: 'noc' | 'boure' = 'noc'; p; ships: Ship[] = []; next = 1.2; lx = S.W * 0.55; ly = 520; tx = this.lx; ty = this.ly; touching = false; flash = 0; nextFlash = 7; saved = 0; lamp = 1; spawned = 0;
  constructor(cfg: RunCfg) { super(cfg); this.p = levels.hlidka(cfg.eff); if (cfg.storm) { this.mood = 'boure'; this.p.dur = Math.round(this.p.dur * 0.9); this.p.pirates = Math.max(0.3, this.p.pirates); this.p.max = Math.max(2, this.p.max); this.gullEvery = 14; } else this.gullEvery = this.p.gull; if (cfg.first) this.hint = { x: -900, y: 0 }; }
  brief() {
    if (this.cfg.storm) return 'Velká bouře! Svěť lodím na cestu, na piráty nesviť. Když to společně zvládneme, dráček vyroste!';
    return this.p.pirates ? 'Hledej prstem ve tmě. Lodi se zlatým světlem posviť, dokud nepopluje domů. Na fialové piráty nesviť!' : 'Lodě ve tmě potřebují tvoje světlo. Posuň paprsek prstem na loď a chvilku ho tam podrž.';
  }
  briefArt(g: G, t: number) {
    const two = this.p.pirates > 0; g.save(); g.translate(two ? -170 : 0, 40);
    fillEll(g, 'rgba(255,226,150,.35)', 0, 10, 130, 74); ship(g, 0, 30, 1.05, { t, lamp: 1, happy: 1 }); hand(g, 20, 40, t); yes(g, 104, -84, 24, true); g.restore();
    if (two) { g.save(); g.translate(180, 40); ship(g, 0, 30, 1.05, { t, lamp: 1, pirate: true }); yes(g, 104, -84, 24, false); g.restore(); }
  }
  progress() { return this.t / this.p.dur; }
  tap(x: number, y: number) {
    // kdo míří na loď, nemá být potrestán za racka, který jí právě přeletěl přes stěžeň
    if (!this.ships.some(s => s.state === 'in' && !s.pirate && dist(s.x, s.y - 24 * s.s, x, y) < this.p.radius) && this.gullTap(x, y)) return; this.touching = true; this.aim(x, y);
  }
  drag(x: number, y: number) { if (this.touching) this.aim(x, y); }
  release() { this.touching = false; }
  aim(x: number, y: number) { this.tx = clamp(x, 300, S.W - 20); this.ty = clamp(y - 6, 318, 770); }
  spawn() {
    let x = 0, y = 0, n = 0;
    do { x = rand(500, S.W - 110); y = rand(365, 700); n++; } while (n < 40 && (this.ships.some(s => dist(s.x, s.y, x, y) < 230) || dist(x, y, this.lx, this.ly) < 250));
    // první lodě jsou vždy přátelské, aby si dítě osvojilo pohyb; pak nejvýš dva piráti za sebou
    const last = this.ships.slice(-2), pirate = this.spawned > 1 && !(last.length === 2 && last.every(s => s.pirate)) && Math.random() < this.p.pirates;
    this.ships.push({ x, y, s: lerp(0.62, 1.2, (y - 340) / 380), pirate, born: this.t, charge: 0, state: 'in', st: 0, flip: Math.random() < 0.5, hue: ['#ff6b6b', '#4d8dff', '#2fb583', '#ff9f40'][this.spawned % 4], bell: false }); this.spawned++;
  }
  step(dt: number) {
    const p = this.p, R = p.radius; this.lx += (this.tx - this.lx) * Math.min(1, dt * 11); this.ly += (this.ty - this.ly) * Math.min(1, dt * 11);
    const live = this.ships.filter(s => s.state === 'in'), ending = this.t > p.dur - p.window * 0.7;
    if (this.t > this.next && live.length < p.max && !ending) { this.spawn(); this.next = this.t + (live.length ? 0.6 : 0) + rand(p.gapMin, p.gapMax); }
    for (const s of this.ships) {
      s.st += dt;
      if (s.state !== 'in') { s.x += (s.state === 'home' ? -150 : s.flip ? 90 : -40) * dt * s.s * (s.state === 'home' ? 1 : s.pirate ? 1.6 : 1); continue; }
      const age = this.t - s.born, lit = Math.hypot((s.x - this.lx) / R, (s.y - 24 * s.s - this.ly) / (R * 0.74)) < 1.12;
      const need = s.pirate ? p.hold * 0.85 : p.hold;
      s.charge = clamp(s.charge + (lit ? dt : -dt * (s.pirate ? 1.6 : 0.5)), 0, need);
      if (s.charge >= need) {
        s.st = 0; if (s.pirate) { s.state = 'gone'; this.fa(s.x, s.y - 50); this.lamp = 0.35; this.shake = 0.6; buzz(60); if (!this.cfg.st.seen.pirat) { this.cfg.st.seen.pirat = true; say('Ups, to byl pirát! Má fialové světlo. Příště uhni paprskem pryč.'); } }
        else { s.state = 'home'; s.flip = true; this.saved++; this.hit(Math.max(0.1, age - need), s.x, s.y - 60 * s.s); buzz(18); }
      } else if (age > p.window && !(lit && !s.pirate)) { s.st = 0; s.state = 'gone'; if (s.pirate) this.cr(); else { this.miss(); sfx.soft(); } }
      else if (!s.pirate && !s.bell && age > p.window * 0.55 && this.cfg.eff < 9) { s.bell = true; sfx.note(9, 0.5); }
    }
    this.ships = this.ships.filter(s => s.state === 'in' || s.st < 2.4); this.lamp = Math.min(1, this.lamp + dt * 0.5);
    if (this.hint) { const s = this.ships.find(q => q.state === 'in' && !q.pirate); this.hint = { x: s?.x ?? -500, y: s ? s.y - 10 : 0 }; }
    if (this.cfg.storm) { this.flash = Math.max(0, this.flash - dt * 1.1); if (this.t > this.nextFlash) { this.nextFlash = this.t + rand(8, 13); if (!this.cfg.st.settings.calm) this.flash = 0.5; sfx.thunder(); } }
    if (this.t >= p.dur && !this.ships.some(s => s.state === 'in')) this.over = true; else if (this.t >= p.dur + p.window) this.over = true;
  }
  render(g: G) {
    const W = S.W, t = this.t, R = this.p.radius, storm = this.cfg.storm, flameC = FLAMES[this.cfg.look.flame ?? 'zlaty'][1];
    sky(g, W, 800, 'noc', t, 320); clouds(g, W, 'noc', t * (storm ? 5 : 1), 50, 220, storm ? 9 : 5, storm ? 0.7 : 0.3); sea(g, W, 800, 'noc', t * (storm ? 1.9 : 1), 320, storm ? 2.1 : 1);
    g.fillStyle = 'rgba(5,8,34,.42)'; g.fillRect(0, 0, W, 800);
    if (this.flash > 0) { g.fillStyle = `rgba(190,200,255,${this.flash * 0.28})`; g.fillRect(0, 0, W, 800); }
    // paprsek a kaluž světla
    const ox = 172, oy = 296, a = Math.atan2(this.ly - oy, this.lx - ox), nx = -Math.sin(a), ny = Math.cos(a), w = R * 0.86, L = this.lamp;
    g.save(); g.globalCompositeOperation = 'lighter';
    const l = g.createLinearGradient(ox, oy, this.lx, this.ly); l.addColorStop(0, rgba('#ffe9b0', 0.42 * L)); l.addColorStop(0.62, rgba('#ffe9b0', 0.16 * L)); l.addColorStop(1, rgba('#ffe9b0', 0)); g.fillStyle = l;
    g.beginPath(); g.moveTo(ox, oy); g.lineTo(this.lx + nx * w, this.ly + ny * w * 0.8); g.lineTo(this.lx - nx * w, this.ly - ny * w * 0.8); g.closePath(); g.fill();
    g.translate(this.lx, this.ly); g.scale(1, 0.74); g.fillStyle = rgrad(g, 0, 0, R * 1.35, rgba('#ffe9b0', 0.6 * L), rgba('#ffdf98', 0.36 * L), rgba('#ffd98a', 0)); g.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); g.restore();
    for (const s of [...this.ships].sort((q, r) => q.y - r.y)) {
      const age = this.t - s.born, d = Math.hypot((s.x - this.lx) / R, (s.y - 24 * s.s - this.ly) / (R * 0.74)), lit = clamp(1.5 - d);
      let al = lerp(this.p.faint, 1, lit) * clamp(age / 1.1), lamp = clamp(age / 0.8) * (0.5 + 0.35 * Math.sin(t * 2.6 + s.born));
      if (s.state === 'home') { al = clamp(1 - (s.st - 1) / 1.2); lamp = al; } else if (s.state === 'gone') { al *= clamp(1 - s.st / 1.3); lamp *= clamp(1 - s.st); }
      ship(g, s.x, s.y, s.s, { t: t + s.born, pirate: s.pirate, lamp: Math.max(0.05, lamp), hue: s.hue, flip: s.flip, alpha: Math.max(0.01, al), happy: s.state === 'home' ? al : 0 });
      if (s.state === 'in' && s.charge > 0.02) { const k = s.charge / (s.pirate ? this.p.hold * 0.85 : this.p.hold), yy = s.y - 150 * s.s; g.lineWidth = 8; g.strokeStyle = 'rgba(9,14,48,.5)'; ell(g, s.x, yy, 20); g.stroke(); g.strokeStyle = s.pirate ? '#c06bff' : '#ffd166'; g.lineCap = 'round'; g.beginPath(); g.arc(s.x, yy, 20, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); if (s.pirate) { yes(g, s.x, yy, 13, false); } }
    }
    if (this.p.fog) for (let i = 0; i < 4; i++) fogBank(g, ((i * 420 + t * 16) % (W + 500)) - 120, 430 + i * 74, 300, 70, this.p.fog * 0.75, t, i + 1);
    rockIsland(g, 150, 742, 430, 170, '#2f7f6d', '#3c3a72'); lighthouse(g, 172, 646, 1.25, this.cfg.st.paint, L, t, flameC);
    glow(g, flameC, ox, oy, 90 + this.streak(), 0.3 * L);
    const lx = clamp((this.lx - 280) / 500, -0.4, 1), ly = clamp((this.ly - 560) / 300, -0.6, 0.6);
    dragonSit(g, 292, 716, 0.62, this.cfg.look, { t, lookX: lx, lookY: ly, mood: this.shake > 0.2 ? 'oops' : this.combo > 2 && this.streak() < 0 ? 'happy' : 'calm' });
    if (storm) { g.strokeStyle = 'rgba(190,210,255,.3)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97 + t * 260) % (W + 80), y = (i * 173 + t * 1150) % 840; g.moveTo(x, y); g.lineTo(x - 9, y + 34); } g.stroke(); }
    vignette(g, W, 800, 0.4); this.drawGull(g); this.fx.draw(g);
    // počítadlo zachráněných lodí jako světýlka na břehu
    for (let i = 0; i < Math.min(this.saved, 24); i++) { const x = 24 + (i % 12) * 20, y = 776 - ((i / 12) | 0) * 16; fillEll(g, '#ffd166', x, y, 5); }
    if (this.hint) hand(g, this.hint.x, this.hint.y, t);
  }
}
