// Výroba tiskového plakátu a ikon ze stejné kresby, jakou používá hra. Není součástí hry.
import { G, fillEll, glow, rr, setPixelScale, text, vgrad } from './core/gfx';
import { POSTER, POSTER_ROWS } from './core/logic';
import { Species, creature } from './art/creatures';
import { ROW_HUE, symbol } from './games/dalekohled';
import { dragonSit } from './art/dragon';
import { beam } from './art/world';
const mk = (w: number, h: number, k: number, f: (g: G) => void) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; setPixelScale(k); const g = c.getContext('2d')!; g.scale(k, k); f(g); return c.toDataURL('image/png'); };
/** A4 na šířku, 1 jednotka = 0,25 mm (1188 × 840). Symboly jsou vysoké 25 mm. */
const poster = () => mk(1188, 840, 2.6, g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1188, 840); const x0 = 232, y0 = 118, cw = 152, rh = 170;
  for (let c = 0; c < 6; c++) { fillEll(g, '#1c2454', x0 + cw * (c + 0.5), 68, 38); text(g, String(c + 1), x0 + cw * (c + 0.5), 73, 56, '#fff'); }
  POSTER.forEach((row, r) => { const y = y0 + rh * (r + 0.5); if (r % 2 === 0) { rr(g, 24, y - rh / 2 + 6, 1140, rh - 12, 30); g.fillStyle = '#eef3ff'; g.fill(); } creature(g, POSTER_ROWS[r] as Species, ROW_HUE[POSTER_ROWS[r]], 122, y, 146); row.forEach((k, c) => symbol(g, k, x0 + cw * (c + 0.5), y, 50, '#000000')); });
  text(g, 'Dračí maják · plakát pro Dalekohled · tisk A4 na šířku, měřítko 100 % · pověsit do výšky očí, stát asi 3 metry daleko', 594, 822, 17, '#5a6494', 'center', 600);
});
const iconArt = (g: G, bg: boolean) => { if (bg) { g.fillStyle = vgrad(g, 0, 108, '#17235c', '#4a4f9e', '#8a6db3'); g.fillRect(0, 0, 108, 108); } };
const fore = (g: G, s: number) => { g.save(); g.translate(54, 54); g.scale(s, s); beam(g, 0, 6, -0.62, 90, 0.2, '#ffe9b0', 1); beam(g, 0, 6, Math.PI + 0.62, 90, 0.2, '#ffe9b0', 1); glow(g, '#ffd166', 0, 0, 50, 0.5); dragonSit(g, 0, 52, 0.42, { color: 'smaragd', stage: 1 }, { t: 1, mood: 'happy', shadow: false, wing: 0.5 }); g.restore(); };
const icon = (px: number) => mk(108, 108, px / 108, g => { rr(g, 4, 4, 100, 100, 24); g.save(); g.clip(); iconArt(g, true); fore(g, 0.94); g.restore(); });
Object.assign(window, { tools: { poster, icon, back: (px: number) => mk(108, 108, px / 108, g => iconArt(g, true)), front: (px: number) => mk(108, 108, px / 108, g => fore(g, 0.62)) } });
