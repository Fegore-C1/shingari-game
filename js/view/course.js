import { lessons } from '../data/course.js';
import { tag } from './goals.js';

// Signs on the ground for the lessons that have no button: where to pull and
// where the shell should go. Everything else lights up on the button itself.
const COLOR = '#7dffe4';

export function createHints(g) {
  // Three arrows that run outwards beside the squad.
  function arrows(s, side) {
    const y = 650 - (s.front?.rise || 0), from = s.x + side * 104;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const x = from + side * (i * 17 + s.t * 22 % 17), strength = Math.sin(Math.PI * Math.min(1, (i + s.t * 22 % 17 / 17) / 3));
      g.globalAlpha = .25 + .75 * strength;
      for (const [color, width] of [['#06131dd0', 9], [COLOR, 4.5]]) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(x - side * 6, y - 13);
        g.lineTo(x + side * 6, y);
        g.lineTo(x - side * 6, y + 13);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  return function draw(s) {
    const { step, phase, part } = s.course, id = lessons[step]?.id;
    if (phase === 'done' || part > 1) return;
    g.save();
    if (id === 'move' && !part) for (const side of [-1, 1]) arrows(s, side);
    // The short way out of the marked area.
    const mark = s.strikes.list[0];
    if (id === 'dodge' && mark && !part) arrows(s, mark.x < 225 ? 1 : -1);
    if (id === 'mortar' && phase === 'act' && s.foes.length) tag(g, s.foes.reduce((n, f) => n + f.x, 0) / s.foes.length, 206, 'ZIEL', COLOR, -1, 1, false);
    g.restore();
  };
}
