import { clamp } from '../core/math.js';

// Stable identity survives a re-sort, loss or reinforcement. Derived values do
// not draw from the wave generator, so cosmetic changes cannot reseed combat.
export function recruitMotion(id, kind) {
  const phase = ((id + 1) * 2.39996323) % (2 * Math.PI);
  return {
    id, phase,
    response: (kind === 1 ? 14 : 18) + 4.8 * Math.sin(phase),
    stride: (kind === 1 ? .9 : 1.04) + .13 * Math.cos(phase * 2),
    settling: .07 + .13 * (.5 + .5 * Math.sin(phase * 3))
  };
}

// A bounded delay keeps the squad controllable during a fast lane change.
// Movement happens in the simulation. Bullets and feet share the same position.
export function follow(unit, x, y, dt) {
  if (!unit.formed || unit.k === 2) {
    unit.formed = true;
    unit.drive = (x - unit.x) / dt;
    unit.x = x;
    unit.y = y;
    return;
  }
  const dx = x - unit.x;
  const step = 1 - Math.exp(-unit.response * dt);
  const lag = 9 + 6 * (1 + Math.cos(unit.phase));
  const next = Math.abs(dx) < .24 ? x : x - clamp(dx * (1 - step), -lag, lag);
  unit.drive = (next - unit.x) / dt;
  const moving = Math.min(1, Math.abs(unit.drive) / 210);
  const depth = y + moving * (Math.sin(unit.phase) * 8 + (unit.k ? 1 : -2));
  unit.y = Math.abs(depth - unit.y) < .2 ? depth : unit.y + (depth - unit.y) * step;
  unit.x = next;
}
