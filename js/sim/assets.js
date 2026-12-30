// Things on the quay the squad has to keep: works, a ferry, a signal station, the
// towers of the harbour.
// "assets" of a mission: kind, name, place where attackers strike it, health. The
// mission is lost when none is left. Medics repair them, see medics.js.
const BLOW = [9, 14, 20];   // of light infantry, runner and heavy
const PAUSE = .75, REACH = 26;

export const initAssets = s => { s.assets = s.mission.assets.map(a => ({ ...a, full: a.hp, hit: -9 })); };
export const standing = s => s.assets.filter(a => a.hp > 0);
export const kept = s => s.assets.reduce((n, a) => n + a.hp, 0) / s.assets.reduce((n, a) => n + a.full, 0);
// What the squad protects is gone: the barrier or everything on the quay.
export const overrun = s => s.gate?.hp <= 0 || !!s.assets && !standing(s).length;

export const nearest = (s, x) => standing(s).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || null;

export function strike(s, a, damage) {
  a.hp = Math.max(0, a.hp - damage);
  a.hit = s.t;
}

// Raiders leave the squad alone and go for the nearest thing. When it falls they
// look for the next one, and without any left they fight like the others.
export function raid(s, f, dt, flash) {
  if (f.raid.hp <= 0) f.raid = nearest(s, f.x);
  const a = f.raid;
  if (!a) return false;
  f.stand ??= (f.phase * 7 % 2 - 1) * a.half;
  const dx = a.x + f.stand - f.x, dy = a.y - f.y, d = Math.hypot(dx, dy);
  if (d > REACH) {
    const step = Math.min(1, f.v * 1.25 * dt / d);
    f.x += dx * step;
    f.y += dy * step;
  } else if ((f.cd -= dt) <= 0) {
    f.cd = PAUSE;
    strike(s, a, BLOW[f.k]);
    flash(f.x + dx * .5, f.y - 14, 22, '#ffb03a');
  }
  return true;
}
