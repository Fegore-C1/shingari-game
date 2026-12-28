import { cutout } from './troops.js';

// Prepare each soldier once per map at the size of the battlefield. The large
// sheets shimmer when they are reduced to a tenth for every picture, and dark
// armour needs a lit edge to stand out from a dark street.
const SIZE = .212, EDGE = 4;

// Horizontal centre of the hips, as a share of the cutout width. Both halves
// of a running figure turn around this line.
const hips = {
  idle: [-.02, -.05, -.01, -.04, .01, .04, -.03, .02],
  run: [-.12, -.10, -.05, -.11, .01, -.03, -.02, .01],
  pass: [-.06, -.07, .07, -.04, .04, .02, -.03, 0],
  kneel: [0, .03, -.02, -.06, .07, .06, .01, -.01],
  hit: [.04, .04, .18, .01, .09, .09, .08, .03]
};
const tips = {
  idle: [[.37, -.92], [.44, -.93], [.35, -.91], [.32, -.92]],
  run: [[.47, -.91], [.44, -.94], [.47, -.90], [.47, -.91]],
  pass: [[.47, -.91], [.43, -.92], [.47, -.91], [.47, -.91]],
  kneel: [[.46, -.88], [.48, -.89], [.41, -.90], [.39, -.90]]
};
const stand = { idle: [.40, 0], run: [.24, -.18], pass: [.22, -.08], kneel: [.44, 0], hit: [.40, 0] };

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}
function tint(source, color) {
  const c = sheet(source.width, source.height), g = c.getContext('2d');
  g.drawImage(source, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

export function createFigures(g) {
  let light = null, cache = new Map();
  let foot;

  function bake(id, pose) {
    const { img, x, y, w, h, final } = cutout(id, pose);
    const red = id > 3;
    const W = w * SIZE * 1254 / img.naturalWidth, H = h * SIZE * 1254 / img.naturalHeight;
    const plain = sheet(W + 2 * EDGE, H + 2 * EDGE), p = plain.getContext('2d');
    // Halve in steps. A single large reduction would skip most source pixels.
    let from = img, box = [x, y, w, h];
    while (box[2] > W * 2.2) {
      const step = sheet(box[2] / 2, box[3] / 2);
      step.getContext('2d').drawImage(from, ...box, 0, 0, step.width, step.height);
      from = step;
      box = [0, 0, step.width, step.height];
    }
    p.imageSmoothingQuality = 'high';
    p.drawImage(from, ...box, EDGE, EDGE, W, H);
    const shade = tint(plain, '#070d1c');
    // The key light falls on the upper body, the ground keeps the boots dark.
    // Overlay keeps black armour black. The second pass restores the outline.
    p.globalCompositeOperation = 'overlay';
    let fill = p.createLinearGradient(EDGE + W * .8, EDGE, EDGE + W * .3, EDGE + H * .7);
    fill.addColorStop(0, light.key);
    fill.addColorStop(1, light.key + '00');
    p.globalAlpha = light.lift * (red ? 1.3 : 1.7);
    p.fillStyle = fill;
    p.fillRect(0, 0, plain.width, plain.height);
    p.globalCompositeOperation = 'source-over';
    fill = p.createLinearGradient(0, EDGE + H * .6, 0, EDGE + H);
    fill.addColorStop(0, '#060c1a00');
    fill.addColorStop(1, '#060c1a');
    p.globalAlpha = .5;
    p.fillStyle = fill;
    p.fillRect(0, 0, plain.width, plain.height);
    p.globalAlpha = 1;
    p.globalCompositeOperation = 'destination-in';
    p.drawImage(shade, 0, 0);

    const body = sheet(plain.width, plain.height), b = body.getContext('2d');
    const rim = tint(shade, red ? '#ff5236' : '#5fe4ff');
    b.globalAlpha = red ? .62 : .34;
    for (const [dx, dy] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, .9]]) b.drawImage(rim, dx, dy);
    const key = tint(shade, light.key);
    b.globalAlpha = .9;
    b.drawImage(key, 1.1, -1.4);
    b.globalAlpha = 1;
    b.drawImage(plain, 0, 0);
    let wet = null;
    if (light.wet) {
      // Only boots and legs mirror clearly, the rest dissolves in the ripples.
      wet = sheet(body.width / 2, body.height / 2);
      const w2 = wet.getContext('2d');
      w2.drawImage(body, 0, 0, wet.width, wet.height);
      w2.globalCompositeOperation = 'destination-in';
      const fade = w2.createLinearGradient(0, wet.height, 0, wet.height * .3);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      w2.fillStyle = fade;
      w2.fillRect(0, 0, wet.width, wet.height);
    }
    const soft = sheet(plain.width / 3, plain.height / 3);
    soft.getContext('2d').drawImage(shade, 0, 0, soft.width, soft.height);
    const sprite = { body, soft, wet, flare: tint(shade, red ? '#ffd9b0' : '#ff4a30'), W, H, hip: hips[final ? pose : 'idle'][id] };
    if (final) cache.set(id + pose, sprite);
    return sprite;
  }
  const sprite = (id, pose) => cache.get(id + pose) || bake(id, pose);

  function round(mission) {
    if (mission.light === light) return;
    light = mission.light;
    cache = new Map();
  }
  // Draw a horizontal band of the figure. from and to are shares of its height.
  function band(g, img, s, k, flip, from, to) {
    const top = EDGE + s.H * from, bottom = EDGE + s.H * to;
    const y0 = from ? top : 0, y1 = to < 1 ? bottom : s.H + 2 * EDGE;
    const q = img.width / s.body.width;
    if (flip) g.scale(-1, 1);
    g.drawImage(img, 0, y0 * q, img.width, (y1 - y0) * q,
      -(EDGE + s.W * (.5 + s.hip)) * k, (y0 - EDGE - s.H) * k, s.body.width * k, (y1 - y0) * k);
    if (flip) g.scale(-1, 1);
  }
  // Contact under the boots, a cast shadow in the light of the map, and a
  // reflection on wet ground. Baked into one picture for each stance and side.
  const FLAT = .6;
  function under(id, pose, flip) {
    const s = sprite(id, pose), key = flip ? 'left' : 'right';
    if (s[key]) return s[key];
    const [cx, cy, opacity] = light.cast;
    const reach = s.W * .75 + s.H * Math.abs(cx) + EDGE, up = s.H * .12, down = s.H * Math.max(cy + .06, s.wet ? .62 : .1);
    const c = sheet(2 * reach * FLAT, (up + down) * FLAT), p = c.getContext('2d');
    p.scale(FLAT, FLAT);
    p.translate(reach, up);
    if (s.wet) {
      p.save();
      p.transform(1, 0, 0, -.8, 0, -1);
      p.globalAlpha = Math.min(1, light.wet * 2.4);
      band(p, s.wet, s, 1, flip, 0, 1);
      p.restore();
    }
    p.save();
    p.transform(1, 0, -cx, -cy, 0, -1);
    p.globalAlpha = opacity;
    band(p, s.soft, s, 1, flip, 0, 1);
    p.restore();
    const [rx, shift] = stand[pose];
    foot ||= blob();
    p.globalAlpha = .82;
    p.drawImage(foot, ((flip ? -shift : shift) - rx * 1.3) * s.W, -s.H * .085, rx * s.W * 2.6, s.H * .14);
    return s[key] = { img: c, reach, up, h: up + down };
  }
  function shadow(id, h, flip, pose, thin = 1) {
    const s = sprite(id, pose), k = h / s.H, u = under(id, pose, flip);
    if (thin < 1) g.globalAlpha = thin;
    g.drawImage(u.img, -u.reach * k, -u.up * k, 2 * u.reach * k, u.h * k);
    if (thin < 1) g.globalAlpha = 1;
  }
  function blob() {
    const c = sheet(64, 32), p = c.getContext('2d');
    p.scale(1, .5);
    const fill = p.createRadialGradient(32, 32, 4, 32, 32, 32);
    fill.addColorStop(0, '#040914');
    fill.addColorStop(.45, '#040914b0');
    fill.addColorStop(1, '#04091400');
    p.fillStyle = fill;
    p.fillRect(0, 0, 64, 64);
    return c;
  }
  // The rifle stays on its side while the legs alternate below the belt.
  function body(id, h, flip, legs, pose, flare = 0) {
    const s = sprite(id, pose), k = h / s.H;
    if (flip === legs) band(g, s.body, s, k, flip, 0, 1);
    else {
      band(g, s.body, s, k, legs, .5, 1);
      band(g, s.body, s, k, flip, 0, .52);
    }
    if (flare > 0) {
      const before = g.globalAlpha;
      g.globalAlpha = before * flare;
      g.globalCompositeOperation = 'lighter';
      if (flip === legs) band(g, s.flare, s, k, flip, 0, 1);
      else band(g, s.flare, s, k, flip, 0, .52);
      g.globalAlpha = before;
      g.globalCompositeOperation = 'source-over';
    }
  }
  // Tip of the rifle relative to the boots, measured in the painted sheets.
  function muzzle(id, h, flip, pose) {
    const s = sprite(id, pose), k = h / s.H;
    const [u, v] = id > 3 ? id === 7 ? [.36, -.61] : [.18, -.70] : tips[pose]?.[id] || tips.idle[id];
    return { x: (flip ? -1 : 1) * (u - s.hip) * s.W * k, y: v * h };
  }
  // Small cached glow for muzzles and sparks.
  const glows = new Map();
  function spark(x, y, r, color) {
    let tile = glows.get(color);
    if (!tile) {
      glows.set(color, tile = sheet(32, 32));
      const p = tile.getContext('2d'), fill = p.createRadialGradient(16, 16, 1, 16, 16, 16);
      fill.addColorStop(0, '#fff8e4');
      fill.addColorStop(.3, color);
      fill.addColorStop(1, color + '00');
      p.fillStyle = fill;
      p.fillRect(0, 0, 32, 32);
    }
    g.drawImage(tile, x - r, y - r, 2 * r, 2 * r);
  }
  return { round, shadow, body, muzzle, spark };
}
