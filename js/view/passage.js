import { blockedWay } from '../sim/objectives.js';

// The way of the people on foot, right in front of the squad: a lit strip across
// the road. Its arrows run while the way is free. They stand still and turn red
// while someone blocks it, and amber while everyone waits for an ambush.
const TOP = 492, BOTTOM = 538, FREE = '#6ff2df', WAIT = '#ffbe5a', SHUT = '#ff6a4a';
const left = y => 52 - (y - TOP) * .34, right = y => 404 + (y - TOP) * .28;

export function createPassage(g, { rect }) {
  let run = 0, last = 0;
  function lamp(x, y, color) {
    rect(x - 3, y - 20, 6, 21, '#0b1420');
    rect(x - 2, y - 19, 4, 19, '#56657a');
    rect(x - 4, y - 25, 8, 6, color);
    const glow = g.createRadialGradient(x, y - 22, 1, x, y - 22, 20);
    glow.addColorStop(0, color + '88');
    glow.addColorStop(1, color + '00');
    g.fillStyle = glow;
    g.fillRect(x - 20, y - 42, 40, 40);
  }
  return function draw(s) {
    const shut = !s.result && blockedWay(s), color = shut ? SHUT : s.finale.halted ? WAIT : FREE;
    const step = Math.max(0, Math.min(.1, s.t - last));
    last = s.t;
    if (color === FREE) run += step * 46;
    g.save();
    g.beginPath();
    g.moveTo(left(TOP), TOP); g.lineTo(right(TOP), TOP); g.lineTo(right(BOTTOM), BOTTOM); g.lineTo(left(BOTTOM), BOTTOM);
    g.closePath();
    g.fillStyle = color + (shut ? '30' : '1c');
    g.fill();
    g.clip();
    g.lineWidth = 6;
    g.strokeStyle = color + '66';
    g.beginPath();
    for (let x = left(BOTTOM) - 60 + run % 44; x < 450; x += 44) {
      g.moveTo(x, TOP + 9); g.lineTo(x + 14, (TOP + BOTTOM) / 2); g.lineTo(x, BOTTOM - 9);
    }
    g.stroke();
    g.restore();
    for (const y of [TOP, BOTTOM]) rect(left(y), y - 1, right(y) - left(y), 2.4, color + 'c0');
    for (const y of [TOP, BOTTOM]) for (const x of [left(y), right(y)]) lamp(x, y, color);
  };
}
