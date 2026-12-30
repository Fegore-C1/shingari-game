import { sheets } from './art.js';
import { recoil } from './motion.js';
import { light } from './vehicles.js';

// Kurogane as a puppet: body, two legs and two arms are pictures of their own.
// Places are pixels of the whole model, which is SIZE large. tools/bilder.py cuts
// the parts and prints their places.
const SIZE = [560, 617];
const parts = {
  legLeft: { sheet: 'kuroLegLeft', at: [65, 193], pivot: [172, 236], foot: [118, 512] },
  legRight: { sheet: 'kuroLegRight', at: [287, 234], pivot: [340, 262], foot: [396, 606] },
  cannon: { sheet: 'kuroCannon', at: [1, 132], pivot: [146, 158], muzzle: [28, 376] },
  body: { sheet: 'kuroBody', at: [91, 1] },
  shield: { sheet: 'kuroShield', at: [365, 169], pivot: [428, 186], middle: [474, 336] }
};
// The shoulder plate hides the joint of the shield arm. Outline in the picture
// of the body.
const PLATE = [[274, 92], [312, 82], [364, 90], [396, 150], [394, 196], [372, 230], [330, 206], [290, 168], [270, 160]];
// Angles of the shield arm: hanging, in front of his left and his right side.
const REST = -.06, OVER = { 1: .3, '-1': 1.12 };
const ease = u => u * u * (3 - 2 * u), clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const spin = ([x, y], [px, py], a) => [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)];

// How he stands now. Arms swing after their goal, feet stay where they landed.
// One state per round, advanced once for each moment that is drawn.
const poses = new WeakMap();
function poseOf(s, unit) {
  const b = s.boss;
  let p = poses.get(b);
  if (!p) poses.set(b, p = { t: s.t, shield: REST, cannon: 0, plant: [b.foot, b.foot], fell: null });
  const dt = clamp(s.t - p.t, 0, .1);
  p.t = s.t;
  const act = s.mission.siege.phases[b.phase], step = b.mode === 'walk' && b.hp > 0 ? (s.t - b.since) / act.pace % 1 : 0;
  p.lift = step > .2 && step < .8 ? Math.sin(Math.PI * (step - .2) / .6) : 0;
  p.leg = b.leg;
  for (const i of [0, 1]) {
    if (b.hp <= 0 || b.mode !== 'walk' || p.lift && i === b.leg) p.plant[i] += (b.foot - p.plant[i]) * Math.min(1, 7 * dt);
    p.plant[i] = Math.max(p.plant[i], b.foot - 22);
  }
  const follow = (key, goal, speed) => { p[key] += (goal - p[key]) * (1 - Math.exp(-speed * dt)); };
  follow('shield', b.screen.up ? OVER[b.screen.side] : b.mode === 'charge' ? -.2 : REST, 6);
  // The gun points where the next shot goes, otherwise it swings a little.
  const mark = b.shell ? { x: b.shell.x, y: 520 } : s.strikes.list.find(z => z.source === b) && { x: s.strikes.list.find(z => z.source === b).x, y: 620 };
  const [px, py] = parts.cannon.pivot, [mx, my] = parts.cannon.muzzle;
  const shoulder = [b.x + (px - SIZE[0] / 2) * unit, b.foot + (py - SIZE[1]) * unit];
  const aim = mark ? Math.atan2(mark.y - shoulder[1], mark.x - shoulder[0]) - Math.atan2(my - py, mx - px) : .05 * Math.sin(s.t * 1.1);
  follow('cannon', b.hp > 0 ? clamp(aim, -.95, .3) : .22, 7);
  p.dip = b.stomp > 0 ? 7 * Math.exp(-(s.t - b.stomp) * 8) : 0;
  if (b.hp <= 0) p.fell ??= s.t;
  p.fall = p.fell === null ? 0 : Math.min(1, (s.t - p.fell) / 1.9);
  return p;
}
// End of the barrel in the pixels of the model.
const muzzleOf = p => spin(parts.cannon.muzzle, parts.cannon.pivot, p.cannon);
export const striderPuppet = { size: SIZE, sheets: Object.values(parts).map(part => part.sheet), pose: poseOf, ends: p => ({ cannon: muzzleOf(p) }) };
const shieldOf = p => spin(parts.shield.middle, parts.shield.pivot, p.shield);

export function createStrider(g, worn) {
  // Draws one part, turned around its joint. k: field per pixel of the model.
  function limb(name, k, { angle = 0, dx = 0, dy = 0, squash = 1, image } = {}) {
    const { sheet, at, pivot = at, foot } = parts[name], picture = image || sheets[sheet];
    const [px, py] = squash === 1 ? pivot : foot;
    g.save();
    g.translate((px + dx) * k, (py + dy) * k);
    g.rotate(angle);
    g.scale(1, squash);
    g.drawImage(picture, (at[0] - px) * k, (at[1] - py) * k, picture.naturalWidth * k || picture.width * k, picture.naturalHeight * k || picture.height * k);
    g.restore();
  }
  // The arm with the shield breaks off and stays on the ground.
  function debris(s, shape) {
    const f = s.boss.screen;
    if (!f.broken) return;
    const u = Math.min(1, (s.t - f.fell) / .75), k = shape.width / shape.scale * f.scale / SIZE[0], { at, middle } = parts.shield, picture = sheets.kuroShield;
    const from = [f.x + (middle[0] - SIZE[0] / 2) * k, f.foot + (middle[1] - SIZE[1]) * k], to = [f.x + 236 * k, f.foot - 40 * k], fall = u * u;
    g.save();
    g.fillStyle = `rgba(5,9,18,${.5 * u})`;
    g.beginPath();
    g.ellipse(to[0] + 4, to[1] + 7, 104 * k, 36 * k, 0, 0, 7);
    g.fill();
    g.translate(from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * fall);
    g.scale(1, 1 - .42 * fall);
    g.rotate(1.25 * fall);
    g.drawImage(picture, (at[0] - middle[0]) * k, (at[1] - middle[1]) * k, picture.naturalWidth * k, picture.naturalHeight * k);
    g.restore();
  }
  function shoulderPlate(k, image, dx, dy) {
    const [x, y] = parts.body.at;
    g.save();
    g.beginPath();
    for (const [u, v] of PLATE) g.lineTo((x + u + dx) * k, (y + v + dy) * k);
    g.clip();
    limb('body', k, { dx, dy, image });
    g.restore();
  }
  // Blue shimmer on the side the shield covers, brighter with every hit.
  function cover(s, p, k, dx, dy) {
    const g0 = s.boss.screen;
    if (!g0.up) return;
    const hit = Math.max(0, 1 - (s.t - g0.hit) / .16), [x, y] = shieldOf(p);
    g.globalAlpha = (s.t < g0.ready ? .1 : .2 + .06 * Math.sin(s.t * 5)) + .5 * hit;
    g.globalCompositeOperation = 'lighter';
    light(g, (x + dx) * k, (y + dy) * k, 10 * k, '#4fb8ff');
    g.globalAlpha *= .7;
    g.drawImage(glow(), (x + dx - 130) * k, (y + dy - 150) * k, 260 * k, 300 * k);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  let tile = null;
  function glow() {
    if (tile) return tile;
    tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const c = tile.getContext('2d'), fill = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    fill.addColorStop(0, '#7fd0ffb0');
    fill.addColorStop(1, '#2f8cff00');
    c.fillStyle = fill;
    c.fillRect(0, 0, 64, 64);
    return tile;
  }

  return function draw(s, shape) {
    const b = s.boss, { width, foot, scale, pose: p } = shape, k = width / SIZE[0], unit = scale / k;
    debris(s, shape);
    // He kneels, his body follows, then he tips to the side.
    const kneel = ease(clamp(p.fall / .55, 0, 1)), tip = ease(clamp((p.fall - .5) / .5, 0, 1));
    const lean = p.lift * (p.leg ? -1 : 1), hurt = b.phase === 2 && b.hp > 0 ? Math.sin(s.t * 31) * Math.max(0, Math.sin(s.t * 2.3)) : 0;
    const stagger = b.mode === 'stun' && b.hp > 0 ? Math.sin((s.t - b.since) * 9) * Math.exp(-(s.t - b.since) * 1.4) : 0;
    const breath = b.hp > 0 ? 2.4 * Math.sin(s.t * 1.8) : 0, brace = b.mode === 'charge' ? 7 * Math.min(1, (s.t - b.since) / .6) : 0;
    const dx = 5 * lean + 1.6 * hurt + 15 * stagger, dy = -4 * p.lift + p.dip + breath + brace + 116 * kneel + 18 * Math.abs(stagger);
    g.save();
    g.translate(b.x, foot);
    g.rotate(-.13 * tip);
    g.scale(1, 1 - .09 * tip);
    g.translate(-width / 2, -SIZE[1] * k);
    const squash = 1 - .38 * kneel;
    for (const [i, name] of ['legLeft', 'legRight'].entries()) {
      const up = p.lift && p.leg === i ? 17 * p.lift : 0;
      limb(name, k, { dy: (p.plant[i] - b.foot) / k - up, angle: (i ? -.12 : .1) * kneel + (up ? (i ? -.02 : .02) * p.lift : 0), squash: squash === 1 ? 1 : squash });
    }
    const kick = recoil(s.t, b.shotAt), [mx, my] = muzzleOf(p), [px, py] = parts.cannon.pivot, far = Math.hypot(mx - px, my - py);
    limb('cannon', k, { angle: p.cannon, dx: dx - (mx - px) / far * 26 * kick, dy: dy - (my - py) / far * 26 * kick });
    const body = worn(sheets.kuroBody, b.phase);
    limb('body', k, { dx, dy, image: body });
    // The furnace in his chest glows while he charges, everything goes dark in the end.
    const life = 1 - p.fall, heat = b.mode === 'charge' ? Math.min(1, (s.t - b.since) / 2) : b.phase / 4;
    if (life > .05 || Math.sin(s.t * 17) > .5) {
      light(g, (315 + dx) * k, (189 + dy) * k, (2 + 7 * heat * (.7 + .3 * Math.sin(s.t * 9))) * scale * life, '#ff7a2a');
      light(g, (285 + dx) * k, (99 + dy) * k, (1.5 + .5 * Math.sin(s.t * 3)) * scale * (.2 + .8 * life), '#ff5a3c');
    }
    if (!b.screen.broken) {
      limb('shield', k, { angle: p.shield + .5 * kneel, dx, dy });
      shoulderPlate(k, body, dx, dy);
      cover(s, p, k, dx, dy);
    } else if (p.fall < .8) {
      // Sparks at the torn joint.
      const n = Math.floor(s.t * 9);
      if (Math.sin(n * 7.7) > .1) for (let i = 0; i < 3; i++) light(g, (428 + dx + 26 * Math.sin(n * 3 + i * 5)) * k, (212 + dy + 30 * Math.abs(Math.sin(n + i * 2.1))) * k, .9 * unit * k, i ? '#ffd27a' : '#fff4d0');
    }
    g.restore();
  };
}
