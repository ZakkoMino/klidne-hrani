import { S, Scene } from '../core/engine';
import { G, Particles, clamp, outBack } from '../core/gfx';
import { sfx } from '../core/audio';
import { Mood, dragonSit } from '../art/dragon';
import { clouds, rockIsland, sea, sky } from '../art/world';
import { look } from './common';

/** Kulisa pro výsledky: ostrůvek s drakem vlevo, karta vpravo. */
export class Stage implements Scene {
  t = 0; fx = new Particles(); hop = 0; mood: Mood = 'happy'; from = -1; grow = 0;
  constructor(public pal = 'noc', public dx = 0.2) {}
  update(dt: number) { this.t += dt; this.hop = Math.max(0, this.hop - dt); this.fx.update(dt); if (this.grow > 0) this.grow = Math.min(3, this.grow + dt); }
  draw(g: G) {
    const W = S.W, t = this.t, x = W * this.dx; sky(g, W, 800, this.pal, t, 520); clouds(g, W, this.pal, t, 60, 300, 5, 0.35); sea(g, W, 800, this.pal, t, 520); rockIsland(g, x, 720, 430, 150);
    const L = look(), k = this.grow; if (this.from >= 0 && k > 0 && k < 1.6 && Math.floor(k * 7) % 2 === 0) L.stage = this.from; const j = Math.abs(Math.sin(this.hop * 7)) * 46 * clamp(this.hop);
    dragonSit(g, x, 610 - j, 1.45 * (k > 0 ? 0.9 + 0.1 * outBack(clamp(k - 1.4)) : 1), L, { t, mood: this.mood, arms: this.hop > 0 ? 1 : 0.05, mouth: this.hop > 0 ? 0.7 : 0, wing: this.hop > 0 ? 0.9 : 0.35 }); this.fx.draw(g);
  }
  down(x: number, y: number) { if (Math.abs(x - S.W * this.dx) < 150 && y > 250 && y < 640) { this.hop = 1; sfx.giggle(); } }
}
