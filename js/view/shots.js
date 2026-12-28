import { shockwave } from './paint.js';
import { tracer } from './skills.js';

// Tracers, hit sparks, explosions and damage numbers.
export function createShots(g, { rect, line, label }, figures) {
  function spark(f) {
    const t = 1 - f.life / .22, fire = f.r > 35;
    g.globalAlpha = 1 - t;
    for (let j = 0; j < (fire ? 12 : 4); j++) {
      const angle = j * 2.4, reach = Math.min(48, f.r) * t * (1 + j % 3 * .25);
      const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach;
      line(f.x + dx * .5, f.y + dy * .5, f.x + dx, f.y + dy + 9 * t * t, fire ? '#ffb13c' : f.col, fire ? 2 : 1.4);
    }
    if (!fire) return;
    shockwave(g, f.x, f.y, t, f.col, f.r);
    g.globalAlpha = 1 - t * t;
    figures.spark(f.x, f.y, Math.min(52, f.r * .62) * (1 - .55 * t), '#ff8a2e');
  }
  function number(f) {
    const y = f.y - (.55 - f.life) * 46;
    g.globalAlpha = Math.min(1, f.life * 6);
    rect(f.x - 19, y - 15, 38, 19, '#521621');
    label(f.x, y, '−' + f.damage, '#ffddac', 15);
  }
  return function draw(s) {
    for (const b of s.bullets) {
      const [color, width] = b.type === 'enemy' ? ['#ff4a26', 2.2] : tracer(s, b.goal.foot ?? b.goal.y);
      line(b.x, b.y, b.x - b.vx * .016, b.y - b.vy * .016, color, width);
      rect(b.x - 1, b.y - 1, 2, 2, 'white');
    }
    for (const f of s.fx) if (!f.heal) f.damage ? number(f) : spark(f);
    g.globalAlpha = 1;
  };
}
