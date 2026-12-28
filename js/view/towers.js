import { webglPainter } from './webgl.js';
import { rasterPainter } from './raster.js';

// Steel supports of the high posts, a small 3D layer below the figures. Ground
// coordinates map exactly to the simulation. The decks are painted sheets.
const nearness = y => 1 + (y - 400) / 847.5;
const sides = [-1, 1];

function tower(boxes, { x, y, z }, steel) {
  const k = nearness(y), scale = 1 / k, cx = (x - 225) / k, cz = (y - 400) / (.6 * k);
  // The local origin is the deck. Posts extend down to the road.
  const box = (u, v, w, width, height, depth, color) => boxes.push(
    cx + scale * u, scale * v, cz + scale * w, width * scale, height * scale, depth * scale,
    (color >> 16) / 255, (color >> 8 & 255) / 255, (color & 255) / 255, 1, 0);
  const dark = steel >> 2 & 0x3f3f3f, mid = (steel >> 1 & 0x7f7f7f) + 0x060a10;
  box(2, -z - .5, 2, 78, 1, 40, 0x0a111d);
  for (const j of sides) for (const q of sides) {
    box(j * 31, -z / 2, q * 13, 6, z, 6, q > 0 ? mid : dark);
    box(j * 31, -z + 2, q * 13, 12, 4, 12, q > 0 ? steel : mid);
  }
  for (const q of sides) for (let h = 1; h <= 2; h++) box(0, -z * h / 3, q * 13, 60, 3, 3, q > 0 ? mid : dark);
  for (const j of sides) box(j * 31, -z * .5, 0, 3, 3, 26, mid);
  for (let i = 0; i < 6; i++) box(0, -z * (i + .5) / 6, 17, 15, 1.6, 2, steel);
  for (const j of sides) box(j * 8, -z / 2, 17, 1.6, z, 2, steel);
  box(0, -3, 0, 74, 6, 34, dark);
}

export function createTowers(canvas) {
  let painter = null, shown = '', paintedAt = 0;
  // A canvas keeps its first kind of context, so the plain painter gets a new one.
  function fallback() {
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    shown = '';
    return rasterPainter(canvas);
  }
  function prepare() {
    try { return webglPainter(canvas) || rasterPainter(canvas); }
    catch (error) {
      console.warn(error);
      return fallback();
    }
  }
  return function draw(s) {
    painter ||= prepare();
    if (painter.lost()) painter = fallback();
    // Paint only when a tower appears or moves with the camera. One extra picture
    // per second restores the layer after a browser discarded it.
    const now = s.mission.map + s.walls.map(w => '|' + w.x + ',' + w.y.toFixed(2)).join('');
    if (now === shown && s.t >= paintedAt && s.t < paintedAt + 1) return;
    shown = now;
    paintedAt = s.t;
    const boxes = [];
    for (const w of s.walls) tower(boxes, w, s.mission.steel);
    painter.paint(boxes);
  };
}
