import { sized } from '../core/dom.js';
import { clamp } from '../core/math.js';

// Weather, water and lights over a painting of the menus, see data/scenery.js. The
// canvas lies exactly on the painting. It draws only while a scene plays and the
// page is in front, about 30 times a second. "Weniger Bewegung" leaves it empty.
const PAUSE = 30, PIXELS = 1.5e6, TAU = 2 * Math.PI;

const glow = (size, colour) => {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d');
  const shade = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, share] of [[0, 'ff'], [.25, '96'], [.6, '2c'], [1, '00']]) shade.addColorStop(at, colour + share);
  g.fillStyle = shade;
  g.fillRect(0, 0, size, size);
  return c;
};
const inside = (area, x, y) => area.reduce((hit, [ax, ay], i) => {
  const [bx, by] = area.at(i - 1);
  return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit;
}, false);

export function createAtmosphere(canvas, options) {
  const g = canvas.getContext('2d'), sprites = {};
  const sprite = colour => sprites[colour] ??= glow(96, colour);
  let scene = null, request = 0, last = 0, clock = 0, w = 0, h = 0, share = 1, effort = 0, parts = {};

  const random = (from = 0, to = 1) => from + Math.random() * (to - from);
  function spot(area) {
    const xs = area.map(p => p[0]), ys = area.map(p => p[1]);
    for (let i = 0; i < 12; i++) {
      const x = random(Math.min(...xs), Math.max(...xs)), y = random(Math.min(...ys), Math.max(...ys));
      if (inside(area, x, y)) return { x, y, far: (y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys)) };
    }
    return { x: area[0][0], y: area[0][1], far: 0 };
  }
  const many = (n, make) => Array.from({ length: Math.round(n) }, make);
  function measure() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(PIXELS / (clientWidth * clientHeight)));
    [w, h] = [clientWidth, clientHeight];
    sized(canvas, Math.round(w * scale), Math.round(h * scale));
    g.setTransform(scale, 0, 0, scale, 0, 0);
    fill();
  }
  function fill() {
    const { rain = 0, fog, steam = [], water, wet } = scene, broad = w / h;
    parts = {
      drops: many(rain * 46 * broad, () => ({ x: random(-.1, 1.1), y: random(), z: random() })),
      fog: fog ? many(4, (_, i) => ({ x: i / 3, y: random(...fog), size: random(.5, .8), pace: random(.006, .014) })) : [],
      steam: steam.flatMap(([x, y]) => many(5, (_, i) => ({ x, y, age: i / 5 }))),
      glints: water ? many(16 * broad, () => ({ ...spot(water), age: random(), pace: random(.35, .8) })) : [],
      rings: wet ? many(7 * broad, () => ({ ...spot(wet), age: random(), pace: random(1.3, 2.2) })) : []
    };
  }
  const some = list => share < 1 ? list.slice(0, Math.ceil(list.length * share)) : list;

  function rain(dt) {
    const { slant = -.05, panes } = scene;
    if (panes) {
      g.beginPath();
      for (const area of panes) area.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y * h));
      g.clip();
    }
    // Three depths: near drops are longer, faster and brighter.
    for (const depth of [0, 1, 2]) {
      const long = h * (.045 + .035 * depth);
      g.beginPath();
      for (const d of some(parts.drops)) if (Math.floor(d.z * 3) === depth) {
        d.y += dt * (1.1 + .55 * depth + .3 * d.z);
        d.x += dt * slant * 1.4;
        if (d.y > 1.05) { d.y = random(-.25, -.05); d.x = random(-.05, 1.1); }
        const x = d.x * w, y = d.y * h;
        g.moveTo(x, y);
        g.lineTo(x - slant * long, y - long);
      }
      g.strokeStyle = `rgba(214,236,242,${.13 + .07 * depth})`;
      g.lineWidth = .7 + .35 * depth;
      g.stroke();
    }
  }
  function mist(dt) {
    const cloud = sprite('#c3d6de');
    for (const f of parts.fog) {
      f.x += dt * f.pace;
      if (f.x > 1.4) f.x = -.4;
      g.globalAlpha = .2;
      g.drawImage(cloud, (f.x - f.size / 3) * w, (f.y - .22) * h, f.size * .66 * w, .44 * h);
    }
    for (const s of parts.steam) {
      s.age = (s.age + dt / 9) % 1;
      const size = h * (.12 + .3 * s.age);
      g.globalAlpha = .17 * Math.sin(Math.PI * s.age);
      g.drawImage(cloud, (s.x + .05 * s.age) * w - size / 2, (s.y - .22 * s.age) * h - size / 2, size, size);
    }
    g.globalAlpha = 1;
  }
  function surface(dt) {
    g.strokeStyle = scene.tint ?? '#cfe3ea';
    for (const p of some(parts.glints)) {
      p.age += dt * p.pace;
      if (p.age > 1) Object.assign(p, spot(scene.water), { age: 0 });
      const long = h * (.012 + .05 * p.far);
      g.globalAlpha = .42 * Math.sin(Math.PI * p.age);
      g.lineWidth = .7 + 1.1 * p.far;
      g.beginPath();
      g.moveTo(p.x * w - long + 6 * p.age, p.y * h);
      g.lineTo(p.x * w + long + 6 * p.age, p.y * h);
      g.stroke();
    }
    for (const p of some(parts.rings)) {
      p.age += dt * p.pace;
      if (p.age > 1) Object.assign(p, spot(scene.wet), { age: 0 });
      const size = h * (.004 + .02 * p.far) * (.3 + p.age);
      g.globalAlpha = .4 * (1 - p.age);
      g.lineWidth = .8;
      g.beginPath();
      g.ellipse(p.x * w, p.y * h, size, size * .34, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function lights() {
    g.globalCompositeOperation = 'lighter';
    for (const [i, [x, y, size, colour, warns]] of (scene.lamps ?? []).entries()) {
      const wave = Math.sin(TAU * (clock / (warns ? 2.6 : 4.4 + i % 3) + i * .37));
      g.globalAlpha = warns ? .85 * clamp(wave * 1.6, 0, 1) : .3 + .1 * wave;
      g.drawImage(sprite(colour), x * w - size * h, y * h - size * h, 2 * size * h, 2 * size * h);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  function tick(now) {
    request = requestAnimationFrame(tick);
    if (now - last < PAUSE) return;
    const dt = Math.min(.1, (now - last) / 1000), begin = performance.now();
    last = now;
    clock += dt;
    if (!w) measure();
    if (!w) return;
    g.clearRect(0, 0, w, h);
    lights();
    mist(dt);
    surface(dt);
    g.save();
    if (parts.drops.length) rain(dt);
    g.restore();
    // A phone that needs too long for one picture gets fewer drops.
    effort += .1 * (performance.now() - begin - effort);
    if (effort > 7 && share > .3) { share /= 2; effort = 3; }
  }
  const watch = new ResizeObserver(() => { if (scene) measure(); });

  function stop() {
    cancelAnimationFrame(request);
    watch.disconnect();
    if (scene) g.clearRect(0, 0, w, h);
    scene = null;
  }
  return {
    play(next) {
      stop();
      if (options.calm) return;
      scene = next;
      w = effort = 0;
      last = performance.now();
      watch.observe(canvas);
      request = requestAnimationFrame(tick);
    },
    stop,
    get playing() { return !!scene; }
  };
}
