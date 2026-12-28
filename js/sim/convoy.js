// The convoy can be hurt. Shots that cross it hit it,
// so it gives cover to the squad behind it and pays for it. Raiders attack it directly.
export const CONVOY = Object.freeze({ hp: 800, y: 535, half: 33, rifle: .35 });

export const initConvoy = s => { s.convoy = { hp: CONVOY.hp, full: CONVOY.hp, hit: -9, halted: false }; };

export function damageConvoy(s, damage) {
  const c = s.convoy;
  c.hp = Math.max(0, c.hp - damage);
  c.hit = s.t;
}
export const crosses = (s, b) => !!s.convoy && b.z < 17 && Math.abs(b.x - s.wagon) < CONVOY.half && Math.abs(b.y - CONVOY.y) < 14;

// The medical squad repairs it, see medics.js. A medic of the troops helps a little.
export function repairConvoy(s, dt) {
  const c = s.convoy, medics = s.army.filter(a => a.sani && Math.abs(a.x - s.wagon) < 90).length;
  // A lost convoy stays lost.
  if (c.hp > 0) c.hp = Math.min(c.full, c.hp + dt * c.full * medics * .006);
}
