// Contour lines over a map, so it looks like a projection and not like a poster. The
// heights come from the map itself: bright ridges and roofs stand high, the sea lies
// low. Worked out once for each map, about 10 ms. The moving light is in menu.css.
const COLUMNS = 104, ROWS = 156, SOFT = 3, LEVELS = [.16, .27, .38, .5, .62, .74, .86];

function heights(image) {
  const c = Object.assign(document.createElement('canvas'), { width: COLUMNS, height: ROWS }), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, 0, 0, COLUMNS, ROWS);
  const { data } = g.getImageData(0, 0, COLUMNS, ROWS);
  let field = Float32Array.from({ length: COLUMNS * ROWS }, (_, i) => .3 * data[4 * i] + .6 * data[4 * i + 1] + .1 * data[4 * i + 2]);
  for (const [step, size, lines, jump] of [[1, COLUMNS, ROWS, COLUMNS], [COLUMNS, ROWS, COLUMNS, 1], [1, COLUMNS, ROWS, COLUMNS], [COLUMNS, ROWS, COLUMNS, 1]]) {
    const soft = new Float32Array(field.length);
    for (let line = 0; line < lines; line++) for (let i = 0; i < size; i++) {
      let sum = 0;
      for (let d = -SOFT; d <= SOFT; d++) sum += field[line * jump + Math.max(0, Math.min(size - 1, i + d)) * step];
      soft[line * jump + i * step] = sum / (2 * SOFT + 1);
    }
    field = soft;
  }
  const low = field.reduce((a, b) => Math.min(a, b)), high = field.reduce((a, b) => Math.max(a, b));
  return field.map(v => (v - low) / (high - low || 1));
}
// Marching squares: where the height crosses a level between two neighbours.
function contour(g, field, level, sx, sy) {
  const at = (x, y) => field[y * COLUMNS + x] - level;
  for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLUMNS - 1; x++) {
    const [a, b, c, d] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], cut = [];
    if (a * b < 0) cut.push([x + a / (a - b), y]);
    if (b * c < 0) cut.push([x + 1, y + b / (b - c)]);
    if (c * d < 0) cut.push([x + d / (d - c), y + 1]);
    if (d * a < 0) cut.push([x, y + a / (a - d)]);
    for (let i = 0; i + 1 < cut.length; i += 2) {
      g.moveTo(cut[i][0] * sx, cut[i][1] * sy);
      g.lineTo(cut[i + 1][0] * sx, cut[i + 1][1] * sy);
    }
  }
}
export function drawRelief(canvas, image) {
  const draw = () => {
    const g = canvas.getContext('2d'), field = heights(image), { width, height } = canvas;
    g.clearRect(0, 0, width, height);
    g.strokeStyle = '#8ff1f6';
    LEVELS.forEach((level, i) => {
      g.globalAlpha = i % 3 ? .5 : .95;
      g.lineWidth = i % 3 ? 1 : 1.5;
      g.beginPath();
      contour(g, field, level, width / (COLUMNS - 1), height / (ROWS - 1));
      g.stroke();
    });
    canvas.dataset.map = image.getAttribute('src');
  };
  const file = image.getAttribute('src');
  if (canvas.dataset.map === file) return;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  // Another map may have taken the place in the meantime. Without its picture a map
  // has no heights, that is no reason to stop.
  image.decode().then(() => { if (image.getAttribute('src') === file) draw(); }).catch(() => {});
}
