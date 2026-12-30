import { RAMP, rampBlocked } from '../sim/objectives.js';
import { sheets } from './art.js';
import { plate } from './paint.js';
import { light } from './vehicles.js';

// Things on the quay that must be kept, see sim/assets.js: two generators, a
// signal station, the ferry and the towers of the harbour, which are part of the map. Pictures with their width on the field and the
// places that glow, as shares of the picture.
const looks = {
  pump: { sheet: 'pump', width: 62, foot: 6, lamps: [[.5, .54, 7]], shade: [38, 10] },
  beacon: { sheet: 'beacon', width: 64, foot: 6, lamps: [[.5, .2, 10], [.5, .017, 2.4]], shade: [36, 9] },
  ferry: { sheet: 'ferry', width: 104 },
  tower: { high: -122 }
};
const GOOD = '#6ff2df', FAIR = '#ffbe5a', BAD = '#ff6a4a';
// Middle of a tower in the map, its attackers stand beside it.
const towerAt = a => a.x < 225 ? 28 : 422;
const tone = share => share > .6 ? GOOD : share > .3 ? FAIR : BAD;

export function createAssets(g, { rect, label }, emit) {
  const smokeAt = new WeakMap(), dark = new Map();
  let round = null, left = 0, run = 0, last = 0;
  const sized = (look, image) => look.width * image.naturalHeight / image.naturalWidth;
  function smoke(s, a, x, y, size) {
    const share = a.hp / a.full;
    if (share > .5 || s.t < (smokeAt.get(a) ?? 0)) return;
    smokeAt.set(a, s.t + (a.hp > 0 ? .3 + share : .45));
    emit(x + 9 * Math.sin(s.t * 13), y, s.t, size, 0);
  }
  function burnt(name, image) {
    if (dark.has(name)) return dark.get(name);
    const tile = document.createElement('canvas');
    tile.width = image.naturalWidth;
    tile.height = image.naturalHeight;
    const c = tile.getContext('2d');
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#0a0b10a8';
    c.fillRect(0, 0, tile.width, tile.height);
    dark.set(name, tile);
    return tile;
  }
  // Stands among the soldiers, so whoever is closer covers it.
  function draw(s, a) {
    const look = looks[a.kind], image = sheets[look.sheet], share = a.hp / a.full, foot = a.y + look.foot;
    g.fillStyle = '#05091488';
    g.beginPath();
    g.ellipse(a.x + 5, foot - 3, ...look.shade, 0, 0, 7);
    g.fill();
    if (!image) return rect(a.x - 24, foot - 50, 48, 50, '#3a4658');
    const h = sized(look, image), top = foot - h, struck = s.t - a.hit < .1;
    g.save();
    if (struck) g.translate(Math.sin(s.t * 90) * 1.2, 0);
    // Out of order: dark and a little sunk.
    g.drawImage(a.hp ? image : burnt(look.sheet, image), a.x - look.width / 2, top + (a.hp ? 0 : 3), look.width, h);
    if (struck) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .4;
      g.drawImage(image, a.x - look.width / 2, top, look.width, h);
    }
    g.restore();
    const weak = share < .35 && Math.sin(s.t * 21 + a.x) > .1;
    if (a.hp && !weak) for (const [x, y, r] of look.lamps) light(g, a.x + (x - .5) * look.width, top + y * h, r * (a.kind === 'beacon' ? .62 + .38 * Math.sin(s.t * 3.4) : .86 + .14 * Math.sin(s.t * 5)), r < 4 ? BAD : tone(share));
    if (a.kind === 'beacon' && a.hp && !weak) beam(s, a.x, top + .2 * h);
    smoke(s, a, a.x, top + h * .3, .8);
  }
  // The light turns and sweeps over the water.
  function beam(s, x, y) {
    const angle = -Math.PI / 2 + .9 * Math.sin(s.t * .8);
    const fill = g.createRadialGradient(x, y, 4, x, y, 250);
    fill.addColorStop(0, '#fff2c85c');
    fill.addColorStop(1, '#fff2c800');
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, 250, angle - .1, angle + .1);
    g.fill();
  }
  // The map shows the tower, here is only what happens to it: fire and darkness.
  function tower(s, a) {
    const side = a.x < 225 ? -1 : 1, x = towerAt(a), y = a.y - 62, share = a.hp / a.full, struck = s.t - a.hit < .12;
    for (const [dx, dy, r, from] of [[4, 34, 30, .66], [-6, -8, 26, .4], [2, 12, 58, .02]]) if (share < from) {
      const fill = g.createRadialGradient(x + side * dx, y + dy, 2, x + side * dx, y + dy, r);
      fill.addColorStop(0, '#05060ae8');
      fill.addColorStop(.6, '#070910a8');
      fill.addColorStop(1, '#07091000');
      g.fillStyle = fill;
      g.fillRect(x + side * dx - r, y + dy - r, 2 * r, 2 * r);
      light(g, x + side * dx, y + dy + 4, (2.4 + 1.4 * Math.sin(s.t * 11 + dy)) * (a.hp ? 1 : .8), '#ff7a2a');
    }
    if (a.hp && Math.sin(s.t * (share < .4 ? 17 : 3)) > -.3) light(g, x - side * 1, y - 14, 5, tone(share));
    if (struck) for (let i = 0; i < 4; i++) light(g, x + 15 * Math.sin(s.t * 61 + i * 2.4), y + 14 + 24 * Math.sin(s.t * 47 + i * 4), 2.6, '#ffe6b8');
    smoke(s, a, x, y - 10, 1);
  }
  // The ferry lies at the quay with its ramp down. After the last one is aboard
  // it casts off.
  function ferry(s, a) {
    if (round !== s) [round, left, run, last] = [s, 0, 0, 0];
    const look = looks.ferry, image = sheets.ferry, { edge } = s.mission.boats, away = s.result === 'win';
    if (away && !left) left = s.t;
    const u = away ? Math.max(0, s.t - left - .35) : 0, sail = 26 * u * u, y = edge + 13 - sail, sway = Math.sin(s.t * 1.1);
    const h = image ? sized(look, image) : 240;
    g.save();
    g.translate(a.x + .6 * sway, y);
    g.rotate(.004 * sway);
    g.fillStyle = '#02121e70';
    g.beginPath();
    g.ellipse(7, -h * .48, look.width * .53, h * .5, 0, 0, 7);
    g.fill();
    if (u) {
      g.fillStyle = '#e9fbff';
      for (let i = 0; i < 26; i++) {
        const v = (s.t * 1.2 + i * .618) % 1, side = i % 2 ? 1 : -1;
        g.globalAlpha = .55 * (1 - v) * Math.min(1, u);
        g.beginPath();
        g.ellipse(side * (6 + 40 * v) + i % 5 * 3, -6 + 34 * v, 4 + 8 * v, 2 + 4 * v, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (image) g.drawImage(image, -look.width / 2, -h, look.width, h);
    else rect(-look.width / 2, -h, look.width, h, '#8d95a0');
    if (s.t - a.hit < .1 && image) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .35;
      g.drawImage(image, -look.width / 2, -h, look.width, h);
    }
    g.restore();
    smoke(s, a, a.x, y - h * .3, 1.1);
    if (!away) ramp(s, a);
  }
  // Where nobody of the enemy may stand. The arrows run aboard while it is free.
  function ramp(s, a) {
    const shut = rampBlocked(s), color = shut ? BAD : s.finale.halted ? FAIR : GOOD, top = s.mission.boats.edge + 14, bottom = RAMP.bottom - 4, w = RAMP.half;
    const step = Math.max(0, Math.min(.1, s.t - last));
    last = s.t;
    if (!shut) run += step * 40;
    g.save();
    g.beginPath();
    g.moveTo(a.x - w * .82, top); g.lineTo(a.x + w * .82, top); g.lineTo(a.x + w, bottom); g.lineTo(a.x - w, bottom);
    g.closePath();
    g.fillStyle = color + (shut ? '34' : '1c');
    g.fill();
    g.strokeStyle = color + 'b0';
    g.lineWidth = 2;
    g.stroke();
    g.clip();
    g.strokeStyle = color + '70';
    g.lineWidth = 5;
    g.beginPath();
    for (let y = bottom + 30 - run % 32; y > top - 20; y -= 32) {
      g.moveTo(a.x - 20, y); g.lineTo(a.x, y - 13); g.lineTo(a.x + 20, y);
    }
    g.stroke();
    g.restore();
  }
  // Name and health, readable above everything on the quay.
  function above(s) {
    for (const a of s.assets) {
      const look = looks[a.kind], image = sheets[look.sheet], ship = a.kind === 'ferry', words = a.name.toUpperCase(), w = words.length * 7 + 14;
      if (ship && s.result === 'win') continue;
      const middle = look.high ? Math.max(w / 2 + 3, Math.min(447 - w / 2, towerAt(a))) : a.x;
      const y = ship ? s.mission.boats.edge - 118 : look.high ? a.y + look.high : a.y + look.foot - (image ? sized(look, image) : 50) - 20, share = a.hp / a.full, color = tone(share);
      plate(g, middle - w / 2, y, w, 19, 4);
      g.fillStyle = s.t - a.hit < .12 ? '#4a1712f2' : '#081321e6';
      g.fill();
      label(middle, y + 12, a.hp ? words : 'AUSGEFALLEN', a.hp ? '#dbe9f2' : BAD, a.hp ? 11 : 9.5);
      rect(middle - w / 2 + 4, y + 14.5, w - 8, 2.6, '#3a3036');
      rect(middle - w / 2 + 4, y + 14.5, (w - 8) * share, 2.6, color);
    }
  }
  return { draw, ferry, tower, above };
}
