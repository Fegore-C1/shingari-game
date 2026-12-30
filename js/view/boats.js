import { sheets } from './art.js';
import { boats } from '../data/boats.js';
import { recoil } from './motion.js';
import { afloat } from '../sim/boats.js';
import { doorOf } from '../sim/cruiser.js';
import { plate } from './paint.js';
import { fighter } from './troops.js';
import { light } from './vehicles.js';

// The boats of sim/boats.js: painted hull with the bow down, wake, the soldiers
// aboard, the ramp, damage and the way under. Places are shares of the picture.
const FOAM = '#e9fbff', OWN = '#7dffe4', WARN = '#ffb03a', HOT = '#ff6a4a';
// ramp: the plate that slides out, seats: the first to leave stands closest to it,
// lamps, turret: the gun of an escort. wear: burns [x, y, radius] and cracks after
// half and after three quarters of the damage.
const looks = {
  craft: {
    sheet: 'boatCraft', ramp: [.285, .622, .43, .275], lamps: [[.5, .322], [.5, .965]], tall: 31,
    seats: [[.38, .70], [.505, .715], [.63, .70], [.40, .625], [.52, .64], [.62, .61], [.41, .55], [.515, .56], [.60, .53]],
    wear: [
      { burns: [[.26, .6, .18], [.73, .34, .14]], cracks: [[.25, .546, .325, .594, .275, .641, .35, .692]] },
      { burns: [[.79, .678, .2], [.51, .22, .17], [.5, .85, .14]], cracks: [[.775, .62, .71, .667, .775, .714, .725, .758], [.4, .168, .49, .211, .45, .255]] }
    ]
  },
  barge: {
    sheet: 'boatBarge', ramp: [.324, .573, .351, .331], lamps: [[.498, .158], [.498, .97]], tall: 34,
    seats: [[.38, .74], [.5, .76], [.62, .74], [.38, .62], [.5, .64], [.62, .62], [.42, .51], [.58, .51]],
    wear: [
      { burns: [[.2, .55, .11], [.74, .3, .1]], cracks: [[.16, .44, .22, .5, .18, .57, .25, .63]] },
      { burns: [[.82, .62, .13], [.45, .14, .1], [.3, .9, .09]], cracks: [[.8, .5, .85, .57, .79, .62, .86, .7], [.42, .08, .47, .14, .44, .2]] }
    ]
  },
  gunboat: {
    sheet: 'boatGun', lamps: [[.5, .96]], turret: [.5, .394], seats: [],
    wear: [
      { burns: [[.3, .58, .18], [.75, .2, .14]], cracks: [[.28, .52, .36, .58, .3, .64, .38, .7]] },
      { burns: [[.66, .72, .18], [.4, .16, .16]], cracks: [[.62, .66, .7, .72, .62, .78], [.36, .12, .44, .17, .38, .22]] }
    ]
  }
};

export function createBoats(g, { rect, label }, emit) {
  const worn = new Map();
  let crew = null, soft = null, smokeAt = new WeakMap();
  // Painted once for each state and kept.
  function hull(kind, image, damage) {
    if (!damage) return image;
    const key = kind + damage;
    if (worn.has(key)) return worn.get(key);
    const tile = document.createElement('canvas'), W = tile.width = image.naturalWidth, H = tile.height = image.naturalHeight;
    const c = tile.getContext('2d');
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.lineJoin = c.lineCap = 'round';
    for (const { burns, cracks } of looks[kind].wear.slice(0, damage)) {
      for (const [u, v, size] of burns) {
        const x = u * W, y = v * H, r = size * W, fill = c.createRadialGradient(x, y, r * .15, x, y, r);
        fill.addColorStop(0, '#070608f0');
        fill.addColorStop(.55, '#0b090bb8');
        fill.addColorStop(1, '#0b090b00');
        c.fillStyle = fill;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      for (const path of cracks) for (const [color, width] of [['#050406', 5], ['#b3360d', 2.4], ['#ffb053', 1.1]]) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        for (let i = 0; i < path.length; i += 2) c.lineTo(path[i] * W, path[i + 1] * H);
        c.stroke();
      }
    }
    worn.set(key, tile);
    return tile;
  }
  function soldier() {
    if (crew) return crew;
    crew = document.createElement('canvas');
    crew.width = 72;
    crew.height = 104;
    const c = crew.getContext('2d');
    c.translate(36, 102);
    fighter(c, 4, 98);
    // They stand on dark steel, so the light of the deck falls on them.
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#ffc9a04d';
    c.fillRect(0, 0, 72, 104);
    return crew;
  }
  function shade() {
    if (soft) return soft;
    soft = document.createElement('canvas');
    soft.width = soft.height = 64;
    const c = soft.getContext('2d'), fill = c.createRadialGradient(32, 32, 16, 32, 32, 32);
    fill.addColorStop(0, '#02121ea6');
    fill.addColorStop(1, '#02121e00');
    c.fillStyle = fill;
    c.fillRect(0, 0, 64, 64);
    return soft;
  }
  const speed = f => f.phase === 'approach' ? Math.min(1, Math.max(.25, (f.goal - f.bow) / 80)) : f.phase === 'retreat' ? .5 : f.phase === 'guard' ? .22 : 0;

  // Foam trails off behind the stern and is thrown up at the bow. Follows the
  // time of the round, so a pause stops it.
  function wake(s, f, w, h) {
    const v = speed(f), back = f.phase === 'retreat';
    if (!v) return;
    g.fillStyle = FOAM;
    for (let i = 0; i < 18; i++) {
      const u = (s.t * (.9 + i % 4 * .1) + i * .618) % 1, side = i % 2 ? 1 : -1;
      const x = side * w * (.16 + .5 * u + i % 3 * .05), y = (back ? h * .4 : -h * .42) + (back ? 1 : -1) * u * h * .62;
      g.globalAlpha = .42 * v * (1 - u) * Math.min(1, u * 6);
      g.beginPath();
      g.ellipse(x, y, w * (.07 + .13 * u), w * (.035 + .05 * u), side * .5, 0, 7);
      g.fill();
    }
    if (back) return;
    // Two curls that run from the bow along the sides.
    g.strokeStyle = FOAM;
    g.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const u = (s.t * 1.5 + i / 3) % 1;
      g.globalAlpha = .6 * v * (1 - u);
      g.lineWidth = 2.4 * (1 - u) + .8;
      g.beginPath();
      g.moveTo(side * w * .06, h * (.5 - .02 * u));
      g.quadraticCurveTo(side * w * (.34 + .12 * u), h * (.42 - .1 * u), side * w * (.5 + .22 * u), h * (.2 - .3 * u));
      g.stroke();
    }
  }
  // The ramp slides out over the edge of the quay. An escort has none.
  const opened = (s, f) => boats[f.boat].line ? 0 : f.phase === 'dock' ? Math.min(1, Math.max(0, (s.t - f.since - boats[f.boat].dock * .45) / (boats[f.boat].dock * .55))) : f.phase === 'unload' ? 1 : f.phase === 'retreat' ? Math.max(0, 1 - (s.t - f.since) / .8) : 0;

  function afloatOne(s, f, image) {
    const { ramp, seats, lamps, turret, tall: figure } = looks[f.boat];
    const w = f.wide * f.scale, h = f.long * f.scale, share = f.hp / f.full, damage = share < .25 ? 2 : share < .55 ? 1 : 0;
    const roll = Math.sin(s.t * 1.6 + f.sway), out = opened(s, f);
    g.save();
    g.translate(f.x + .7 * roll, f.y + .5 * Math.sin(s.t * 2.1 + f.sway));
    g.rotate(f.turn + .012 * roll);
    g.drawImage(shade(), -w * .62, -h * .55, w * 1.42, h * 1.1);
    wake(s, f, w, h);
    g.globalAlpha = 1;
    const tile = hull(f.boat, image, damage), W = tile.naturalWidth || tile.width, H = tile.naturalHeight || tile.height;
    g.drawImage(tile, -w / 2, -h / 2, w, h);
    for (let i = f.cargo.length - 1; i >= 0; i--) {
      const [x, y] = seats[i], tall = figure * f.scale;
      g.drawImage(soldier(), (x - .5) * w - tall * .346, (y - .5) * h - tall, tall * .692, tall);
    }
    if (out) {
      const [x, y, u, v] = ramp;
      g.drawImage(image, x * W, y * H, u * W, v * H, (x - .5) * w, (y - .5) * h + out * h * .19, u * w, v * h);
    }
    // The gun glows until the shot and jumps back with it.
    if (turret) {
      const mark = s.strikes.list.find(z => z.source === f), x = (turret[0] - .5) * w, y = (turret[1] - .5) * h;
      if (mark) light(g, x, y, (2 + 5 * (1 - Math.max(0, mark.at - s.t) / mark.wait)) * f.scale, '#ff8a3a');
      const kick = recoil(s.t, f.shotAt);
      if (kick > .4) light(g, x, y + 16 * f.scale, 11 * kick * f.scale, '#fff0c4');
    }
    for (const [x, y] of lamps) light(g, (x - .5) * w, (y - .5) * h, (1 + .5 * Math.sin(s.t * 6 + f.sway)) * f.scale, HOT);
    if (s.t - (f.hit ?? -9) < .07) {
      g.globalAlpha = .35;
      g.globalCompositeOperation = 'lighter';
      g.drawImage(tile, -w / 2, -h / 2, w, h);
    }
    g.restore();
    if (damage && s.t >= (smokeAt.get(f) ?? 0)) {
      smokeAt.set(f, s.t + (damage === 2 ? .22 : .5));
      emit(f.x - w * .2, f.y - h * .1, s.t, .8 * f.scale, 0);
    }
  }
  // Stern first: the water closes over the hull from behind.
  function sinking(s, f, image) {
    const age = s.t - f.since, u = Math.min(1, age / 2.8), w = f.wide * f.scale, h = f.long * f.scale;
    const tile = hull(f.boat, image, 2), cut = u * u * (3 - 2 * u), side = f.sway % 3 < 1.5 ? -1 : 1;
    g.save();
    g.translate(f.x, f.y);
    g.rotate(f.turn + side * .22 * cut);
    g.globalAlpha = 1 - .55 * cut;
    g.drawImage(tile, 0, tile.height * cut, tile.width, tile.height * (1 - cut), -w / 2, -h / 2 + h * cut, w, h * (1 - cut) * .97);
    g.fillStyle = FOAM;
    for (let i = 0; i < 12; i++) {
      const v = (s.t * 1.3 + i * .618) % 1, a = i * 2.4;
      g.globalAlpha = .6 * (1 - v) * Math.min(1, 1.4 - u);
      g.beginPath();
      g.ellipse(Math.cos(a) * w * (.12 + .36 * v), -h / 2 + h * cut + Math.sin(a) * 6, 2 + 5 * v, 1.2 + 2.2 * v, 0, 0, 7);
      g.fill();
    }
    g.restore();
    g.strokeStyle = FOAM;
    for (const delay of [0, .5, 1]) if (age > delay && age < delay + 1.6) {
      const v = (age - delay) / 1.6;
      g.globalAlpha = .5 * (1 - v);
      g.lineWidth = 2.5 * (1 - v) + .5;
      g.beginPath();
      g.ellipse(f.x, f.y + h * .1, w * (.4 + v), h * (.2 + .3 * v), 0, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
    if (age < 1.3 && s.t >= (smokeAt.get(f) ?? 0)) {
      smokeAt.set(f, s.t + .2);
      emit(f.x + 12 * Math.sin(age * 17), f.y + 14 * Math.cos(age * 11), s.t, 1.2 * f.scale, 0);
    }
  }
  // Where a boat is about to lay on. Fills up until the ramp is down.
  function landing(s, f) {
    if (f.phase === 'guard' || boats[f.boat].line) return;
    const y = f.shore + 12, left = f.phase === 'dock' ? boats[f.boat].dock - (s.t - f.since) : 0;
    if (f.phase === 'approach' && f.bow < f.goal - 190) return;
    const hot = f.phase !== 'approach', color = hot ? HOT : WARN, share = hot ? 1 - Math.max(0, left) / boats[f.boat].dock : 0;
    g.globalAlpha = hot ? .85 : .5 + .25 * Math.sin(s.t * 6);
    rect(f.berth - 27, y, 54, 4, '#081321c0');
    rect(f.berth - 27, y, 54 * share, 4, color);
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 2; i++) {
      const at = y + 11 + i * 7 + (s.t * 9) % 7;
      g.moveTo(f.berth - 9, at); g.lineTo(f.berth, at + 5); g.lineTo(f.berth + 9, at);
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  function above(s) {
    for (const f of s.fleet.list) if (afloat(f) && f.bow > 78 && f.bow > f.far + 40) {
      const w = f.wide * f.scale, h = f.long * f.scale, chosen = s.focus === f, wide = 54, top = f.y - h / 2 - 17, y = top < 92 ? f.bow + 8 : top, color = chosen ? OWN : f.phase === 'approach' ? '#ffb27a' : HOT, crowded = f.cargo.length > 7 ? 5.8 : 7;
      // Without soldiers there is only the health to show.
      const rows = f.cargo.length || !boats[f.boat].line ? 0 : 6;
      plate(g, f.x - wide / 2, y + rows, wide, 15 - rows, 3);
      g.fillStyle = '#081321e6';
      g.fill();
      // One point for everyone who is still aboard.
      f.cargo.forEach((kind, i) => rect(f.x - (f.cargo.length * crowded - crowded + 4) / 2 + i * crowded, y + 3.5, kind === 'heavy' ? 5 : 4, kind === 'captain' ? 5 : 4, kind === 'captain' ? '#ffd68a' : '#ffe6d6'));
      rect(f.x - wide / 2 + 4, y + 10.5, wide - 8, 2.4, '#3a3036');
      rect(f.x - wide / 2 + 4, y + 10.5, (wide - 8) * Math.max(0, f.hp) / f.full, 2.4, color);
      if (f.phase === 'dock' || f.phase === 'unload') {
        const words = f.phase === 'dock' ? 'LEGT AN' : 'LANDET', long = words.length * 7.4 + 10;
        plate(g, f.x - long / 2, y - 18, long, 16, 4);
        g.fillStyle = '#081321e6';
        g.fill();
        label(f.x, y - 6, words, color, 11);
      }
      if (!chosen) continue;
      const a = w / 2 + 7 + Math.sin(s.t * 8), b = h / 2 + 5 + Math.sin(s.t * 8);
      g.strokeStyle = OWN;
      g.lineWidth = 2.4;
      g.beginPath();
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.moveTo(f.x + i * a, f.y + j * (b - 12));
        g.lineTo(f.x + i * a, f.y + j * b);
        g.lineTo(f.x + i * (a - 12), f.y + j * b);
      }
      g.stroke();
    }
  }
  return {
    above,
    draw(s) {
      const list = [...s.fleet.list].sort((a, b) => a.y - b.y);
      for (const f of list) if (afloat(f)) landing(s, f);
      for (const f of list) {
        const image = sheets[looks[f.boat].sheet];
        if (f.hatch && image) {
          // It slides out of the door of the ship, what is still inside stays hidden.
          g.save();
          g.beginPath();
          g.rect(0, doorOf(s.boss), 450, 800);
          g.clip();
        }
        if (image) (f.phase === 'sunk' ? sinking : afloatOne)(s, f, image);
        // Until the picture has arrived.
        else if (f.phase !== 'sunk') rect(f.x - f.wide * f.scale / 2, f.y - f.long * f.scale / 2, f.wide * f.scale, f.long * f.scale, '#3a4450');
        if (f.hatch && image) g.restore();
      }
    }
  };
}
