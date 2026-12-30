import { art, sheets } from '../view/art.js';
import { fighter } from '../view/troops.js';
import { cannon, helicopter } from '../view/vehicles.js';

// Small pictures of the troops for the menus: [x, y, sheet row, height].
const groups = {
  swarm: [[45, 109, 0, 99], [123, 109, 0, 99], [85, 126, 2, 110]],
  mixed: [[46, 111, 0, 84], [121, 111, 2, 84], [85, 125, 1, 124]],
  rangers: [[50, 112, 0, 104], [92, 112, 2, 104]],
  titan: [[71, 112, 1, 112]]
};

export function drawGroup(canvas, name) {
  if (!art.ready) return;
  const c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  for (const [x, y, id, height] of groups[name]) {
    c.save();
    c.translate(x, y);
    fighter(c, id, height, x > canvas.width / 2);
    c.restore();
  }
}

// A vehicle of the enemy, as it looks in the field.
export function drawVehicle(canvas, kind) {
  if (!art.ready) return;
  const g = canvas.getContext('2d'), scale = canvas.height / 100;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.translate(canvas.width / 2, canvas.height / 2);
  g.scale(scale, scale);
  const boat = { craft: ['boatCraft', 42], barge: ['boatBarge', 80], gunboat: ['boatGun', 40] }[kind];
  if (boat) {
    const [sheet, width] = boat, image = sheets[sheet], height = image ? width * image.naturalHeight / image.naturalWidth : 0;
    if (image) g.drawImage(image, -width / 2, -height / 2, width, height);
  } else if (kind === 'tank') cannon(g, 'tank', { x: 0, y: 16, aim: { x: 40, y: 200 } }, 0);
  else helicopter(g, 'raider', 0, 8, .3);
}

// The Colossus looks around and fires. Returns a function that stops it.
export function playColossus(canvas) {
  const g = canvas.getContext('2d'), scale = canvas.height / 89;
  let request = 0, last = -Infinity;
  function paint(now) {
    request = requestAnimationFrame(paint);
    if (!art.ready || now - last < 1000 / 30) return;
    last = now;
    const t = now / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.translate(canvas.width / 2, canvas.height - 4);
    g.scale(scale, scale);
    cannon(g, 'colossus', { x: 0, y: 0, shotAt: t - (t + 1.6) % 3.3 }, t);
  }
  request = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(request);
}
