// One box with cut corners. Every tower part is a scaled copy of it.
// Six numbers per corner: position and normal.
const ring = [[-.34, -.5], [.34, -.5], [.5, -.34], [.5, .34], [.34, .5], [-.34, .5], [-.5, .34], [-.5, -.34]];
export const mesh = [];
const triangle = (a, b, c, n) => { for (const v of [a, b, c]) mesh.push(...v, ...n); };
ring.forEach(([x, z], i) => {
  const [X, Z] = ring[(i + 1) % ring.length], d = Math.hypot(X - x, Z - z);
  const a = [x, -.5, z], b = [X, -.5, Z], c = [X, .5, Z], e = [x, .5, z], side = [(Z - z) / d, 0, (x - X) / d];
  triangle(a, b, c, side);
  triangle(a, c, e, side);
  triangle([0, .5, 0], c, e, [0, 1, 0]);
  triangle([0, -.5, 0], a, b, [0, -1, 0]);
});

// Numbers per box: centre, size, colour, cosine and sine of the turn.
export const STRIDE = 11;
