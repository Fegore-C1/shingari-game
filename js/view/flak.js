import { sized } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { base, enemies, sky, weapons } from '../data/flak.js';
import { rush } from '../data/quick.js';
import { alive, scaleAt } from '../sim/flak.js';

// The air defence as the gunner sees it. "Sky" is the window: painted base, enemies,
// shots, sight. "Panel" are the three screens of the cabin. The cabin itself is a
// picture of its own above the sky and never moves with the view. Reads the round,
// never changes it.
const files = { sky: 'art/flak/sky.webp', scout: 'art/flak/scout.webp', striker: 'art/flak/striker.webp', jet: 'art/flak/jet.webp', boss: 'art/flak/boss.webp', cabin: 'art/flak/cabin.webp' };
const CYAN = '#79eef2', AMBER = '#ffb35c', RED = '#ff5d4a', TAU = 2 * Math.PI;
// The painting is 180 degrees wide and 60 high, its horizon lies at 68 %.
const WIDE = 180, TALL = 60, HORIZON = .68 * TALL;
// Ends of the two barrels in the picture of the cabin, as shares of it.
const BARRELS = [[.407, .43], [.589, .433]];
export const pictures = {};
let loading = null;
export function loadFlak() {
  return loading ??= Promise.all(Object.entries(files).map(async ([key, file]) => {
    const image = new Image();
    image.src = file;
    await image.decode();
    pictures[key] = image;
  })).then(shade, error => { loading = null; throw error; });
}
// Far away everything takes on the colour of the clouds: three depths of each enemy.
const depths = {};
function shade() {
  for (const kind of Object.keys(enemies)) depths[kind] = [0, .34, .66].map(haze => {
    const image = pictures[kind], c = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight }), g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(38,54,76,${haze})`;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  });
}

// Soft round lights and clouds are painted once for each colour and then only placed.
// Dozens of fresh gradients in every picture would warm up a phone for nothing.
const soft = {};
function puff(colour) {
  if (soft[colour]) return soft[colour];
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d'), light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, share] of [[0, 1], [.35, .4], [1, 0]]) light.addColorStop(at, `rgba(${colour},${share})`);
  g.fillStyle = light;
  g.fillRect(0, 0, 64, 64);
  return soft[colour] = c;
}

export function createFlakView(canvas, panel) {
  const g = canvas.getContext('2d'), p = panel.getContext('2d');
  // One degree in points, the size of the window and where the barrels end in it.
  let w = 0, h = 0, unit = 7, dots = 1, tips = [], frame = null, cx = 0, cy = 14;

  // cabin: place of the picture on the page, view: the part of the page the sky covers.
  function measure(cabin, view, ratio) {
    dots = Math.min(ratio, 2.5);
    [w, h] = [view.width, view.height];
    sized(canvas, Math.round(w * dots), Math.round(h * dots));
    unit = Math.max(h / 41, w / 120);
    tips = BARRELS.map(([x, y]) => [cabin.left + x * cabin.width - view.left, cabin.top + y * cabin.height - view.top]);
    frame = cabin;
    sized(panel, Math.round(cabin.width * dots * .84), Math.round(cabin.width * dots * .84 * panel.clientHeight / panel.clientWidth));
    shown = -1;
  }
  const at = (x, y) => [w / 2 + (x - cx) * unit, h * .47 - (y - cy) * unit];

  function look(s, still) {
    const half = w / 2 / unit, up = h * .47 / unit, want = [clamp(s.x, half - 90, 90 - half), clamp(s.y + 2, h * .53 / unit - (TALL - HORIZON), HORIZON - up)];
    const soft = still ? 1 : .35;
    cx += (want[0] - cx) * soft;
    cy += (want[1] - cy) * soft;
    if (w / unit >= WIDE) cx = 0;
  }
  function backdrop() {
    const [x, y] = at(-90, HORIZON);
    g.fillStyle = '#0b1420';
    g.fillRect(0, 0, w, h);
    g.drawImage(pictures.sky, x, y, WIDE * unit, TALL * unit);
  }
  // Smoke over the base grows with its damage and stays.
  function smoke(s) {
    const lost = 1 - s.base.hp / base, places = [[-52, 0], [46, 1], [-28, 1], [66, -1]];
    places.forEach(([x, y], i) => {
      const dense = clamp(lost * 5 - i, 0, 1);
      if (!dense) return;
      for (let k = 0; k < 6; k++) {
        const age = (s.t * .12 + k / 6 + i * .3) % 1, [px, py] = at(x + 4 * age, y + 13 * age), r = (1.2 + 4 * age) * unit;
        g.globalAlpha = .75 * dense * (1 - age);
        g.drawImage(puff('22,24,30'), px - r, py - r, 2 * r, 2 * r);
        g.globalAlpha = 1;
      }
      glow(...at(x, y - .5), 3 * unit, '255,140,60', .35 * dense * (.8 + .2 * Math.sin(s.t * 9 + i)));
    });
  }
  function glow(x, y, r, colour, strength) {
    if (strength <= 0) return;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, strength);
    g.drawImage(puff(colour), x - r, y - r, 2 * r, 2 * r);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  function craft(s, f) {
    const { size, tall } = enemies[f.kind], wide = size * scaleAt(f.far) * unit, high = wide * tall, [x, y] = at(f.x, f.y);
    if (x < -wide || x > w + wide) return;
    const image = depths[f.kind][f.far > .8 ? 2 : f.far > .56 ? 1 : 0], hurt = 1 - f.hp / f.full;
    g.save();
    g.translate(x, y);
    // The nose of the paintings points to the right.
    g.scale(f.kind === 'jet' ? -f.side : f.kind === 'boss' ? 1 : f.side < 0 ? -1 : 1, 1);
    g.rotate((f.kind === 'jet' ? .1 : f.kind === 'boss' ? .4 * f.bank : f.bank * (f.side < 0 ? -1 : 1)) + (f.kind === 'boss' && f.phase === 2 ? .05 * Math.sin(s.t * 3.1) : 0));
    g.drawImage(image, -wide / 2, -high / 2, wide, high);
    if (f.flash > 0) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(.6, 5 * f.flash);
      g.drawImage(image, -wide / 2, -high / 2, wide, high);
    }
    g.restore();
    if (f.kind === 'boss') {
      // Engines glow, one after the other fails.
      for (const [i, dx] of [-.42, -.24, .24, .42].entries()) {
        const dead = f.phase > i % 3 && i !== 2;
        if (dead) plume(s, x + dx * wide, y + high * .1, wide * .1, i);
        else glow(x + dx * wide, y + high * .12, wide * .1, '255,120,60', .28 + .08 * Math.sin(s.t * 11 + i * 2));
      }
    } else if (hurt > .45) plume(s, x, y, wide * .13, f.id);
    if (f.aim) warning(s, f, x, y, wide, high);
    if (!f.tame && f.kind !== 'boss' && hurt > 0 || f.tame && hurt > 0) bar(x, y - high * .72 - 6, Math.max(26, wide * .5), 1 - hurt);
  }
  function plume(s, x, y, r, n) {
    for (let k = 0; k < 4; k++) {
      const age = (s.t * .9 + k / 4 + n * .17) % 1, size = r * (.6 + 1.6 * age);
      g.fillStyle = `rgba(30,32,38,${.42 * (1 - age)})`;
      g.beginPath();
      g.arc(x + r * .5 * Math.sin(k * 2 + n), y - 2.6 * r * age, size, 0, TAU);
      g.fill();
    }
    glow(x, y, r * 1.5, '255,130,50', .5 + .2 * Math.sin(s.t * 14 + n));
  }
  function bar(x, y, wide, share) {
    g.fillStyle = '#071219b0';
    g.fillRect(x - wide / 2 - 1, y - 1, wide + 2, 5);
    g.fillStyle = share > .4 ? AMBER : RED;
    g.fillRect(x - wide / 2, y, wide * share, 3);
  }
  // Four corners close around an enemy that is about to attack.
  function warning(s, f, x, y, wide, high) {
    const near = f.aim, a = Math.max(16, wide * .5) * (1.5 - .45 * near), b = Math.max(12, high * .62) * (1.6 - .5 * near), l = 9 + 3 * near;
    g.strokeStyle = near > .6 ? RED : AMBER;
    g.lineWidth = 2;
    g.globalAlpha = near > .6 ? .75 + .25 * Math.sin(s.t * 18) : .9;
    g.beginPath();
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.moveTo(x + i * a, y + j * (b - l));
      g.lineTo(x + i * a, y + j * b);
      g.lineTo(x + i * (a - l), y + j * b);
    }
    g.stroke();
    g.globalAlpha = 1;
    // What is left until it fires, as a line below it.
    g.fillStyle = near > .6 ? RED : AMBER;
    g.fillRect(x - a, y + b + 5, 2 * a * (1 - near), 2.5);
    if (near > .72) glow(x, y + high * .15, wide * .3, '255,110,60', (near - .72) * 2.6);
  }

  function effects(s) {
    for (const e of s.fx) {
      const age = 1 - e.life / e.full, size = scaleAt(e.far), [x, y] = at(e.x, e.y);
      if (e.type === 'tracer') {
        const [bx, by] = tips[e.barrel], from = .15 + .5 * age;
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = `rgba(255,205,130,${.9 * (1 - age)})`;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(bx + (x - bx) * from, by + (y - by) * from);
        g.lineTo(bx + (x - bx) * Math.min(1, from + .4), by + (y - by) * Math.min(1, from + .4));
        g.stroke();
        g.globalCompositeOperation = 'source-over';
        glow(bx, by, 15, '255,190,110', .8 * (1 - age));
      } else if (e.type === 'spark') glow(x, y, (.6 + 1.2 * age) * unit * (1 + size), '255,214,150', .95 * (1 - age));
      else if (e.type === 'burst') ring(x, y, (1.5 + 7 * age) * unit, 1 - age);
      else if (e.type === 'blast') blast(e, x, y, age, size);
      else if (e.type === 'impact') glow(x, y, 16 * unit * (.5 + age), '255,150,80', .55 * (1 - age));
    }
  }
  // What the last hit brought, rising from where it was. Only the quick game counts.
  const RISE = .9;
  function reward({ points, x, y, at: from }, t) {
    const age = (t - from) / RISE;
    if (age > 1) return;
    const [px, py] = at(x, y);
    g.font = '700 ' + (points > 300 ? 21 : 17) + 'px system-ui,sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 4;
    g.strokeStyle = `rgba(6,14,20,${.8 * (1 - age)})`;
    g.fillStyle = `rgba(255,214,140,${Math.min(1, 2 - 2 * age)})`;
    g.strokeText('+' + points, px, py - 16 - 30 * age);
    g.fillText('+' + points, px, py - 16 - 30 * age);
  }
  function ring(x, y, r, left) {
    glow(x, y, r * 1.1, '255,190,120', .75 * left);
    g.strokeStyle = `rgba(255,222,176,${.7 * left})`;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
  }
  function blast(e, x, y, age, size) {
    const wide = enemies[e.kind].size * size * unit;
    glow(x, y, wide * (.6 + .7 * age), '255,170,90', 1 - age);
    for (let i = 0; i < 9; i++) {
      const way = i * 2.4 + e.x, far = wide * (.15 + .75 * age) * (.5 + (i % 4) / 4), px = x + Math.cos(way) * far, py = y + Math.sin(way) * far * .7 + wide * .5 * age * age;
      g.fillStyle = i % 3 ? `rgba(34,36,42,${.6 * (1 - age)})` : `rgba(255,176,96,${1 - age})`;
      g.beginPath();
      g.arc(px, py, i % 3 ? wide * (.07 + .12 * age) : wide * .025 + 1, 0, TAU);
      g.fill();
    }
  }
  // The heavy machine loses height behind the hills after its last hit.
  function fall(s) {
    const { x, y, far, at: from } = s.fall, dt = s.t - from;
    if (dt > 3) return;
    const { size, tall } = enemies.boss, wide = size * scaleAt(far + dt * .1) * unit, [px, py] = at(x + 5 * dt, y - 2.6 * dt * dt);
    if (y - 2.6 * dt * dt > -1) {
      g.save();
      g.translate(px, py);
      g.rotate(.16 * dt);
      g.drawImage(depths.boss[1], -wide / 2, -wide * tall / 2, wide, wide * tall);
      g.restore();
      for (let i = 0; i < 4; i++) plume(s, px + (i - 1.5) * wide * .22, py, wide * .08, i);
    } else glow(...at(x + 5 * dt, 0), 14 * unit, '255,150,80', clamp(.9 - (dt - 2) * .9, 0, .9));
  }
  function shots(s) {
    for (const m of s.shots) {
      const share = m.age / weapons[m.kind].flight, [tx, ty] = at(m.x, m.y), side = m.kind === 'rocket' ? .5 : .52, bx = w * side, by = h + 12;
      const place = k => { const e = k * k * (2 - k) * .5 + k * .5; return [bx + (tx - bx) * e, by + (ty - by) * e - Math.sin(Math.PI * k) * (m.foe ? 26 : 8)]; };
      for (let i = 8; i > 0; i--) {
        const k = Math.max(0, share - i * .035), [x, y] = place(k);
        g.fillStyle = `rgba(205,214,222,${.3 * (1 - i / 9)})`;
        g.beginPath();
        g.arc(x, y, (4.5 + i * .7) * (1.2 - k), 0, TAU);
        g.fill();
      }
      const [x, y] = place(share);
      glow(x, y, 16 * (1.3 - share), '255,196,120', 1);
    }
  }

  // The sight, a mark for the target of the guided rockets and the way to enemies
  // outside the window.
  function sight(s, held) {
    const [x, y] = at(s.x, s.y), r = Math.max(24, 3.4 * unit), hot = s.resting > 0;
    const cross = new Path2D();
    cross.arc(x, y, r, 0, TAU);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cross.moveTo(x + i * r * .55, y + j * r * .55); cross.lineTo(x + i * r * 1.3, y + j * r * 1.3); }
    cross.moveTo(x + 2, y);
    cross.arc(x, y, 1.6, 0, TAU);
    // A wide faint line below the fine one is the glow of the glass.
    for (const [line, colour] of [[5, hot ? '#ff9a4030' : '#4fe3ea30'], [1.6, hot ? AMBER : CYAN]]) {
      g.lineWidth = line;
      g.strokeStyle = colour;
      g.stroke(cross);
    }
    // Heat closes around the sight, so the eyes can stay on the target.
    if (s.heat > .02) {
      g.strokeStyle = s.heat > .75 || hot ? RED : AMBER;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.heat));
      g.stroke();
    }
    if (s.lock && alive(s.lock) && s.ammo.guided) {
      const [lx, ly] = at(s.lock.x, s.lock.y), size = clamp(enemies[s.lock.kind].size * scaleAt(s.lock.far) * unit * .3, 13, 44) + 9 * (1 - held);
      g.strokeStyle = held < 1 ? '#79eef2a0' : CYAN;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(lx, ly - size); g.lineTo(lx + size, ly); g.lineTo(lx, ly + size); g.lineTo(lx - size, ly); g.closePath();
      g.stroke();
    }
    if (s.edge) {
      g.fillStyle = '#79eef240';
      g.fillRect(s.edge > 0 ? w - 5 : 0, h * .2, 5, h * .5);
    }
  }
  function outside(s) {
    for (const f of s.foes) if (alive(f) && !(f.kind === 'jet' && f.state === 'wait')) {
      const [x, y] = at(f.x, f.y), side = x < 14 ? -1 : x > w - 14 ? 1 : 0;
      if (!side) continue;
      const py = clamp(y, h * .16, h * .62), px = side < 0 ? 17 : w - 17, hot = f.aim > 0;
      g.fillStyle = hot ? (Math.sin(s.t * 16) > -.3 ? RED : '#ff5d4a70') : AMBER;
      g.beginPath();
      g.moveTo(px + side * 9, py); g.lineTo(px - side * 5, py - 9); g.lineTo(px - side * 5, py + 9);
      g.fill();
    }
  }
  function compass(s) {
    const y = h * .115, half = w * .31;
    g.strokeStyle = '#79eef2a0';
    g.fillStyle = '#b9f4f6';
    g.lineWidth = 1.2;
    g.font = '600 10px system-ui,sans-serif';
    g.textAlign = 'center';
    g.beginPath();
    g.moveTo(w / 2 - half, y);
    g.lineTo(w / 2 + half, y);
    for (const degree of [-90, -45, 0, 45, 90]) {
      const x = w / 2 + degree / 90 * half;
      g.moveTo(x, y - 4);
      g.lineTo(x, y + 4);
    }
    g.stroke();
    for (const f of s.foes) if (alive(f) && Math.abs(f.x) <= 90) {
      g.fillStyle = f.aim ? RED : AMBER;
      g.fillRect(w / 2 + f.x / 90 * half - 1.5, y - 3, 3, 6);
    }
    const x = w / 2 + s.x / 90 * half;
    g.fillStyle = CYAN;
    g.beginPath();
    g.moveTo(x, y + 5); g.lineTo(x - 4.5, y + 12); g.lineTo(x + 4.5, y + 12);
    g.fill();
  }

  // Left radar, middle the target, right what is still to come. As in the painting
  // the outer screens are turned a little.
  let shown = -1;
  const words = (line, x, y, size = 9, colour = '#b9f4f6', align = 'left') => { p.font = `600 ${size}px system-ui,sans-serif`; p.fillStyle = colour; p.textAlign = align; p.fillText(line, x, y); };
  function screens(s, held, force) {
    if (!force && s.t - shown < 1 / 14 && s.t >= shown) return;
    shown = s.t;
    const W = panel.width / .84, x0 = .08 * W, y0 = .575 * W * 4 / 3, corner = ([x, y]) => [x * W - x0, y * W * 4 / 3 - y0];
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.clearRect(0, 0, panel.width, panel.height);
    const screen = (corners, draw) => {
      const [a, b, , d] = corners.map(corner);
      p.save();
      p.beginPath();
      corners.map(corner).forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y));
      p.closePath();
      p.clip();
      p.setTransform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (d[0] - a[0]) / 70, (d[1] - a[1]) / 70, a[0], a[1]);
      p.fillStyle = '#06222a';
      p.fillRect(-9, 0, 120, 70);
      p.strokeStyle = '#79eef226';
      p.lineWidth = .6;
      p.beginPath();
      for (let i = 10; i < 100; i += 15) { p.moveTo(i, 0); p.lineTo(i, 70); }
      for (let i = 10; i < 70; i += 15) { p.moveTo(-9, i); p.lineTo(110, i); }
      p.stroke();
      draw();
      p.restore();
    };
    screen([[.102, .588], [.296, .584], [.284, .683], [.079, .695]], () => {
      const [mx, my, r] = [52, 60, 48], way = -Math.PI / 2 + s.x * Math.PI / 180;
      p.strokeStyle = '#79eef28c';
      p.lineWidth = 1;
      p.beginPath();
      for (const k of [1, .66, .33]) { p.moveTo(mx - r * k, my); p.arc(mx, my, r * k, Math.PI, TAU); }
      p.stroke();
      p.fillStyle = '#79eef240';
      p.beginPath();
      p.moveTo(mx, my);
      p.arc(mx, my, r, way - .42, way + .42);
      p.fill();
      for (const f of s.foes) if (alive(f) && Math.abs(f.x) <= 92) {
        const a = -Math.PI / 2 + f.x * Math.PI / 180, d = r * (.12 + .84 * f.far);
        p.fillStyle = f.aim ? RED : AMBER;
        p.beginPath();
        p.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, f.kind === 'boss' ? 4.6 : 3, 0, TAU);
        p.fill();
      }
    });
    screen([[.372, .579], [.637, .579], [.646, .685], [.363, .685]], () => {
      const f = s.foes.find(o => alive(o) && o.kind === 'boss') ?? (s.lock && alive(s.lock) ? s.lock : null);
      if (!f) return words(s.resume > 0 && s.wave ? 'Nächste Welle' : 'Himmel absuchen', 50, 39, 9, '#8fc6ca', 'center');
      const image = depths[f.kind][0], wide = 46, high = wide * enemies[f.kind].tall;
      p.globalAlpha = .9;
      p.drawImage(image, 50 - wide / 2, 27 - high / 2, wide, high);
      p.globalAlpha = 1;
      words(enemies[f.kind].name, 50, 10.5, 7.5, '#b9f4f6', 'center');
      p.fillStyle = '#ffffff24';
      p.fillRect(14, 45, 72, 6);
      p.fillStyle = f.hp / f.full > .3 ? AMBER : RED;
      p.fillRect(14, 45, 72 * f.hp / f.full, 6);
      words(s.ammo.guided ? held < 1 ? 'erfasse …' : 'erfasst' : '', 50, 63, 8, held < 1 ? '#8fc6ca' : CYAN, 'center');
    });
    screen([[.712, .584], [.909, .588], [.927, .695], [.721, .681]], () => {
      if (s.rush) return row(s);
      const share = s.base.hp / s.base.full, colour = share > .5 ? CYAN : share > .25 ? AMBER : RED;
      words('Basis ' + Math.ceil(100 * share) + ' %', 7, 14, 9, colour);
      for (let i = 0; i < 10; i++) {
        p.fillStyle = share * 10 > i ? colour : '#ffffff1f';
        p.fillRect(7 + i * 7, 20, 5.2, 8);
      }
      words(s.kills + ' abgeschossen', 7, 44, 8.5);
      words(s.escaped + ' entkommen', 7, 58, 8.5, s.escaped ? AMBER : '#b9f4f6');
    });
  }

  // The quick game shows the row of hits and how many are missing for a rocket.
  function row({ rush: { streak, top }, kills }) {
    words('Serie ' + streak, 7, 14, 10, streak ? CYAN : '#8fc6ca');
    for (let i = 0; i < rush.earn; i++) {
      p.fillStyle = streak % rush.earn > i ? AMBER : '#ffffff1f';
      p.fillRect(7 + i * 14, 20, 12, 8);
    }
    words('beste ' + top, 7, 44, 8.5);
    words(kills + ' abgeschossen', 7, 58, 8.5);
  }

  return {
    measure,
    draw(s, { still = false, held = 0, force = false } = {}) {
      if (!pictures.sky || !w) return;
      look(s, still);
      g.setTransform(dots, 0, 0, dots, 0, 0);
      backdrop();
      smoke(s);
      for (const f of s.foes.filter(alive).sort((a, b) => b.far - a.far)) craft(s, f);
      if (s.fall) fall(s);
      effects(s);
      shots(s);
      if (s.rush?.pop) reward(s.rush.pop, s.t);
      if (!s.result) { outside(s); compass(s); sight(s, held); }
      // A hit on the base is felt, but never a flash over the whole window.
      const since = s.t - s.base.hit;
      if (since < .5) { g.fillStyle = `rgba(255,90,50,${.16 * (1 - since / .5)})`; g.fillRect(0, 0, w, h); }
      if (frame) screens(s, held, force);
    },
    // Where something stands in the window, for the marks of the exercise.
    at
  };
}
