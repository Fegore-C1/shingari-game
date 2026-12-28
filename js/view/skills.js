import { skills } from '../data/skills.js';
import { interceptLine } from '../sim/skills.js';
import { plate } from './paint.js';

// What the abilities of the commanders look like: equipment and hand signals,
// no glow and no rings on the ground. Time comes from the round alone.
const [COORDINATE, GUARD, SCOUT, INTERCEPT] = [0, 1, 2, 3];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = u => 1 - (1 - u) ** 3;
export const running = (s, leader) => s.skill.leader === leader && s.t < s.skill.until;
// Colour and width of the own tracers while the troops fire harder.
export const tracer = (s, y) => running(s, COORDINATE) || running(s, INTERCEPT) && y > interceptLine(s) ? ['#ffcf78', 2] : ['#75faff', 1.25];

export function createSkills(g) {
  const rect = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };

  // Coordination: the squad is linked for a moment, then everyone carries a
  // small marker, and streaks follow those who run.
  function links(s, t) {
    const list = [...s.army].sort((a, b) => a.y - b.y || a.x - b.x), strength = clamp((1.3 - t) / .5, 0, 1);
    if (strength) {
      g.save();
      g.globalAlpha = .75 * strength;
      g.strokeStyle = '#ffcf78';
      g.lineWidth = 1.3;
      g.setLineDash([5, 4]);
      g.lineDashOffset = -s.t * 60;
      g.beginPath();
      for (let i = 1; i < list.length; i++) if (i / list.length < t / .5) {
        g.moveTo(list[i - 1].x, list[i - 1].y - 27);
        g.lineTo(list[i].x, list[i].y - 27);
      }
      g.stroke();
      g.restore();
    }
  }
  function markers(s) {
    const left = s.skill.until - s.t;
    g.save();
    g.lineWidth = 2;
    g.lineJoin = 'round';
    for (const a of s.army) {
      const top = a.y - (a.k === 2 ? 74 : a.k ? 68 : 60), beat = Math.floor(s.t * 5 + a.x * .02) % 3;
      g.globalAlpha = Math.min(1, left / .4) * (beat ? .95 : .55);
      g.strokeStyle = '#ffcf78';
      g.beginPath();
      g.moveTo(a.x - 4, top);
      g.lineTo(a.x, top - 4);
      g.lineTo(a.x + 4, top);
      g.stroke();
      if (Math.abs(a.drive || 0) < 140 && !a.marching) continue;
      const back = a.marching ? 0 : -Math.sign(a.drive);
      g.globalAlpha *= .5;
      g.beginPath();
      for (const h of [12, 24, 36]) {
        g.moveTo(a.x + back * 12, a.y - h + (back ? 0 : 20));
        g.lineTo(a.x + back * 26, a.y - h + (back ? 0 : 30));
      }
      g.stroke();
    }
    g.restore();
  }
  // Protection: everyone raises a steel shield. Drawn before the soldier, who
  // stands behind it.
  function shield(s, a) {
    const k = s.skill, up = ease(clamp((s.t - k.at - .05 * (Math.abs(a.x - s.x) / 40)) / .22, 0, 1)) * clamp((k.until - s.t) / .25, 0, 1);
    if (!up) return;
    const big = a.k === 2, w = big ? 92 : a.k ? 42 : 34, h = big ? 34 : 40, x = a.x - w / 2, y = a.y - (big ? 62 : 56) + (1 - up) * 26;
    const struck = clamp(1 - (s.t - k.blocked) / .14, 0, 1);
    g.save();
    g.globalAlpha = up;
    plate(g, x - 1.5, y - 1.5, w + 3, h + 3, 5);
    g.fillStyle = '#060c16';
    g.fill();
    plate(g, x, y, w, h, 4);
    g.fillStyle = struck > .3 ? '#8fa6b6' : '#4b6072';
    g.fill();
    rect(x + 3, y + 1, w - 6, 2, '#b8ccd9');
    // Window, hinge in the middle and a strip that shows whose side it is.
    rect(x + 6, y + 6, w - 12, 6, '#0d2233');
    rect(x + 6, y + 6, w - 12, 1.4, '#7fd9f2');
    rect(a.x - 1, y + 14, 2, h - 17, '#2c3b4a');
    for (const side of [x + 2.5, x + w - 5.5]) rect(side, y + 15, 3, 9, '#ffb25e');
    if (struck) {
      g.strokeStyle = '#fff0cf';
      g.lineWidth = 1.5;
      g.globalAlpha = struck;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const q = x + w * (.15 + .7 * ((i * .37 + a.x * .013) % 1));
        g.moveTo(q, y);
        g.lineTo(q + (i % 2 ? 5 : -5), y - 7 - 2 * i);
      }
      g.stroke();
    }
    g.restore();
  }
  // Scout: a small drone flies ahead and marks targets with corners.
  function drone(s) {
    const k = s.skill, t = s.t - k.at, left = k.until - s.t, rise = s.front?.rise || 0;
    const come = ease(clamp(t / .9, 0, 1)), go = clamp((.7 - left) / .7, 0, 1) ** 2;
    const X = 225 + 62 * Math.sin(t * .7), Y = 300 - rise * .5 + 6 * Math.sin(t * 2.3);
    const x = s.x + (X - s.x) * come, y = 590 - rise + (Y - 590 + rise) * come - 420 * go, tilt = .12 * Math.cos(t * .7) * come;
    g.save();
    g.globalAlpha = .3;
    g.fillStyle = '#050b14';
    g.beginPath();
    g.ellipse(x + 10, y + 54, 17, 5, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.translate(x, y);
    g.rotate(tilt);
    // Arms and rotors
    g.lineCap = 'round';
    for (const [color, width] of [['#0a121c', 5], ['#5e7486', 2.4]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      for (const i of [-1, 1]) for (const j of [-1, 1]) {
        g.moveTo(0, 0);
        g.lineTo(i * 15, j * 8);
      }
      g.stroke();
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      g.fillStyle = '#cfe2ee30';
      g.beginPath();
      g.ellipse(i * 15, j * 8 - 2, 9, 4, 0, 0, 7);
      g.fill();
      const a = s.t * 47 + i + j;
      g.strokeStyle = '#e8f4fb';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(i * 15 - Math.cos(a) * 8, j * 8 - 2 - Math.sin(a) * 3);
      g.lineTo(i * 15 + Math.cos(a) * 8, j * 8 - 2 + Math.sin(a) * 3);
      g.stroke();
    }
    plate(g, -8, -6, 16, 12, 4);
    g.fillStyle = '#2b3b49';
    g.fill();
    g.strokeStyle = '#9db4c4';
    g.lineWidth = 1.2;
    g.stroke();
    rect(-3, 1, 6, 4, '#0a121c');
    rect(-1.5, 2, 3, 2, '#7dffe4');
    rect(-7, -4, 2, 2, Math.floor(s.t * 3) % 2 ? '#ff5a48' : '#4a2020');
    g.restore();
  }
  function marks(s) {
    g.save();
    g.lineCap = 'square';
    for (const f of s.foes) {
      if (!(f.marked > s.t) || f.hp <= 0) continue;
      const big = f.modules ? 80 * f.scale : f.boss ? 46 : f.tank ? 30 : f.air ? 26 : 11 + f.y * .012, tall = f.modules ? 96 * f.scale : f.boss ? 40 : f.tank ? 24 : f.air ? 20 : 17 + f.y * .02;
      const y = f.modules ? f.foot - tall : f.y - tall * .92 - (f.station && !f.air ? 6 : 0), arm = Math.min(9, big * .5);
      for (const [color, width] of [['#1a1206c0', 3.6], ['#ffd45e', 1.7]]) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        for (const i of [-1, 1]) for (const j of [-1, 1]) {
          g.moveTo(f.x + i * (big - arm), y + j * tall);
          g.lineTo(f.x + i * big, y + j * tall);
          g.lineTo(f.x + i * big, y + j * (tall - arm));
        }
        g.stroke();
      }
    }
    g.restore();
  }
  // Intercept: a straight line across the road, whoever passes it is dealt with.
  function barrier(s) {
    const t = s.t - s.skill.at, left = s.skill.until - s.t, y = interceptLine(s), half = 186 * ease(clamp(t / .35, 0, 1));
    g.save();
    g.globalAlpha = Math.min(1, left / .4) * (t < 1 ? .95 : .5);
    for (const [color, width] of [['#0a0f1ab0', 5], ['#ff9a4a', 2]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.setLineDash([16, 10]);
      g.beginPath();
      g.moveTo(s.x, y);
      g.lineTo(s.x - half, y);
      g.moveTo(s.x, y);
      g.lineTo(s.x + half, y);
      g.stroke();
    }
    g.restore();
  }
  function stopped(s) {
    g.save();
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (const f of s.foes) if (f.held > s.t && f.hp > 0) {
      const u = 1 - (f.held - s.t) / skills[INTERCEPT].hold;
      g.globalAlpha = 1 - u;
      g.strokeStyle = '#ffd9b0';
      g.beginPath();
      // Dust kicked up in front of the boots.
      for (const [dx, dy] of [[-11, 3], [-4, 6], [4, 6], [11, 3]]) {
        g.moveTo(f.x + dx, f.y + dy);
        g.lineTo(f.x + dx * (1.3 + u), f.y + dy + 5 * u);
      }
      g.stroke();
    }
    g.restore();
  }
  return {
    ground(s) {
      if (running(s, COORDINATE)) links(s, s.t - s.skill.at);
      if (running(s, INTERCEPT)) barrier(s);
    },
    shield(s, a) { if (running(s, GUARD)) shield(s, a); },
    above(s) {
      if (running(s, COORDINATE)) markers(s);
      if (running(s, INTERCEPT)) stopped(s);
      if (!running(s, SCOUT)) return;
      marks(s);
      drone(s);
    }
  };
}
