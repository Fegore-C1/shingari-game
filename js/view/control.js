import { atConsole, secured } from '../sim/control.js';
import { GATE } from '../sim/siege.js';
import { sheets } from './art.js';
import { recoil } from './motion.js';
import { plate } from './paint.js';
import { cannon, light } from './vehicles.js';

// The control area in front of the reactor: two power stations with a line
// between them, the consoles the squad has to secure and the two own tanks.
const OWN = '#7dffe4', LEFT = 20, RIGHT = 430;

export function createControl(g, { rect, label }) {
  const lampOf = share => share > .6 ? '#6ff2df' : share > .3 ? '#ffbe5a' : '#ff6a4a';
  // Conduit from station to station. Its lamps fail one after the other.
  function supply(s) {
    const { hp, full, hit } = s.gate, share = hp / full, struck = s.t - hit < .12, lamp = lampOf(share), y = GATE.y, N = 22;
    rect(LEFT - 4, y - 5, RIGHT - LEFT + 8, 13, '#05091490');
    rect(LEFT, y - 11, RIGHT - LEFT, 14, '#121926');
    rect(LEFT, y - 11, RIGHT - LEFT, 3, '#6b7890');
    rect(LEFT, y - 8, RIGHT - LEFT, 6, '#39445a');
    for (let i = 0; i < N; i++) {
      const x = LEFT + 5 + i * (RIGHT - LEFT) / N, on = (i * 7 % N) / N < share, flow = .55 + .45 * Math.sin(s.t * 6 - Math.abs(i - N / 2) * .9);
      rect(x, y - 6, 12, 2.6, '#0a0f1a');
      if (!on) continue;
      g.globalAlpha = struck ? 1 : .5 + .5 * flow;
      rect(x, y - 6, 12, 2.6, struck ? '#fff4dc' : lamp);
      g.globalAlpha = 1;
    }
    for (let i = 1; i < 6; i++) if (i % 3) rect(LEFT + i * (RIGHT - LEFT) / 6 - 4, y - 14, 8, 18, '#2a3346');
    for (const c of s.control.list) station(s, c, share, struck);
  }
  // Two coils between steel frames, a desk with a screen in front.
  function station(s, c, share, struck) {
    const x = c.x, y = GATE.y, lamp = struck ? '#fff4dc' : lampOf(share), done = secured(s, c), weak = share < .35 && Math.sin(s.t * 23 + x) > .2;
    g.fillStyle = '#05091499';
    g.beginPath();
    g.ellipse(x, y + 5, 42, 10, 0, 0, 7);
    g.fill();
    rect(x - 34, y - 6, 68, 12, '#1a2231');
    rect(x - 34, y - 6, 68, 3, '#7d8aa1');
    for (const side of [-1, 1]) {
      const at = x + side * 19;
      rect(at - 10, y - 44, 20, 40, '#1c2535');
      rect(at - 10, y - 46, 20, 5, '#8c99af');
      rect(at - 8, y - 40, 16, 34, '#0a121f');
      g.globalAlpha = weak ? .25 : 1;
      for (let i = 0; i < 4; i++) rect(at - 6, y - 37 + i * 8, 12, 4, i / 4 < share ? lamp : '#26303f');
      if (share > .1 && !weak) light(g, at, y - 47, 1.8 + .5 * Math.sin(s.t * 5 + side), lamp);
      g.globalAlpha = 1;
      rect(at + side * 9 - 1.5, y - 44, 3, 40, '#55627a');
    }
    rect(x - 9, y - 27, 18, 24, '#232d3f');
    rect(x - 9, y - 28, 18, 4, '#a3afc2');
    rect(x - 7, y - 22, 14, 9, done ? '#0f4a44' : '#3a2a12');
    rect(x - 5, y - 20, done ? 10 : 10 * Math.min(1, c.time / s.mission.siege.control.hold), 5, done ? OWN : '#ffc061');
  }
  // Where the squad has to stand. Cyan corners, the colour of the own side.
  function place(s, c) {
    if (secured(s, c) || s.boss.hp <= 0) return;
    const { reach, hold } = s.mission.siege.control, here = atConsole(s, c), top = 552, bottom = 692, part = c.time / hold;
    const pulse = here ? 1 : .62 + .22 * Math.sin(s.t * 4);
    g.save();
    g.globalAlpha = pulse;
    g.fillStyle = '#5ff0df16';
    g.fillRect(c.x - reach, top, 2 * reach, bottom - top);
    g.fillStyle = '#5ff0df30';
    g.fillRect(c.x - reach, bottom - (bottom - top) * part, 2 * reach, (bottom - top) * part);
    g.strokeStyle = OWN;
    g.lineWidth = here ? 2.8 : 2;
    g.beginPath();
    for (const i of [-1, 1]) for (const j of [0, 1]) {
      const x = c.x + i * reach, y = j ? bottom : top;
      g.moveTo(x - i * 17, y); g.lineTo(x, y); g.lineTo(x, y + (j ? -17 : 17));
    }
    g.stroke();
    g.restore();
  }
  function tag(s, c) {
    if (secured(s, c) || s.boss.hp <= 0) return;
    const { hold } = s.mission.siege.control, here = atConsole(s, c), w = 84, x = Math.max(w / 2 + 4, Math.min(446 - w / 2, c.x)), y = GATE.y - 74;
    plate(g, x - w / 2, y, w, 21, 5);
    g.fillStyle = here ? '#0b3a38f4' : '#081321e6';
    g.fill();
    g.strokeStyle = OWN + (here ? '' : '90');
    g.lineWidth = 1.3;
    g.stroke();
    label(x, y + 13, here ? 'SICHERN …' : 'SICHERN', OWN, 11);
    rect(x - w / 2 + 5, y + 16.5, w - 10, 2.2, '#24333b');
    rect(x - w / 2 + 5, y + 16.5, (w - 10) * c.time / hold, 2.2, OWN);
  }
  // Seen from behind like the squad. The picture looks to the right.
  function tank(s, a) {
    const picture = sheets.ownTank, w = 76, kick = recoil(s.t, a.shotAt), drive = a.rolling ? .8 * Math.sin(s.t * 34) : 0;
    if (!picture) cannon(g, 'colossus', a, s.t);
    else {
      const h = w * picture.naturalHeight / picture.naturalWidth;
      g.save();
      g.translate(a.x, a.y);
      g.scale(a.side < 0 ? 1 : -1, 1);
      g.fillStyle = 'rgba(5,9,18,.5)';
      g.beginPath();
      g.ellipse(2, -5, w * .5, 13, 0, 0, 7);
      g.fill();
      g.drawImage(picture, -w / 2 - 3.4 * kick, -h + 4 + drive + 3 * kick, w, h);
      const age = s.t - (a.shotAt ?? -9);
      if (age >= 0 && age < .1) light(g, w * .49, -h + 5, 9 * (1 - age / .1), '#fff0c4');
      g.restore();
    }
    const y = a.y - 66;
    rect(a.x - 20, y, 40, 5, '#081321e0');
    rect(a.x - 19, y + 1, 38 * Math.max(0, a.hp) / a.maxHp, 3, OWN);
  }
  return { supply, place, tag, tank };
}
