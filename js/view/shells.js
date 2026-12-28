import { SHELL } from '../sim/support.js';

// The own mortar: a mint circle where the shell will land. While aiming it is
// dashed, after the order it fills up until the impact. Red: not possible there.
const COLOR = '#7dffe4', WRONG = '#ff5a45', SQUASH = 1 / 1.15;

const toneOf = aiming => aiming.valid ? COLOR : WRONG;

export function createShells(g) {
  function ring(x, y, r) {
    g.beginPath();
    g.ellipse(x, y, r, r * SQUASH, 0, 0, 7);
  }
  function area(x, y, share, tone = COLOR) {
    ring(x, y, SHELL.reach);
    g.fillStyle = tone + '26';
    g.fill();
    ring(x, y, SHELL.reach * share);
    g.fillStyle = tone + '3a';
    g.fill();
  }
  function edge(x, y, dash, shift, tone = COLOR) {
    g.setLineDash(dash);
    g.lineDashOffset = shift;
    for (const [color, width] of [['#06131dc8', 5], [tone, 2.2]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      ring(x, y, SHELL.reach);
      g.stroke();
    }
    g.setLineDash([]);
  }
  function cross(x, y, tone) {
    g.strokeStyle = tone;
    g.lineWidth = 2;
    g.beginPath();
    for (const [dx, dy] of tone === WRONG ? [[.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      g.moveTo(x + dx * 6, y + dy * 6);
      g.lineTo(x + dx * 15, y + dy * 15);
    }
    g.stroke();
  }
  // Same shape as the shells of the enemy, in the own colour.
  function falling(z, rest) {
    const u = rest / .34;
    if (u > 1) return;
    const x = z.x - 46 * u, y = z.y - 430 * u;
    g.lineCap = 'round';
    for (const [color, width, length] of [[COLOR + '66', 9, 110], ['#e6fff8', 3.4, 70], ['#1a2230', 6, 13]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - length * .106, y - length);
      g.stroke();
    }
    g.lineCap = 'butt';
  }
  return {
    ground(s) {
      for (const z of s.shells) {
        area(z.x, z.y, Math.min(1, 1 - (z.at - s.t) / SHELL.wait));
        edge(z.x, z.y, [], 0);
      }
      if (s.aiming) area(s.aiming.x, s.aiming.y, 0, toneOf(s.aiming));
    },
    above(s) {
      for (const z of s.shells) falling(z, z.at - s.t);
      const a = s.aiming;
      if (!a) return;
      edge(a.x, a.y, [11, 7], -s.t * 50, toneOf(a));
      cross(a.x, a.y, toneOf(a));
    }
  };
}
