import { mesh, STRIDE } from './mesh.js';

// The same boxes without a graphics chip. Towers rarely change, so a plain
// loop over the pixels is fast enough.
const W = 450, H = 800;

export function rasterPainter(canvas) {
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d'), image = c.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer), depth = new Float32Array(W * H);
  const corner = new Float64Array(9);
  let empty = true;

  function triangle([ax, ay, az, bx, by, bz, cx, cy, cz], color) {
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    const u = bx - ax, v = by - ay, m = cx - ax, n = cy - ay, area = u * n - v * m;
    if (Math.abs(area) < .00001) return;
    const dx = n / area, dy = -m / area, ex = -v / area, ey = u / area;
    for (let y = y0; y <= y1; y++) {
      let f = (x0 - ax) * dx + (y - ay) * dy, h = (x0 - ax) * ex + (y - ay) * ey, i = W * y + x0;
      for (let x = x0; x <= x1; x++, i++, f += dx, h += ex) {
        if (f < -.00001 || h < -.00001 || f + h > 1.00001) continue;
        const d = az + (bz - az) * f + (cz - az) * h;
        if (d < depth[i]) continue;
        pixels[i] = color;
        depth[i] = d;
      }
    }
  }
  function box([X, Y, Z, width, height, length, red, green, blue, cos, sin]) {
    const fog = Math.max(0, Math.min(.59, (-Z - 155) * .00054));
    for (let q = 0; q < mesh.length; q += 18) {
      const nx = cos * mesh[q + 3] - sin * mesh[q + 5], ny = mesh[q + 4], nz = sin * mesh[q + 3] + cos * mesh[q + 5];
      if (nx * -X + ny * (678 - Y) + nz * (904 - Z) <= 0) continue;
      for (let i = 0; i < 3; i++) {
        const p = q + i * 6, x = mesh[p] * width, z = mesh[p + 2] * length, y = mesh[p + 1] * height + Y;
        const xx = X + cos * x - sin * z, zz = Z + sin * x + cos * z, w = 1 / (1 - (.8 * zz + .6 * y) / 1130);
        corner[i * 3] = 225 + xx * w;
        corner[i * 3 + 1] = 400 + (.6 * zz - .8 * y) * w;
        corner[i * 3 + 2] = w;
      }
      const light = .52 + .57 * Math.max(0, -.48 * nx + .79 * ny - .36 * nz) + .14 * Math.max(0, nx);
      const channel = (value, haze) => Math.min(255, value * 255 * light * (1 - fog) + haze * fog);
      triangle(corner, 0xff000000 | channel(red, 89) | channel(green, 132) << 8 | channel(blue, 158) << 16);
    }
  }
  return {
    lost: () => false,
    paint(boxes) {
      if (!boxes.length && empty) return;
      empty = !boxes.length;
      pixels.fill(0);
      depth.fill(0);
      for (let i = 0; i < boxes.length; i += STRIDE) box(boxes.slice(i, i + STRIDE));
      c.putImageData(image, 0, 0);
    }
  };
}
