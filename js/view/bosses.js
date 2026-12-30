import { sheets } from './art.js';
import { recoil } from './motion.js';
import { createCruiser, cruiserPuppet } from './cruiser.js';
import { createStrider, striderPuppet } from './strider.js';
import { light } from './vehicles.js';

// Painted bosses, named by "look" in missions.js. Places are shares of
// the picture, foot is the lowest point on the field, shade the height of the
// shadow above it and its thickness. needs: pictures without which a plain
// gun stands in. The weapons of Eisen-Oni are pictures of their own: box is
// their place, pivot and muzzle the ends of the barrel, all in pixels. A puppet
// has moving parts, see strider.js (Kurogane) and cruiser.js (Kaiken).
const looks = {
  oni: {
    needs: ['oni', 'oniLauncher', 'oniCannon'], size: [440, 521],
    width: 196, vent: [.512, .356], eyes: [.517, .746], shade: [13, 19],
    muzzles: { launcher: [.2, .405], cannon: [.795, .413] },
    weapons: {
      launcher: { box: [60, 65], pivot: [146, 84], muzzle: [88, 211] },
      cannon: { box: [281, 94], pivot: [302, 106], muzzle: [350, 215] }
    },
    tracks: [[41, 466, 66, 50], [333, 466, 66, 50]],
    wear: [
      { burns: [[330, 330, 52], [96, 410, 44], [214, 86, 34]], cracks: [[300, 300, 338, 330, 326, 356, 352, 384], [128, 388, 98, 404, 84, 436]] },
      { burns: [[214, 300, 70], [368, 170, 48], [60, 180, 46], [250, 420, 40]], cracks: [[196, 262, 222, 292, 206, 318, 236, 346, 228, 372], [380, 150, 356, 176, 368, 204], [64, 158, 82, 184, 70, 206], [262, 392, 240, 414, 256, 440]] }
    ]
  },
  kuro: {
    puppet: striderPuppet, needs: striderPuppet.sheets, size: striderPuppet.size,
    width: 240, vent: [.5625, .306], eyes: [.508, .159], shade: [36, 32], dark: .46, muzzles: { cannon: [.05, .61] },
    wear: [
      { burns: [[152, 176, 46], [52, 96, 40]], cracks: [[128, 150, 150, 168, 142, 186, 164, 204], [330, 104, 318, 130, 334, 150], [40, 74, 58, 92, 50, 112]] },
      { burns: [[268, 44, 30], [330, 130, 52], [196, 246, 38], [118, 118, 34]], cracks: [[206, 150, 226, 172, 214, 196, 238, 214], [300, 150, 322, 170, 312, 190], [90, 60, 104, 84, 96, 108, 116, 128]] }
    ]
  },
  // The lowest point is the tip of the bows.
  kaiken: {
    puppet: cruiserPuppet, needs: cruiserPuppet.sheets, size: cruiserPuppet.size,
    width: 300, vent: [.5, .07], eyes: [.5, .63],
    wear: [
      { burns: [[330, 300, 54], [120, 520, 46], [206, 96, 38]], cracks: [[300, 262, 326, 286, 312, 310, 340, 336], [92, 486, 116, 512, 100, 540, 124, 566], [196, 74, 214, 98, 202, 120]] },
      { burns: [[220, 398, 60], [430, 560, 50], [330, 60, 44], [110, 640, 34]], cracks: [[190, 360, 216, 388, 204, 414, 238, 440, 226, 464], [410, 520, 438, 552, 420, 580, 446, 612], [316, 30, 336, 58, 322, 86], [96, 610, 118, 636, 104, 662]] }
    ]
  }
};
const LIGHT = '#ff8a3a';
const parts = { launcher: 'oniLauncher', cannon: 'oniCannon' };

// Size and important points in the current picture, or null when the boss has
// no painted look or one of its pictures is missing.
export function bossShape(s) {
  const look = looks[s.mission.look], b = s.boss;
  if (!look || !b?.modules || !look.needs.every(name => sheets[name])) return null;
  const { scale, foot } = b, width = look.width * scale, height = width * look.size[1] / look.size[0];
  const left = b.x - width / 2, top = foot - height;
  const place = ([x, y]) => ({ x: left + x * width, y: top + y * height });
  const pose = look.puppet ? look.puppet.pose(s, width / look.size[0]) : null;
  const ends = pose ? Object.fromEntries(Object.entries(look.puppet.ends(pose)).map(([key, at]) => [key, at.map((v, i) => v / look.size[i])])) : look.muzzles;
  const muzzle = Object.fromEntries(Object.entries(ends).map(([key, at]) => [key, place(at)]));
  return { look, pose, image: sheets[look.needs[0]], scale, foot, width, height, left, top, middle: top + height * .52, muzzle, muzzles: Object.values(muzzle), vent: place(look.vent), eyes: place(look.eyes) };
}
// The same machine after hard hits: burns and glowing cracks. Painted once for
// each phase and kept.
const worn = new Map();
function hull(look, image, phase) {
  if (!phase || !look.wear) return image;
  const key = image.src + phase;
  if (worn.has(key)) return worn.get(key);
  const tile = document.createElement('canvas');
  tile.width = image.naturalWidth;
  tile.height = image.naturalHeight;
  const c = tile.getContext('2d');
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.lineJoin = c.lineCap = 'round';
  for (const { burns, cracks } of look.wear.slice(0, phase)) {
    for (const [x, y, r] of burns) {
      const fill = c.createRadialGradient(x, y, r * .15, x, y, r);
      fill.addColorStop(0, '#070608e8');
      fill.addColorStop(.55, '#0b090bb0');
      fill.addColorStop(1, '#0b090b00');
      c.fillStyle = fill;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (const line of cracks) for (const [color, width] of [['#050406', 8], ['#a8310c', 4], ['#ffb053', 1.8]]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let i = 0; i < line.length; i += 2) c.lineTo(line[i], line[i + 1]);
      c.stroke();
    }
  }
  worn.set(key, tile);
  return tile;
}

export function createBosses(g) {
  const worn = name => (image, phase) => hull(looks[name], image, phase);
  const puppets = { kuro: createStrider(g, worn('kuro')), kaiken: createCruiser(g, worn('kaiken')) };
  let round = null, fell = null;
  // Links of the tracks run while the machine rolls.
  function tracks(s, look, k) {
    const run = s.boss.mode === 'roll' ? s.boss.foot * 3.1 : 0;
    for (const [x, y, w, h] of look.tracks) for (let i = 0; i < 6; i++) {
      const at = ((i * h / 6 + run) % h + h) % h;
      g.fillStyle = '#04060bb0';
      g.fillRect((x) * k, (y + at) * k, w * k, 2.6 * k);
      g.fillStyle = '#c3cbd646';
      g.fillRect((x) * k, (y + at + 3) * k, w * k, 1.4 * k);
    }
  }
  // A weapon turns a little towards its target and slides back with the shot.
  function weapon(s, look, key, k) {
    const { box, pivot, muzzle } = look.weapons[key], m = s.boss.modules[key], image = sheets[parts[key]];
    if (m.broken) return;
    const kick = recoil(s.t, m.shotAt), length = Math.hypot(muzzle[0] - pivot[0], muzzle[1] - pivot[1]);
    const goal = m.aim?.x ?? (s.strikes.list.find(z => z.source === m)?.x);
    m.turn = (m.turn ?? 0) + ((goal == null ? 0 : Math.max(-.13, Math.min(.13, (s.boss.x - goal) * .0011))) - (m.turn ?? 0)) * .08;
    g.save();
    g.translate(pivot[0] * k, pivot[1] * k);
    g.rotate(m.turn);
    g.translate((pivot[0] - muzzle[0]) / length * 11 * kick * k, (pivot[1] - muzzle[1]) / length * 11 * kick * k);
    g.drawImage(image, (box[0] - pivot[0]) * k, (box[1] - pivot[1]) * k, image.naturalWidth * k, image.naturalHeight * k);
    g.restore();
  }
  // Engines shake, a shot pushes back.
  function machine(s, { look, image, width, height, foot }) {
    const b = s.boss, k = width / look.size[0];
    g.save();
    g.translate(b.x - width / 2, foot + .45 * Math.sin(s.t * 41) - 4 * recoil(s.t, b.shotAt) - height);
    g.drawImage(hull(look, image, b.phase), 0, 0, width, height);
    tracks(s, look, k);
    // The slits are shut while the machine rolls and fires.
    if (b.armored) {
      g.fillStyle = '#0a0a10d8';
      g.fillRect(208 * k, 163 * k, 37 * k, 46 * k);
      g.fillStyle = '#59606d';
      for (let i = 0; i < 4; i++) g.fillRect(208 * k, (165 + i * 11.5) * k, 37 * k, 7.5 * k);
    }
    for (const key in look.weapons) weapon(s, look, key, k);
    g.restore();
  }
  function ground({ look, width, foot, scale }, x, strength = 1) {
    g.fillStyle = `rgba(5,9,18,${(look.dark ?? .6) * strength})`;
    g.beginPath();
    g.ellipse(x, foot - look.shade[0] * scale, width * .52, look.shade[1] * scale, 0, 0, 7);
    g.fill();
  }
  // Glow at the barrel while a mark lies on the ground, a flash with the shot.
  const glow = (shape, at, next, wait, now) => light(g, at.x, at.y, (1.5 + 4.5 * Math.max(0, Math.min(1, 1 - (next - now) / wait))) * shape.scale, LIGHT);
  function flash(s, shape, at, since) {
    const age = s.t - (since ?? -9);
    if (age >= 0 && age < .1) light(g, at.x, at.y, 13 * shape.scale * (1 - age / .1), '#fff0c4');
  }
  function weapons(s, shape) {
    const b = s.boss, { launcher, cannon } = shape.muzzle;
    if (b.shell) glow(shape, cannon, b.shell.at, b.shell.wait, s.t);
    const next = s.strikes.list.find(z => z.source === (b.modules.launcher ?? b));
    if (next) glow(shape, launcher ?? cannon, next.at, next.wait, s.t);
    if (shape.pose) flash(s, shape, cannon, b.shotAt);
    else for (const key in b.modules) if (!b.modules[key].broken) flash(s, shape, shape.muzzle[key], b.modules[key].shotAt);
  }
  // After its defeat the machine goes dark and sinks until the report opens.
  function wreck(s, shape) {
    fell ??= s.t;
    const u = Math.min(1, (s.t - fell) / 1.3), { look, image, width, height } = shape;
    ground(shape, s.boss.x, 1 - .4 * u);
    g.save();
    g.translate(s.boss.x, shape.foot + 5 * u);
    g.rotate(.02 * u);
    g.scale(1, 1 - .1 * u);
    g.drawImage(hull(look, image, 2), -width / 2, -height, width, height);
    g.translate(-width / 2, -height);
    for (const key in look.weapons) weapon(s, look, key, width / look.size[0]);
    g.restore();
    // The lights go out, only the fires inside flicker on.
    for (const [i, at] of [shape.vent, shape.eyes, ...shape.muzzles].entries()) {
      const left = (1 - u) + .35 * Math.max(0, Math.sin(s.t * 13 + i * 2));
      light(g, at.x, at.y, (1 + 6 * left) * shape.scale, i % 2 ? '#ff5a2c' : '#ffb053');
    }
  }
  return function draw(s, shape) {
    if (round !== s) [round, fell] = [s, null];
    if (shape.pose) {
      if (shape.look.shade) ground(shape, s.boss.x);
      puppets[s.mission.look](s, shape);
      if (s.boss.hp > 0) weapons(s, shape);
      return;
    }
    if (s.boss.hp <= 0) return wreck(s, shape);
    ground(shape, s.boss.x);
    machine(s, shape);
    const hot = s.boss.armored ? 0 : .5 + .5 * Math.sin(s.t * 7);
    if (hot) light(g, shape.vent.x, shape.vent.y, (3 + 9 * hot) * shape.scale, '#ff6a2a');
    light(g, shape.eyes.x, shape.eyes.y, (1.6 + .5 * Math.sin(s.t * 3)) * shape.scale, '#ff5a3c');
    weapons(s, shape);
  };
}
