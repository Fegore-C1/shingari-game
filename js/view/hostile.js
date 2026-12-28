import { sheets } from './art.js';

// The vehicles of the enemy: the own ones in a dark red paint, turned towards
// the squad. Painted once at their first appearance, then used like a sheet.
// from: place in the painted sheet, swap: blue paint becomes brown.
const parts = {
  hull: { sheet: 'armor', from: [110, 28, 325, 404], swap: true, tone: [.92, .6, .56] },
  head: { sheet: 'armor', from: [130, 452, 295, 509], swap: true, tone: [.92, .6, .56] },
  raider: { sheet: 'air', from: [613, 11, 315, 529], swap: false, tone: [1.2, .66, .62] }
};
const painted = {};

export function hostile(name) {
  if (painted[name]) return painted[name];
  const { sheet, from: [x, y, w, h], swap, tone } = parts[name];
  const tile = document.createElement('canvas');
  tile.width = w;
  tile.height = h;
  const c = tile.getContext('2d');
  c.translate(w, h);
  c.rotate(Math.PI);
  c.drawImage(sheets[sheet], x, y, w, h, 0, 0, w, h);
  painted[name] = tile;
  let image;
  // A browser that refuses to read pixels shows the own colours.
  try { image = c.getImageData(0, 0, w, h); } catch { return tile; }
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const red = d[i + (swap ? 2 : 0)], blue = d[i + (swap ? 0 : 2)];
    d[i] = red * tone[0];
    d[i + 1] *= tone[1];
    d[i + 2] = blue * tone[2];
  }
  c.putImageData(image, 0, 0);
  return tile;
}
