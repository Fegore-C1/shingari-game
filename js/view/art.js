// Loads the painted sheets once for menus and battle. A round needs the
// required ones. Poses and painted bosses may arrive later, the basic stance and
// a plain gun fill in until then.
const files = {
  squad: ['art/squad.webp', 600],
  armor: ['art/armor.webp', 1536],
  air: ['art/aviation.webp', 1536],
  run: ['art/pose-run.webp', 1],
  pass: ['art/pose-pass.webp', 1],
  kneel: ['art/pose-kneel.webp', 1],
  hit: ['art/pose-hit.webp', 1],
  oni: ['art/oni-hull.webp', 1],
  oniLauncher: ['art/oni-launcher.webp', 1],
  oniCannon: ['art/oni-cannon.webp', 1],
  kuroBody: ['art/kuro-body.webp', 1],
  kuroLegLeft: ['art/kuro-leg-left.webp', 1],
  kuroLegRight: ['art/kuro-leg-right.webp', 1],
  kuroCannon: ['art/kuro-cannon.webp', 1],
  kuroShield: ['art/kuro-shield.webp', 1],
  kaikenHull: ['art/kaiken-hull.webp', 1],
  kaikenRamp: ['art/kaiken-ramp.webp', 1],
  kaikenGun: ['art/kaiken-gun.webp', 1],
  kaikenShield: ['art/kaiken-shield.webp', 1],
  ownTank: ['art/own-tank.webp', 1],
  boatCraft: ['art/boat-light.webp', 1],
  boatBarge: ['art/boat-heavy.webp', 1],
  boatGun: ['art/boat-escort.webp', 1],
  pump: ['art/pump.webp', 1],
  beacon: ['art/beacon.webp', 1],
  ferry: ['art/ferry.webp', 1]
};
const required = ['squad', 'armor', 'air'];

export const sheets = {};
export const art = { ready: false, failed: false };
const listeners = new Set();
// Calls back now and whenever the state changes.
export function watchArt(listener) {
  listeners.add(listener);
  listener(art);
}
function report() {
  for (const listener of listeners) listener(art);
}

export function loadArt() {
  art.failed = false;
  report();
  for (const [name, [src, width]] of Object.entries(files)) {
    if (sheets[name]) continue;
    const image = new Image();
    const lost = () => {
      if (!required.includes(name) || art.failed) return;
      art.failed = true;
      report();
    };
    image.onerror = lost;
    image.onload = () => {
      if (image.naturalWidth < width) return lost();
      sheets[name] = image;
      if (art.ready || !required.every(key => sheets[key])) return;
      art.ready = true;
      report();
    };
    image.src = src;
  }
}
