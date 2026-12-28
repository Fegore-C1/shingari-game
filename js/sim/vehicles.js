import { clamp } from '../core/math.js';

// Vehicles of the enemy. Both announce their attacks
// like everything else that hits hard.
const TANK = Object.freeze({ hp: 640, speed: 26, hold: 316, wait: 1.7, half: 47, damage: 34, pause: 3.6 });
const GUNSHIP = Object.freeze({ hp: 300, height: 60, stay: 15, speed: 46 });

export function tank({ x = 225, y, title = null, hp = TANK.hp, ...rest }) {
  return { tank: true, k: 2, role: '', x, y, base: x, title, hp, full: hp, v: TANK.speed, cd: 1.4, garrison: true, ranged: false, phase: x * .02, side: x < 225 ? -1 : 1, ...rest };
}
// Counts as a post while it fires, so soldiers and warnings treat it like one.
export function gunship({ side = -1, y = 236, hp = GUNSHIP.hp }) {
  const x = 225 + side * 300;
  return { air: true, station: true, mg: true, k: 1, role: '', x, y, z: GUNSHIP.height, base: x, side: -side, hp, full: hp, cd: 1.5, peek: 0, phase: side, since: null };
}

// Rolls to its line and shells the squad from there. The mark on the ground
// belongs to the tank: when it is destroyed in time, the shot never comes.
export function driveTank(s, f, dt) {
  const rise = s.front?.rise || 0, line = rise > 100 ? 132 : TANK.hold;
  const before = f.x;
  if (f.y < line) f.y = Math.min(line, f.y + f.v * dt);
  const goal = clamp(f.base + 42 * Math.sin(s.t * .5 + f.phase), 96, 354);
  f.x += clamp(goal - f.x, -18 * dt, 18 * dt);
  f.drive = f.y < line ? 220 : (f.x - before) / dt * 9;
  f.cd -= dt;
  if (f.cd > 0 || f.y < Math.min(line, 170) || !s.strikes || s.strikes.list.length || s.foes.some(u => u.station && u.aim)) return;
  const x = clamp(s.x, 62, 388);
  s.strikes.list.push({ x, half: TANK.half, wait: TANK.wait, at: s.t + TANK.wait, aimed: true, source: f, damage: TANK.damage, harm: 'tank' });
  f.aim = { x, y: 615 - rise };
  f.cd = TANK.wait + TANK.pause;
}

// Flies in from the side, follows the squad and leaves when its time is up.
// Returns false when it is gone.
export function fly(s, f, dt) {
  const inside = f.base > 60 && f.base < 390, rise = s.front?.rise || 0;
  if (inside) f.since ??= s.t;
  const leaving = f.since !== null && s.t - f.since > GUNSHIP.stay && !f.aim;
  const goal = leaving ? 225 + f.side * 330 : clamp(s.x + 70 * Math.sin(s.t * .8 + f.phase), 80, 370);
  if (!f.aim) f.base += clamp(goal - f.base, -GUNSHIP.speed * dt * (inside ? 1 : 3), GUNSHIP.speed * dt * (inside ? 1 : 3));
  f.x = f.base;
  f.y = (rise > 100 ? 122 : 236) + 5 * Math.sin(s.t * 1.7);
  if (!inside) f.cd = Math.max(f.cd, .6);
  return !(leaving && Math.abs(f.base - 225) > 260);
}
