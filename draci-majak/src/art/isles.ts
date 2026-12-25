import { G, dark, fillEll, glow, star5 } from '../core/gfx';
import { GameId } from '../core/logic';
import { creature } from './creatures';
import { chest, crystal, lighthouse, palm, pearl, rockIsland, cloud, ship } from './world';
/** Ostrov na mapě a v kartě výpravy. Vejde se do rámečku asi 220×170 kolem počátku. */
export function isle(g: G, id: GameId, x: number, y: number, s: number, t: number, paint = 'cervena') {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (id === 'hlidka') { rockIsland(g, 0, 46, 190, 74, '#3f9e86', '#4a4a86'); lighthouse(g, -26, 0, 0.34, paint, 0.9, t); ship(g, 62, 52, 0.42, { t, lamp: 0.9 }); }
  else if (id === 'let') { for (const [a, b, q] of [[-50, 30, 0.62], [44, 38, 0.7], [0, 48, 0.8]]) cloud(g, a, b, q, '#ffc1d0', 0.95); crystal(g, -20, -4, 44, '#7fdcff', 0.5, t); creature(g, 'ryba', 'oranž', 46, -22 + Math.sin(t * 2) * 5, 56, { flip: true }); }
  else if (id === 'jeskyne') { rockIsland(g, 0, 46, 200, 112, '#3a9a93', '#38407c'); g.fillStyle = '#141c4a'; g.beginPath(); g.moveTo(-46, 44); g.quadraticCurveTo(-46, -20, 0, -22); g.quadraticCurveTo(46, -20, 46, 44); g.closePath(); g.fill(); crystal(g, -20, 24, 26, '#ff6b8b', 0.7, t); crystal(g, 20, 24, 28, '#4dd6e8', 0.7, t, 1); }
  else if (id === 'trideni') { rockIsland(g, 0, 46, 200, 72, '#f0cf7e', '#a5764e'); palm(g, 46, 8, 0.72, t); chest(g, -28, 14, 0.52, '#a8603a', 0.5); }
  else if (id === 'koraly') { fillEll(g, '#2aa3cf', 0, 34, 96, 34); fillEll(g, '#58d6e0', 0, 30, 82, 25); g.lineCap = 'round'; for (const [a, c, h] of [[-52, '#ff7f8f', 46], [-32, '#c58bff', 34], [54, '#ff9f68', 42]] as [number, string, number][]) { g.strokeStyle = c; g.lineWidth = 10; g.beginPath(); g.moveTo(a, 38); g.lineTo(a, 38 - h); g.moveTo(a, 24); g.quadraticCurveTo(a + 15, 20, a + 15, 38 - h * 0.8); g.stroke(); } creature(g, 'zelva', 'zelená', 8, 6 + Math.sin(t * 2) * 4, 76); }
  else if (id === 'sepot') { rockIsland(g, 0, 46, 190, 54, '#e7c9e8', '#7f6fb0'); creature(g, 'nautilus', 'fialová', 0, -8, 86); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)); g.beginPath(); g.arc(44, -10, 22 + i * 15, -0.6, 0.6); g.stroke(); } g.globalAlpha = 1; }
  else { rockIsland(g, 0, 46, 170, 64, '#6a78c8', '#3a3f7c'); g.save(); g.translate(0, -8); g.strokeStyle = '#7a5a3a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-22, 34); g.moveTo(0, 0); g.lineTo(22, 34); g.stroke(); g.rotate(-0.5); g.fillStyle = '#c98b4b'; g.fillRect(-34, -13, 52, 26); g.fillStyle = '#e8b06a'; g.fillRect(16, -17, 34, 34); g.fillStyle = dark('#c98b4b', 0.3); g.fillRect(-42, -8, 10, 16); g.restore(); glow(g, '#ffe9b0', 56, -62, 34, 0.8); g.fillStyle = '#fff3b8'; star5(g, 56, -62, 11); g.fill(); }
  g.restore();
}
export { pearl };
