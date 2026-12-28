// Small shapes shared by everything that draws on the figure layer.
export const createPaint = g => ({
  rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  },
  line(x, y, X, Y, color, w = 1) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  },
  label(x, y, text, color = '#fff', size = 14) {
    g.fillStyle = color;
    g.textAlign = 'center';
    g.font = 'bold ' + size + 'px Arial';
    g.fillText(text, x, y);
  }
});

// Rounded plate as a path. Older versions of Safari lack roundRect.
export function plate(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
// Expanding ring for a heavy impact. It stays flat on the ground.
export function shockwave(g, x, y, u, color, reach) {
  const r = 10 + reach * (1 - (1 - u) ** 2);
  g.globalAlpha = (1 - u) * .85;
  g.strokeStyle = color;
  g.lineWidth = 1 + 5 * (1 - u);
  g.beginPath();
  g.ellipse(x, y, r, r * .42, 0, 0, 7);
  g.stroke();
  g.globalAlpha = 1;
}
