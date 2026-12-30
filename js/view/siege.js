import { GATE } from '../sim/gate.js';
import { openModules } from '../sim/siege.js';
import { bossShape } from './bosses.js';
import { plate } from './paint.js';

// What belongs to a boss of siege.js besides the machine itself: the barrier in
// front of the squad, the mark of the gun on it, the brackets around the weapon
// the squad fires at and the side a shield leaves open.
const LEFT = 20, RIGHT = 430, PARTS = 5, OWN = '#7dffe4', DANGER = '#ffae3b';

export function createSiege(g, { rect, label }) {
  const wide = (RIGHT - LEFT) / PARTS;
  // The middle gives way first, that is where the machine pushes.
  const order = [0, 4, 1, 3, 2];
  function barrier(s) {
    const { hp, full, hit } = s.gate, share = hp / full, y = GATE.y, struck = s.t - hit < .12;
    const lamp = share > .6 ? '#6ff2df' : share > .3 ? '#ffbe5a' : '#ff6a4a';
    for (let i = 0; i < PARTS; i++) {
      // 1 whole, 0 torn down.
      const state = Math.max(0, Math.min(1, share * PARTS - order.indexOf(i)));
      const x = LEFT + i * wide + 2, w = wide - 4, h = 13 + 13 * Math.min(1, state * 1.6), sag = state < .5 ? (i % 2 ? 1 : -1) * (.5 - state) * .09 : 0;
      g.save();
      g.translate(x + w / 2, y);
      g.rotate(sag);
      rect(-w / 2 - 2, -4, w + 4, 11, '#05091480');
      rect(-w / 2, -h, w, h + 3, '#151d2b');
      rect(-w / 2 + 1, -h + 1, w - 2, h, state > .25 ? '#4a5468' : '#2b3140');
      rect(-w / 2 + 1, -h, w - 2, 4, state > .25 ? '#97a4b8' : '#4b5364');
      rect(-w / 2 + 4, -h + 8, w - 8, 6, '#1a2130');
      g.fillStyle = state > .25 ? '#e2a64a' : '#6a5230';
      for (let j = -w / 2 + 6; j < w / 2 - 10; j += 13) {
        g.beginPath();
        g.moveTo(j, -h + 14); g.lineTo(j + 4, -h + 8); g.lineTo(j + 9, -h + 8); g.lineTo(j + 5, -h + 14);
        g.fill();
      }
      if (state < .8) for (let j = 0; j < 3; j++) rect(-w / 2 + 9 + j * 23 + i * 3, -h + 2 + j % 2 * 7, 11 * (1 - state) + 3, 4, '#07090ec0');
      if (state > .05) {
        g.globalAlpha = struck ? 1 : .75 + .2 * Math.sin(s.t * 3 + i);
        rect(-w / 2 + 3, -2, (w - 6) * state, 2.4, struck ? '#fff4dc' : lamp);
      }
      g.restore();
    }
  }
  // The place of the next shot lights up: a part of the barrier or a tower.
  function target(s) {
    const shell = s.boss.shell;
    if (!shell) return;
    const { y = GATE.y, half = s.control ? 48 : 62, high = 42 } = shell, top = y + 10 - high;
    const left = Math.max(0, (shell.at - s.t) / shell.wait), shape = bossShape(s), from = shape?.muzzle.cannon || s.boss.modules.cannon || s.boss;
    g.fillStyle = DANGER + '2e';
    g.fillRect(shell.x - half, top, 2 * half, high);
    g.fillStyle = DANGER + '4a';
    g.fillRect(shell.x - half * (1 - left), top, 2 * half * (1 - left), high);
    g.strokeStyle = DANGER;
    g.lineWidth = 2.2;
    g.beginPath();
    for (const side of [-1, 1]) {
      const x = shell.x + side * half;
      g.moveTo(x - side * 14, top); g.lineTo(x, top); g.lineTo(x, top + 12);
      g.moveTo(x, y - 2); g.lineTo(x, y + 10); g.lineTo(x - side * 14, y + 10);
    }
    g.stroke();
    g.setLineDash([9, 7]);
    g.lineDashOffset = -s.t * 60;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.lineTo(shell.x, top + 2);
    g.stroke();
    g.setLineDash([]);
  }
  // Name and health of a weapon, brackets when it is the target.
  function weapon(s, m) {
    const k = s.boss.scale, chosen = s.mark === m.key, side = m.at[0] < 0 ? -1 : 1, r = 17 + 14 * k;
    if (chosen) {
      g.strokeStyle = OWN;
      g.lineWidth = 2.4;
      const pulse = r + 1.6 * Math.sin(s.t * 8);
      g.beginPath();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.moveTo(m.x + a * pulse, m.y + b * (pulse - 10));
        g.lineTo(m.x + a * pulse, m.y + b * pulse);
        g.lineTo(m.x + a * (pulse - 10), m.y + b * pulse);
      }
      g.stroke();
    }
    const w = 58, x = Math.max(4, Math.min(446 - w, m.x + side * (r + 5) - (side < 0 ? w : 0))), y = m.y - 11;
    plate(g, x, y, w, 20, 4);
    g.fillStyle = chosen ? '#0b3a38f2' : '#081321d8';
    g.fill();
    label(x + w / 2, y + 12.5, m.name.toUpperCase(), chosen ? OWN : '#dbe4ee', 10.5);
    rect(x + 4, y + 15.5, w - 8, 2.4, '#3a3036');
    rect(x + 4, y + 15.5, (w - 8) * Math.max(0, m.hp) / m.full, 2.4, chosen ? OWN : '#ffbe66');
  }
  // The way to the open side, in the colour of the own side.
  function flank(s, b) {
    const side = -b.screen.side, ready = s.t >= b.screen.ready, here = (s.x - b.x) * side > b.screen.margin;
    const x = b.x + side * (b.half + 34 * b.scale + 12), y = b.foot - 108 * b.scale, w = 62;
    const left = Math.max(4, Math.min(446 - w, x - w / 2));
    g.globalAlpha = ready ? 1 : .45;
    plate(g, left, y - 11, w, 20, 5);
    g.fillStyle = here ? '#0b3a38f2' : '#081321e0';
    g.fill();
    label(left + w / 2, y + 3.5, ready ? 'OFFEN' : 'DREHT', OWN, 11.5);
    g.strokeStyle = OWN;
    g.lineWidth = 2.2;
    g.beginPath();
    // Arrows towards him, three of them run one after the other.
    for (let i = 0; i < 3; i++) {
      const u = (s.t * 1.2 + i / 3) % 1, X = left + w / 2 + side * (12 - 24 * u), Y = y + 17;
      g.moveTo(X + side * 4, Y - 4); g.lineTo(X, Y); g.lineTo(X + side * 4, Y + 4);
    }
    if (ready) g.stroke();
    g.globalAlpha = 1;
  }
  // A ship shows on the quay from where shots count: the lane in front of its bow
  // or the side without a shield.
  function lane(s, b) {
    const { margin, both, side, ready } = b.screen, top = s.mission.boats.edge + 14, bottom = 556;
    const [left, right] = both ? [b.x - margin, b.x + margin] : side > 0 ? [58, b.x - margin] : [b.x + margin, 392];
    const here = s.x >= left && s.x <= right, middle = (left + right) / 2, turning = s.t < ready;
    g.fillStyle = OWN + (here || turning ? '12' : '1f');
    g.fillRect(left, top, right - left, bottom - top);
    g.strokeStyle = OWN;
    g.globalAlpha = here || turning ? .5 : .9;
    g.lineWidth = 2;
    g.setLineDash([10, 8]);
    g.lineDashOffset = s.t * 26;
    g.beginPath();
    for (const x of [left, right]) { g.moveTo(x, bottom); g.lineTo(x, top); }
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
    if (here && !turning) return;
    plate(g, middle - 31, top + 8, 62, 20, 5);
    g.fillStyle = '#081321e0';
    g.fill();
    label(middle, top + 22, turning ? 'DREHT' : 'OFFEN', OWN, 11.5);
  }
  return {
    barrier,
    above(s) {
      if (s.boss.hp <= 0) return;
      target(s);
      for (const m of openModules(s.boss)) weapon(s, m);
      if (s.boss.screen?.up) (s.fleet ? lane : flank)(s, s.boss);
    }
  };
}
