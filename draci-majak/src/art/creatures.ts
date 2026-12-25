import { G, TAU, blit, dark, ell, fillEll, glow, light, mix, rgba, rgrad, rr, spline, sprite, star5, taper, vgrad } from '../core/gfx';

export const SPECIES = ['ryba', 'meduza', 'chobotnice', 'krab', 'zelva', 'velryba', 'konik', 'hvezdice', 'jezura', 'rejnok', 'nautilus', 'tulen'] as const;
export type Species = (typeof SPECIES)[number];
export const HUES = {
  korál: '#ff6b6b', oranž: '#ff9f40', zlatá: '#ffd23f', zelená: '#5fd38d', tyrkys: '#2ec4c6', modrá: '#4d8dff', fialová: '#a47bff', růžová: '#ff8cc6',
} as const;
export type Hue = keyof typeof HUES;

function eyes(g: G, x: number, y: number, d: number, r: number, look = 0.15) {
  for (const q of [-1, 1]) {
    fillEll(g, '#fff', x + q * d, y, r, r * 1.12);
    fillEll(g, '#231b45', x + q * d + r * look, y + r * 0.08, r * 0.62, r * 0.68);
    fillEll(g, '#fff', x + q * d + r * look - r * 0.2, y - r * 0.24, r * 0.24);
  }
}
function smile(g: G, x: number, y: number, r: number) {
  g.strokeStyle = '#3a2553'; g.lineWidth = Math.max(2, r * 0.3); g.lineCap = 'round';
  g.beginPath(); g.arc(x, y, r, 0.3, Math.PI - 0.3); g.stroke();
}
const cheeks = (g: G, x: number, y: number, d: number, r: number) => { for (const q of [-1, 1]) fillEll(g, rgba('#ff5f86', 0.35), x + q * d, y, r, r * 0.65); };

/** Nakreslí tvora do rámečku přibližně 100×100 kolem počátku. `t` = fáze pohybu. */
export function drawCreature(g: G, kind: Species, hex: string, t = 0, stripes = false) {
  const d = mix(hex, '#2a1a55', 0.38), l = light(hex, 0.38), w = Math.sin(t * 3);
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const body = (x: number, y: number, r: number) => rgrad(g, x - r * 0.3, y - r * 0.4, r * 1.5, l, hex, d);
  switch (kind) {
    case 'ryba': {
      g.fillStyle = d;
      g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-46, -26 + w * 3, -50, -24); g.quadraticCurveTo(-42, 0, -50, 24); g.quadraticCurveTo(-44, 26 - w * 3, -26, 0); g.fill();
      g.beginPath(); g.moveTo(-14, -24); g.quadraticCurveTo(0, -48, 18, -24); g.fill();
      ell(g, 4, 0, 38, 29); g.fillStyle = body(4, 0, 34); g.fill();
      if (stripes) { g.save(); ell(g, 4, 0, 38, 29); g.clip(); g.fillStyle = rgba('#ffffff', 0.55); g.fillRect(-14, -30, 9, 60); g.fillRect(4, -30, 7, 60); g.restore(); }
      fillEll(g, d, -4, 8, 11, 7, 0.5 + w * 0.2);
      fillEll(g, '#fff', 22, -6, 9, 10); fillEll(g, '#231b45', 24, -5, 5.6, 6.4); fillEll(g, '#fff', 22, -8, 2.2);
      smile(g, 31, 7, 5); fillEll(g, rgba('#ff5f86', 0.35), 17, 9, 6, 4); break;
    }
    case 'meduza': {
      g.strokeStyle = mix(hex, '#ffffff', 0.2); g.lineWidth = 6;
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 13, 4); g.bezierCurveTo(i * 13 + w * 7, 18, i * 13 - w * 7, 30, i * 14 + w * 5, 46 - Math.abs(i) * 5); g.stroke(); }
      g.beginPath(); g.moveTo(-38, 8); g.bezierCurveTo(-42, -52, 42, -52, 38, 8); g.quadraticCurveTo(28, 0, 19, 8); g.quadraticCurveTo(9, 0, 0, 8); g.quadraticCurveTo(-10, 0, -19, 8); g.quadraticCurveTo(-28, 0, -38, 8); g.closePath();
      g.fillStyle = body(0, -14, 38); g.fill();
      if (stripes) for (const [a, b] of [[-18, -26], [0, -33], [18, -26]]) fillEll(g, 'rgba(255,255,255,.6)', a, b, 5.5);
      eyes(g, 0, -10, 13, 8); smile(g, 0, -4, 5); cheeks(g, 0, -1, 23, 5); break;
    }
    case 'chobotnice': {
      for (let i = 0; i < 6; i++) {
        const q = i - 2.5; taper(g, [[q * 9, 8], [q * 14 + w * 2, 26], [q * 17 + (i % 2 ? w : -w) * 5, 42]], 15, 6); g.fillStyle = i % 2 ? hex : d; g.fill();
      }
      ell(g, 0, -10, 34, 34); g.fillStyle = body(0, -10, 34); g.fill();
      if (stripes) for (const [a, b, r] of [[-16, -32, 5], [2, -37, 6], [19, -30, 4]]) fillEll(g, 'rgba(255,255,255,.6)', a, b, r);
      eyes(g, 0, -10, 13, 9.5); smile(g, 0, 2, 6); cheeks(g, 0, 2, 24, 5.5); break;
    }
    case 'krab': {
      g.strokeStyle = d; g.lineWidth = 6;
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(q * 22, 12 + i * 5); g.quadraticCurveTo(q * (36 + i * 2), 14 + i * 6 + w * q * 2, q * (42 - i * 5), 26 + i * 7); g.stroke(); }
      for (const q of [-1, 1]) {
        g.beginPath(); g.moveTo(q * 26, 4); g.quadraticCurveTo(q * 42, -4, q * 40, -18); g.stroke();
        g.save(); g.translate(q * 39, -28 + w * 2); g.scale(q, 1); g.beginPath(); g.moveTo(-3, 12); g.bezierCurveTo(-20, 0, -10, -20, 0, -18); g.lineTo(-1, -5); g.lineTo(9, -16); g.bezierCurveTo(18, -4, 12, 10, -3, 12); g.fillStyle = hex; g.fill(); g.restore();
      }
      for (const q of [-1, 1]) { g.strokeStyle = hex; g.lineWidth = 5; g.beginPath(); g.moveTo(q * 10, -4); g.lineTo(q * 11, -18); g.stroke(); }
      ell(g, 0, 10, 33, 24); g.fillStyle = body(0, 8, 32); g.fill();
      if (stripes) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; for (const q of [-7, 4]) { g.beginPath(); g.arc(0, 30 + q, 32, Math.PI * 1.3, Math.PI * 1.7); g.stroke(); } }
      eyes(g, 0, -20, 11, 8.5); smile(g, 0, 11, 7); cheeks(g, 0, 13, 19, 5); break;
    }
    case 'zelva': {
      const sk = mix(hex, '#fff3c0', 0.55);
      g.fillStyle = sk;
      for (const [a, b, r] of [[-28, 20, 0.6], [22, 24, -0.5]]) { ell(g, a, b + w * 2, 16, 9, r); g.fill(); }
      ell(g, 34, -4, 17, 16); g.fill();
      taper(g, [[-36, 6], [-48, 12]], 10, 3); g.fill();
      g.beginPath(); g.moveTo(-42, 14); g.bezierCurveTo(-44, -40, 26, -44, 26, 14); g.quadraticCurveTo(-8, 24, -42, 14); g.closePath(); g.fillStyle = body(-8, -6, 38); g.fill();
      g.strokeStyle = stripes ? 'rgba(255,255,255,.7)' : rgba(d, 0.8); g.lineWidth = 4;
      g.beginPath(); g.moveTo(-8, -27); g.lineTo(-20, -8); g.lineTo(-10, 8); g.lineTo(6, 6); g.lineTo(8, -10); g.closePath(); g.moveTo(-20, -8); g.lineTo(-38, -6); g.moveTo(8, -10); g.lineTo(22, -10); g.moveTo(-10, 8); g.lineTo(-14, 17); g.stroke();
      fillEll(g, '#fff', 38, -8, 6, 7); fillEll(g, '#231b45', 39.5, -7, 3.8, 4.6); fillEll(g, '#fff', 38.4, -9, 1.6); smile(g, 42, 0, 4); break;
    }
    case 'velryba': {
      g.fillStyle = d; g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-46, -8, -50, -28 + w * 2); g.quadraticCurveTo(-38, -28, -34, -18); g.quadraticCurveTo(-30, -30, -18, -32 + w * 2); g.quadraticCurveTo(-18, -12, -22, 0); g.fill();
      g.beginPath(); g.moveTo(-36, -4); g.bezierCurveTo(-20, -30, 44, -40, 46, 4); g.bezierCurveTo(46, 32, -18, 34, -36, -4); g.closePath(); g.fillStyle = body(8, -4, 42); g.fill();
      g.save(); g.clip(); fillEll(g, light(hex, 0.75), 14, 28, 40, 20); g.strokeStyle = rgba(d, 0.4); g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(4 + i * 10, 12); g.lineTo(2 + i * 10, 28); g.stroke(); }
      if (stripes) for (const [a, b] of [[-8, -14], [8, -20], [-20, -6]]) fillEll(g, 'rgba(255,255,255,.6)', a, b, 4.5); g.restore();
      g.strokeStyle = '#bff0ff'; g.lineWidth = 4; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(10, -28); g.quadraticCurveTo(10 + q * 3, -42, 10 + q * 13, -42 + w * 2); g.stroke(); }
      fillEll(g, '#fff', 28, -4, 6.5, 7.5); fillEll(g, '#231b45', 29, -3, 4.2, 5); fillEll(g, '#fff', 27.6, -5.4, 1.7); smile(g, 37, 5, 5); break;
    }
    case 'konik': {
      taper(g, [[4, -14], [14, 6], [4, 26], [-10, 34], [-14, 24], [-6, 20]], 32, 7); g.fillStyle = vgrad(g, -20, 40, hex, d); g.fill();
      g.fillStyle = d; g.beginPath(); g.moveTo(18, -8); g.quadraticCurveTo(36, -2 + w * 3, 20, 12); g.fill();
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(8 - i * 7, -40 + i); g.lineTo(6 - i * 5, -50 + i * 2); g.lineTo(14 - i * 7, -42); g.fill(); }
      ell(g, 0, -26, 20, 18); g.fillStyle = body(0, -26, 20); g.fill();
      rr(g, -40, -28, 28, 12, 6); g.fillStyle = hex; g.fill(); fillEll(g, d, -39, -22, 5, 7);
      if (stripes) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-2, -2 + i * 10); g.lineTo(16 - i * 2, i * 10); g.stroke(); } }
      fillEll(g, '#fff', -4, -29, 7.5, 8.5); fillEll(g, '#231b45', -6, -28, 4.8, 5.6); fillEll(g, '#fff', -7, -30.5, 1.9); break;
    }
    case 'hvezdice': {
      g.save(); g.rotate(w * 0.05);
      g.beginPath(); const p: number[][] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 47; p.push([Math.cos(a) * r, Math.sin(a) * r + 3]); } spline(g, p, true);
      g.fillStyle = body(0, 0, 44); g.fill();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; for (const r of [24, 33]) fillEll(g, stripes ? 'rgba(255,255,255,.75)' : rgba(d, 0.5), Math.cos(a) * r, Math.sin(a) * r + 3, r === 24 ? 4 : 3); }
      g.restore(); eyes(g, 0, -3, 10, 7.5); smile(g, 0, 7, 5.5); cheeks(g, 0, 7, 17, 4.5); break;
    }
    case 'jezura': {
      g.fillStyle = d; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(26, -6); g.lineTo(43 + (i % 2) * 5 + w, 0); g.lineTo(26, 6); g.fill(); g.restore(); }
      ell(g, 0, 0, 33, 33); g.fillStyle = body(0, 0, 33); g.fill();
      fillEll(g, light(hex, 0.7), 0, 15, 22, 14);
      if (stripes) for (const [a, b] of [[-14, -20], [0, -24], [14, -20]]) fillEll(g, 'rgba(255,255,255,.65)', a, b, 4.5);
      eyes(g, 0, -4, 14, 9); fillEll(g, '#a02f58', 0, 11, 5, 4.5); cheeks(g, 0, 8, 23, 5); break;
    }
    case 'rejnok': {
      g.strokeStyle = d; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(w * 10, 40, -w * 6 + 4, 50); g.stroke();
      g.beginPath(); g.moveTo(0, -32); g.bezierCurveTo(16, -30, 26, -16, 50, -8 + w * 5); g.bezierCurveTo(34, 8, 18, 26, 0, 30); g.bezierCurveTo(-18, 26, -34, 8, -50, -8 + w * 5); g.bezierCurveTo(-26, -16, -16, -30, 0, -32); g.closePath(); g.fillStyle = body(0, -4, 44); g.fill();
      for (const [a, b, r] of [[-26, 0, 4], [26, 0, 4], [-15, 13, 3], [15, 13, 3], [0, 19, 4]]) fillEll(g, stripes ? 'rgba(255,255,255,.75)' : rgba(d, 0.5), a, b, r);
      eyes(g, 0, -14, 10, 7.5); smile(g, 0, -4, 5.5); cheeks(g, 0, -4, 17, 4.5); break;
    }
    case 'nautilus': {
      g.fillStyle = light(hex, 0.6); for (let i = 0; i < 4; i++) { taper(g, [[20, 12 + i * 4], [34, 16 + i * 7 + w * 2], [44, 12 + i * 10 + w * 3]], 9, 3); g.fill(); }
      ell(g, 22, 12, 19, 17); g.fill();
      ell(g, -8, -6, 37, 36); g.fillStyle = body(-8, -6, 37); g.fill();
      g.strokeStyle = stripes ? 'rgba(255,255,255,.75)' : rgba(d, 0.75); g.lineWidth = 5; g.beginPath();
      for (let i = 0; i <= 44; i++) { const a = i * 0.27, r = 3 + i * 0.66; g[i ? 'lineTo' : 'moveTo'](-8 + Math.cos(a) * r, -6 + Math.sin(a) * r); } g.stroke();
      fillEll(g, '#fff', 25, 7, 7.5, 8.5); fillEll(g, '#231b45', 27, 8, 4.8, 5.6); fillEll(g, '#fff', 25.4, 5.4, 1.9); smile(g, 32, 18, 4.5); break;
    }
    case 'tulen': {
      g.fillStyle = d; g.beginPath(); g.moveTo(-34, 22); g.quadraticCurveTo(-52, 6 + w * 3, -48, 0); g.quadraticCurveTo(-38, 8, -30, 6); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-40, 26); g.bezierCurveTo(-20, -2, -6, 8, 0, -16); g.bezierCurveTo(4, -46, 44, -40, 40, -8); g.bezierCurveTo(38, 20, 26, 34, -6, 34); g.bezierCurveTo(-24, 34, -36, 32, -40, 26); g.closePath(); g.fillStyle = body(8, -4, 42); g.fill();
      fillEll(g, d, 4, 30, 17, 7, -0.25 + w * 0.06); fillEll(g, d, 34, 28, 13, 6, 0.4);
      if (stripes) for (const [a, b] of [[-20, 16], [-8, 10], [-14, 25]]) fillEll(g, 'rgba(255,255,255,.65)', a, b, 4.5);
      fillEll(g, light(hex, 0.7), 27, -8, 13, 9); fillEll(g, '#231b45', 28, -14, 4.5, 3.4);
      for (const q of [14, 36]) { fillEll(g, '#231b45', q, -21, 4.6, 5.6); fillEll(g, '#fff', q - 1.4, -23, 1.7); }
      smile(g, 28, -9, 5); break;
    }
  }
  g.restore();
}

/** Předkreslený tvor – pro scény s mnoha objekty. */
export function creature(g: G, kind: Species, hue: Hue, x: number, y: number, size: number, o: { rot?: number; alpha?: number; flip?: boolean; stripes?: boolean; frame?: number } = {}) {
  const f = (((o.frame ?? 0) % 8) + 8) % 8 | 0;
  const c = sprite(`cr:${kind}:${hue}:${o.stripes ? 1 : 0}:${f}:${size > 130 ? 2 : 1}`, size > 130 ? 260 : 130, size > 130 ? 260 : 130, q => { if (size > 130) q.scale(2, 2); drawCreature(q, kind, HUES[hue], (f / 8) * (TAU / 3), o.stripes); });
  blit(g, c, x, y, size / (size > 130 ? 208 : 104), o.rot ?? 0, o.alpha ?? 1, o.flip ? -1 : 1);
}

// ---- Album ----------------------------------------------------------------------
export interface AlbumEntry { id: string; name: string; kind: Species; hue: Hue; stripes?: boolean; legend?: boolean; game: string; level: number; fact: string }
const L = [3, 7, 12, 20];
const mk = (game: string, rows: [string, Species, Hue, string][]): AlbumEntry[] =>
  rows.map((r, i) => ({ id: `${game}${i}`, name: r[0], kind: r[1], hue: r[2], fact: r[3], stripes: i === 1 || i === 3, legend: i === 3, game, level: L[i] }));
export const ALBUM: AlbumEntry[] = [
  ...mk('hlidka', [['Tuleň Ferda', 'tulen', 'modrá', 'Tuleň umí spát ve vodě a jen vystrčí nos, aby se nadechl.'], ['Rejnok Drak', 'rejnok', 'tyrkys', 'Rejnok ve vodě mává ploutvemi, jako by letěl.'], ['Velryba Bára', 'velryba', 'fialová', 'Srdce plejtváka obrovského je veliké jako malé auto.'], ['Noční velryba', 'velryba', 'zlatá', 'Legenda! Svítí jen těm, kdo umí dlouho hlídat.']]),
  ...mk('let', [['Rybka Šipka', 'ryba', 'oranž', 'Létající ryba dokáže plachtit nad vodou i půl minuty.'], ['Rybka Proužek', 'ryba', 'modrá', 'Ryby spí s otevřenýma očima. Nemají totiž víčka.'], ['Ježura Bodlinka', 'jezura', 'zlatá', 'Když se ježura lekne, nafoukne se jako balón.'], ['Ohnivá ryba', 'ryba', 'korál', 'Legenda! Létá jen s těmi, kdo se umí zastavit včas.']]),
  ...mk('jeskyne', [['Medúza Lampa', 'meduza', 'růžová', 'Medúzy žily v moři dřív než dinosauři.'], ['Medúza Tečka', 'meduza', 'tyrkys', 'Některé medúzy umí ve tmě svítit.'], ['Hvězdice Pětka', 'hvezdice', 'oranž', 'Hvězdici může dorůst utržené rameno.'], ['Hudební medúza', 'meduza', 'zlatá', 'Legenda! Zpívá těm, kdo si pamatují její píseň.']]),
  ...mk('trideni', [['Krab Cvakal', 'krab', 'korál', 'Krab chodí bokem, protože tak rychle ohne nohy.'], ['Krab Tygr', 'krab', 'oranž', 'Krabí klepeto stiskne silněji než lidská ruka.'], ['Chobotnice Ola', 'chobotnice', 'fialová', 'Chobotnice má tři srdce a osm chapadel.'], ['Zlatá chobotnice', 'chobotnice', 'zlatá', 'Legenda! Umí změnit plán rychleji než kdokoli jiný.']]),
  ...mk('koraly', [['Koník Houpálek', 'konik', 'zelená', 'U mořských koníků nosí miminka tatínek.'], ['Koník Proužek', 'konik', 'růžová', 'Koník se drží trávy ocáskem, aby ho neodnesl proud.'], ['Želva Hedvika', 'zelva', 'zelená', 'Mořská želva najde cestu na pláž, kde se narodila.'], ['Korunní želva', 'zelva', 'zlatá', 'Legenda! Ukáže se jen tomu, kdo hledá pozorně.']]),
  ...mk('sepot', [['Loděnka Ulita', 'nautilus', 'korál', 'Loděnka má víc než devadesát chapadélek.'], ['Loděnka Vlnka', 'nautilus', 'modrá', 'Loděnky plavou pozpátku.'], ['Hvězdice Ticho', 'hvezdice', 'fialová', 'Hvězdice nemá mozek, a přesto najde jídlo.'], ['Šeptající loděnka', 'nautilus', 'zlatá', 'Legenda! Slyší ji jen ten, kdo umí naslouchat.']]),
];

export function albumCreature(g: G, e: AlbumEntry, x: number, y: number, size: number, t: number, known: boolean) {
  if (!known) {
    const c = sprite(`sil:${e.id}`, 130, 130, q => { drawCreature(q, e.kind, HUES[e.hue], 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#20305f'; q.fillRect(-65, -65, 130, 130); });
    blit(g, c, x, y, size / 104, 0, 0.9);
    return;
  }
  if (e.legend) glow(g, '#ffd166', x, y, size * 0.95, 0.55 + Math.sin(t * 2) * 0.12);
  creature(g, e.kind, e.hue, x, y + Math.sin(t * 2) * size * 0.02, size, { stripes: e.stripes, frame: t * 5 });
  if (e.legend) {
    g.fillStyle = '#fff6cf';
    for (let i = 0; i < 3; i++) { const a = t * 0.7 + (i * TAU) / 3; star5(g, x + Math.cos(a) * size * 0.52, y + Math.sin(a) * size * 0.42, size * 0.05, 0.4); g.fill(); }
  }
}

/** Racek Rušil – kdo se snaží odvést pozornost. */
export function gull(g: G, x: number, y: number, s: number, t: number, scream = 0, flip = false) {
  const f = Math.sin(t * 11);
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.rotate(Math.sin(t * 2) * 0.05);
  const w = (back: boolean) => { g.save(); g.translate(back ? 6 : -4, -8); g.scale(1, f); g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-30, -44, -62, -54); g.quadraticCurveTo(-26, -58, 16, 0); g.closePath(); g.fillStyle = back ? '#8d9ab8' : '#b9c5dc'; g.fill(); g.beginPath(); g.moveTo(-62, -54); g.quadraticCurveTo(-48, -52, -40, -40); g.lineTo(-46, -50); g.fillStyle = '#39415f'; g.fill(); g.restore(); };
  w(true);
  g.fillStyle = '#dfe7f5'; g.beginPath(); g.moveTo(-30, 0); g.lineTo(-58, -6); g.lineTo(-52, 10); g.closePath(); g.fill();
  fillEll(g, vgrad(g, -20, 22, '#ffffff', '#cfd9ec'), -4, 2, 34, 20, -0.12);
  fillEll(g, '#ffffff', 27, -14, 19, 18);
  g.fillStyle = '#ff9a3c';
  const o = scream * 9;
  g.beginPath(); g.moveTo(40, -18); g.lineTo(66, -13 - o); g.lineTo(42, -9); g.closePath(); g.fill();
  g.fillStyle = '#e57a26'; g.beginPath(); g.moveTo(41, -9); g.lineTo(62, -7 + o); g.lineTo(39, -3); g.closePath(); g.fill();
  fillEll(g, '#231b45', 32, -18, 4.4, 5); fillEll(g, '#fff', 31, -20, 1.6);
  g.strokeStyle = '#39415f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, -29); g.lineTo(38, -25); g.stroke();
  g.fillStyle = '#ff5964'; g.beginPath(); g.moveTo(10, 0); g.quadraticCurveTo(24, 10, 38, -2); g.lineTo(26, 16); g.closePath(); g.fill();
  w(false);
  if (scream > 0.05) { g.globalAlpha = scream; g.strokeStyle = '#fff'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(66, -10, 16 + i * 13, -0.5, 0.5); g.stroke(); } }
  g.restore();
}
export const darkOf = dark;
