import { clamp } from '../core/math.js';

// Everything here follows simulation time. Cosmetic motion must never affect
// target selection, hitboxes, replays or the random number stream.
export function recoil(t, shotAt) {
  const age = t - shotAt;
  return age >= 0 && age < .17 ? (1 - age / .17) ** 2 : 0;
}

export function approach(s) {
  const v = s.age < 0 ? -s.age * s.speed / 2 : Math.max(0, s.age - 4);
  return { x: s.pad + (s.pad > 225 ? 340 : -340) * v, y: 398 - (s.front?.rise||0) - 130 * v };
}

export function createMotion() {
  const tracks = new WeakMap();
  // During an advance the map moves under the enemies. Measure their steps on
  // the ground. The squad keeps its place on screen and uses the march instead.
  return Object.assign(pose, { scroll: 0 });
  function pose(a, t, red) {
    const y = red ? a.y - pose.scroll : a.y;
    let m = tracks.get(a);
    if (!m) {
      m = { x: a.x, y, t, phase: a.phase ?? a.x * .047, readyAt: t, moving: false, facing: a.x > 225 };
      tracks.set(a, m);
    }
    const dt = t - m.t;
    if (dt > 0) {
      const travel = Math.hypot(a.x - m.x, y - m.y, a.marching ? 49*dt : 0);
      const running = !a.station && travel > dt * 10;
      if (running) m.readyAt = t + (a.settling ?? 0);
      m.moving = running;
      // Cap the gait at a sprint when the player drags across the screen.
      if (m.moving) m.phase += clamp(travel / 7, dt * 5, dt * 12) * (a.stride ?? (1 + .14 * Math.sin(a.phase ?? 0)));
      m.x = a.x;
      m.y = y;
      m.t = t;
    }
    const sinceShot = t - a.shotAt;
    const dx = (a.aim?.x ?? (sinceShot < .7 ? a.shotTargetX : undefined)) - a.x;
    if (Math.abs(dx) > 16) m.facing = dx < 0;
    const sheltered = a.routeBank && a.hold > 0 && Math.abs(a.y - a.routeBank[2] + 20) < .01;
    const p = a.phase ?? 0;
    // Mix standing and kneeling volleys even during continuous automatic fire.
    const brace = red || a.id == null || Math.sin(p + t * (.66 + .11 * Math.cos(p))) > -.36;
    const kneeling = !m.moving && t >= m.readyAt && (a.treating || brace) &&
      (a.treating || a.aim || sheltered || sinceShot < .64 + .21 * Math.sin(p));
    const breath = Math.sin(t * (2.25 + .48 * Math.cos(p)) + p);
    m.lean = m.moving ? clamp((a.drive || 0) * .00017, -.08, .08) + .04 * Math.sin(m.phase * Math.PI / 2)
      : .018 * breath;
    m.bob = m.moving ? -1.65 * Math.abs(Math.sin(m.phase * Math.PI / 2)) : -.45 * breath;
    m.flip = m.facing;
    m.pose = 'idle';
    m.height = 1;
    m.kick = recoil(t, a.shotAt);
    m.flash = sinceShot >= 0 && sinceShot < .079;
    m.impact = clamp(1 - (t - (a.hit ?? -1)) / .18, 0, 1);
    // Brought to a halt: the figure leans back for as long as it lasts.
    if (m.impact > 0 || a.held > t) {
      m.pose = 'hit';
      m.height = .94;
    } else if (kneeling) {
      m.pose = 'kneel';
      m.height = .72;
    } else if (m.moving) {
      const frame = Math.floor(m.phase) % 4;
      m.pose = frame % 2 ? 'pass' : 'run';
      m.height = frame % 2 ? .99 : .95;
      m.flip = (frame === 1 || frame === 2) !== m.facing;
    }
    m.direction = red ? 1 : -1;
    return m;
  }
}
