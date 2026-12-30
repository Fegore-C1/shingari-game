import { sheets } from './art.js';
import { recoil } from './motion.js';
import { light } from './vehicles.js';

// Kaiken as a puppet: hull, ramp, two guns and a shield that moves to the other
// side. Places are pixels of the whole model, which is SIZE large with its axis in
// the middle. tools/bilder.py cuts the parts and prints their places. Gun and
// shield are painted once, on the other side stands their mirror image.
const SIZE = [560, 736], AXIS = 280;
const gun = { at: [34, 148], pivot: [136, 186], muzzle: [66, 420] }, shield = { at: [366, 87], middle: [470, 340] }, ramp = { at: [185, 513] };
const FOAM = '#e9fbff', SPLIT = 420;
const ease = u => u * u * (3 - 2 * u), clamp = (n, a, b) => Math.max(a, Math.min(b, n));

// Angle of the gun in the picture of the left side, turned by "a".
const end = a => {
  const [px, py] = gun.pivot, dx = gun.muzzle[0] - px, dy = gun.muzzle[1] - py;
  return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
};
const ends = p => {
  const [x, y] = end(p.turn[p.gun]);
  return { cannon: [p.gun ? SIZE[0] - x : x, y] };
};

// What moves, advanced once for each moment that is drawn.
const poses = new WeakMap();
function pose(s, unit) {
  const b = s.boss, g = b.screen;
  let p = poses.get(b);
  if (!p) poses.set(b, p = { t: s.t, side: 1, open: 0, ramp: 0, gun: 0, turn: [0, 0], lost: [], both: true, tile: null, fell: null });
  const dt = clamp(s.t - p.t, 0, .1);
  p.t = s.t;
  const follow = (key, goal, speed) => { p[key] += (goal - p[key]) * (1 - Math.exp(-speed * dt)); };
  p.side += clamp(g.side - p.side, -2.6 * dt, 2.6 * dt);
  follow('open', b.hp > 0 && !g.up && !g.broken ? 1 : 0, 7);
  follow('ramp', b.phase && !b.modules.ramp.broken ? 1 : 0, 3.2);
  // Plates that came off float away for a moment: [side, second].
  if (p.both && !g.both) p.lost.push([-1, s.t]);
  if (g.broken && !p.broken) p.lost.push([g.side, s.t]);
  p.both = g.both;
  p.broken = g.broken;
  // The gun on the open side fires, without a shield the one closer to the target.
  const next = b.shell || s.strikes.list.find(z => z.source === b);
  if (next && !p.aimed) p.gun = g.broken ? Number(next.x > b.x) : g.side > 0 ? 0 : 1;
  p.aimed = !!next;
  for (const i of [0, 1]) {
    let goal = 0;
    if (next && i === p.gun) {
      const x = b.x + (i ? 1 : -1) * (AXIS - gun.pivot[0]) * unit, y = b.foot + (gun.pivot[1] - SIZE[1]) * unit;
      const base = Math.atan2(gun.muzzle[1] - gun.pivot[1], gun.muzzle[0] - gun.pivot[0]);
      goal = clamp(Math.atan2((next.y ?? 620) - 60 - y, (i ? -1 : 1) * (next.x - x)) - base, -.34, .2);
    }
    p.turn[i] += (goal - p.turn[i]) * (1 - Math.exp(-5 * dt));
  }
  if (b.hp <= 0) p.fell ??= s.t;
  return p;
}
export const cruiserPuppet = { size: SIZE, sheets: ['kaikenHull', 'kaikenRamp', 'kaikenGun', 'kaikenShield'], pose, ends };

export function createCruiser(g, worn) {
  // Everything below is drawn in pixels of the model, the axis at x = 0.
  function weapon(c, s, p, i) {
    const image = sheets.kaikenGun, [px, py] = gun.pivot, [mx, my] = gun.muzzle, far = Math.hypot(mx - px, my - py);
    const kick = i === p.gun ? 20 * recoil(s.t, s.boss.shotAt) : 0;
    c.save();
    c.scale(i ? -1 : 1, 1);
    c.translate(px - AXIS, py);
    c.rotate(p.turn[i]);
    c.translate(-(mx - px) / far * kick, -(my - py) / far * kick);
    c.drawImage(image, gun.at[0] - px, gun.at[1] - py);
    c.restore();
  }
  // side: 1 is the right side, in between the shield runs across the deck.
  function plates(side, open) {
    if (Math.abs(side) < .04) return;
    g.save();
    g.scale(side, 1);
    g.translate(16 * open, -6 * open);
    g.drawImage(sheets.kaikenShield, shield.at[0] - AXIS, shield.at[1]);
    g.restore();
  }
  // Slides out from under the bow. "open": 0 shut, 1 down.
  function slide(c, open) {
    const image = sheets.kaikenRamp, w = image.naturalWidth, h = image.naturalHeight, out = h * open;
    if (out > 2) c.drawImage(image, 0, h - out, w, out, ramp.at[0] - AXIS, ramp.at[1], w, out);
  }
  let tile = null;
  function shimmer(side, strength) {
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = tile.height = 64;
      const c = tile.getContext('2d'), fill = c.createRadialGradient(32, 32, 4, 32, 32, 32);
      fill.addColorStop(0, '#7fd0ffa0');
      fill.addColorStop(1, '#2f8cff00');
      c.fillStyle = fill;
      c.fillRect(0, 0, 64, 64);
    }
    g.globalAlpha = strength;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(tile, side * (shield.middle[0] - AXIS) - 105, shield.middle[1] - 250, 210, 500);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  function foam(x, y, rx, ry, alpha, angle = 0) {
    g.globalAlpha = clamp(alpha, 0, 1);
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, 7);
    g.fill();
  }
  // Water in the shadow of the hull, a wave in front of both bows, foam behind.
  function water(s, run) {
    g.fillStyle = '#02101b8c';
    g.beginPath();
    g.ellipse(10, 380, 268, 380, 0, 0, 7);
    g.fill();
    g.fillStyle = FOAM;
    for (let i = 0; i < 26; i++) {
      const u = (s.t * (.5 + .4 * run) + i * .618) % 1, side = i % 2 ? 1 : -1, bow = i % 4 < 2;
      const x = side * (156 + (bow ? 1 : -1) * (8 + 74 * u)), y = 728 - 96 * u + i % 3 * 5;
      foam(x, y, 7 + 14 * u, 3 + 6 * u, (.2 + .42 * run) * (1 - u) * Math.min(1, u * 7), side * (bow ? .6 : -.6));
    }
    for (let i = 0; i < 14; i++) {
      const u = (s.t * .7 + i * .618) % 1;
      foam((i % 7 - 3) * 34, 34 - 80 * u, 12 + 16 * u, 6 + 8 * u, .34 * run * (1 - u) * Math.min(1, u * 6));
    }
    g.globalAlpha = 1;
  }
  // Plates that came off slide into the water.
  function debris(s, p) {
    p.lost = p.lost.filter(([, at]) => s.t - at < 2.4);
    for (const [side, at] of p.lost) {
      const u = (s.t - at) / 2.4, cut = ease(clamp((u - .25) / .75, 0, 1)), image = sheets.kaikenShield, w = image.naturalWidth, h = image.naturalHeight;
      g.save();
      g.scale(side, 1);
      g.translate(shield.middle[0] - AXIS + 95 * ease(Math.min(1, u * 1.6)), shield.middle[1] + 60 * u);
      g.rotate(.55 * u);
      g.globalAlpha = 1 - .5 * cut;
      g.drawImage(image, 0, h * cut, w, h * (1 - cut), -w / 2, -h / 2 + h * cut, w, h * (1 - cut));
      g.fillStyle = FOAM;
      for (let i = 0; i < 9; i++) foam(Math.cos(i * 2.4) * w * .5, -h / 2 + h * cut + Math.sin(i * 5) * 12, 9 + 9 * u, 4 + 4 * u, .6 * (1 - u));
      g.restore();
    }
    g.globalAlpha = 1;
  }
  // Drawn once in its last state, then broken in two.
  function snapshot(s, p) {
    const c = document.createElement('canvas');
    [c.width, c.height] = SIZE;
    const draw = c.getContext('2d');
    draw.translate(AXIS, 0);
    slide(draw, p.ramp);
    draw.drawImage(worn(sheets.kaikenHull, 2), 22 - AXIS, 0);
    for (const i of [0, 1]) weapon(draw, s, p, i);
    return c;
  }
  // The hull breaks amidships. Water runs in there, so both halves go under from
  // the break and their ends rise. "part": 0 stern, 1 bow.
  function half(s, p, part, age) {
    const u = clamp((age - .8) / 3, 0, 1), cut = ease(u), sign = part ? 1 : -1;
    const from = part ? SPLIT : 0, high = part ? SIZE[1] - SPLIT : SPLIT, left = high * (1 - cut);
    if (left < 3) return;
    g.save();
    g.translate(sign * 9 * u, SPLIT + sign * 14 * u);
    g.rotate((part ? .13 : -.09) * cut);
    g.globalAlpha = 1 - .45 * cut * cut;
    // Seen from above the rising end becomes shorter.
    const squeeze = 1 - .16 * cut, top = part ? high * cut * squeeze : -high * squeeze;
    g.beginPath();
    // A torn edge instead of a straight one.
    const edge = part ? top : -high * cut * squeeze;
    g.moveTo(-AXIS, edge);
    for (let i = 0; i <= 14; i++) g.lineTo(-AXIS + i * 40, edge + (i % 2 ? 9 : -9) + 7 * Math.sin(i * 2.3));
    g.lineTo(AXIS, part ? high : -high);
    g.lineTo(-AXIS, part ? high : -high);
    g.clip();
    g.drawImage(p.tile, 0, from, SIZE[0], high, -AXIS, part ? 0 : -high * squeeze, SIZE[0], high * squeeze);
    g.restore();
    g.globalAlpha = 1;
  }
  function wreck(s, p, k) {
    const age = s.t - p.fell, shock = Math.exp(-age * 2.2);
    p.tile ??= snapshot(s, p);
    if (age > 7) return;
    g.fillStyle = '#02101b';
    g.globalAlpha = .5 * clamp(1.3 - age / 4.4, 0, 1);
    g.beginPath();
    g.ellipse(0, SPLIT, 250, 330 * clamp(1.2 - age / 6, .3, 1), 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.save();
    g.translate(9 * shock * Math.sin(age * 41), 5 * shock * Math.cos(age * 37));
    for (const part of [0, 1]) half(s, p, part, age);
    g.restore();
    // The fire inside shows at the break until the water is there.
    if (age < 2.6) for (let i = 0; i < 13; i++) {
      const flare = Math.sin(s.t * (11 + i % 4) + i * 2.3);
      if (flare > 0) light(g, -190 + i * 32 + 9 * Math.sin(i * 7), SPLIT + 16 * Math.sin(i * 4.1), (2 + 5 * flare) * clamp(1.8 - age * .7, 0, 1), i % 3 ? '#ff7a2a' : '#ffd27a');
    }
    g.fillStyle = FOAM;
    for (let i = 0; i < 46; i++) {
      const v = (s.t * (.7 + i % 5 * .08) + i * .618) % 1, a = i * i * 1.7, r = 30 + i % 7 * 12 + 170 * v;
      foam(Math.cos(a) * r, SPLIT + Math.sin(a) * r * .8, 7 + 17 * v, 4 + 8 * v, .6 * (1 - v) * clamp(age - .3, 0, 1) * clamp(2.1 - age / 3.3, 0, 1));
    }
    g.strokeStyle = FOAM;
    for (const delay of [.2, 1.1, 2, 3.1]) if (age > delay && age < delay + 2.4) {
      const v = (age - delay) / 2.4;
      g.globalAlpha = .55 * (1 - v);
      g.lineWidth = (4 * (1 - v) + 1) / k * .5;
      g.beginPath();
      g.ellipse(0, SPLIT, 130 + 300 * v, 110 + 270 * v, 0, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  return function draw(s, shape) {
    const b = s.boss, { width, foot, pose: p } = shape, k = width / SIZE[0], { screen } = b;
    g.save();
    g.translate(b.x, foot - SIZE[1] * k);
    g.scale(k, k);
    if (b.hp <= 0) {
      wreck(s, p, k);
      g.restore();
      return;
    }
    const run = b.mode === 'cruise' && foot < s.mission.siege.to ? 1 : .35, stun = b.mode === 'stun' ? Math.sin((s.t - b.since) * 8) * Math.exp(-(s.t - b.since) * 1.3) : 0;
    water(s, run);
    debris(s, p);
    g.translate(0, 368 + 3 * Math.sin(s.t * 1.3) - 5 * recoil(s.t, b.shotAt));
    g.rotate(.006 * Math.sin(s.t * .9) + .022 * stun);
    g.translate(0, -368);
    // The well behind the ramp lies in the dark.
    g.fillStyle = '#04070cb8';
    g.fillRect(ramp.at[0] - AXIS + 16, ramp.at[1], 158, 44 + 34 * (1 - p.ramp));
    slide(g, p.ramp);
    g.drawImage(worn(sheets.kaikenHull, b.phase), 22 - AXIS, 0);
    // The shield covers the gun on its side.
    const free = [0, 1].filter(i => screen.broken || (i ? 1 : -1) * p.side < 0), kept = [0, 1].filter(i => !free.includes(i));
    if (screen.both) plates(-1, p.open);
    for (const i of kept) weapon(g, s, p, i);
    if (!screen.broken) plates(p.side, p.open);
    for (const i of free) weapon(g, s, p, i);
    const hit = Math.max(0, 1 - (s.t - screen.hit) / .16), glow = (screen.up ? s.t < screen.ready ? .1 : .3 + .07 * Math.sin(s.t * 5) : 0) + .5 * hit * Number(screen.up);
    if (glow) for (const side of screen.both ? [-1, 1] : [screen.side]) shimmer(side, glow);
    // Engines, both faces and the ramp.
    for (const x of [-65, 0, 65]) light(g, x, 46, (4 + 5 * run + 1.5 * Math.sin(s.t * 9 + x)), '#ff8a3a');
    const heat = b.mode === 'charge' ? Math.min(1, (s.t - b.since) / 2) : 0;
    light(g, 0, 470, 4 + 8 * heat + 1.5 * Math.sin(s.t * 3), '#ff5a3c');
    if (b.modules.ramp.broken) {
      const n = Math.floor(s.t * 8);
      if (Math.sin(n * 7.7) > 0) for (let i = 0; i < 3; i++) light(g, -60 + 60 * i + 14 * Math.sin(n * 3 + i), 522 + 8 * Math.sin(n + i * 2), 3.5, i % 2 ? '#fff4d0' : '#ffae4a');
    }
    g.restore();
  };
}
