import { clamp } from '../core/math.js';
import { afloat, reach } from './boats.js';
import { weight } from './force.js';
import { hurt, fall, guests } from './harm.js';
import { exposure } from './skills.js';
import { shut, wound } from './siege.js';

// A blast in the middle of a dense group reaches all of it.
const CROWDED = 1.6;

export function createCombat(s) {
  const banks = s.mission.cover;
  // How well a weapon works on an enemy, with the ability of the commander.
  // The own combat helicopter hunts the one of the enemy. Without "arm" the shot
  // comes from a support or a guest.
  const armOf = a => a.air || a.turret || a.guest ? null : a.k;
  const factor = (arm, f, air) => weight(arm, f) * (air && f.air ? 2 : 1) * exposure(s, f, arm != null);
  function fire(a, b, p, speed, type, r = 0) {
    a.shotAt = s.t;
    a.shotTargetX = b.x;
    a.shotTargetY = b.y;
    if (a.turret) {
      s.gunShotAt = s.t;
      s.gunTarget = { x: b.x, y: b.y };
    }
    if (a.air) s.airShotAt = s.t;
    speed *= 1.2;
    // Shots at a machine go for the marked weapon.
    const part = b.modules?.[s.mark] && s.mark, aim = part ? b.modules[part] : b;
    const x = a.x,
      y = a.y - 16,
      dx = aim.x - x,
      dy = aim.y - 16 - y,
      d = Math.hypot(dx, dy) || 1;
    s.bullets.push({
      air: a.air,
      z: a.z || 0,
      vz: ((b.z || 0) - (a.z || 0)) * speed / d,
      x,
      y,
      vx: dx * speed / d,
      vy: dy * speed / d,
      p,
      type,
      r,
      ttl: 3,
      arm: armOf(a),
      start: a.air ? undefined : x,
      from: a.mg ? 'mg' : a.station ? 'sniper' : 'rifle',
      seen: [],
      part,
      goal: b
    });
  }
  function flash(x, y, r, col) {
    s.fx.push({
      x,
      y,
      r,
      col,
      life: .22
    });
  }
  function blocked(x, y, X, Y) {
    for (let [l, r, h] of banks) if (y < h != Y < h) {
      let mid = x + (X - x) * (h - y) / (Y - y);
      if (mid >= l && mid <= r) return true;
    }
    return false;
  }
  function exposed(f) {
    return !f.station || f.mg || f.peek > .62;
  }

  // Keep target priority stable without allocating a filtered list for each shot.
  function targetFor(a) {
    // A marked weapon comes first, unless someone stands right in front.
    if (s.mark && s.boss.hp > 0 && !s.foes.some(f => f.y > 430 && f !== s.boss && f.hp > 0 && f.reserved < f.hp)) return s.boss;
    // So does a boat the player has tapped. Heavy guns fire at boats anyway.
    const boat = s.fleet && (s.focus || a.k === 2 && !a.guest && s.foes.find(f => f.boat && afloat(f) && f.reserved < f.hp));
    if (boat && boat.reserved < boat.hp && !s.foes.some(f => f.y > 430 && f.hp > 0 && f.reserved < f.hp) && (a.air || !blocked(a.x, a.y - 16, boat.x, boat.y - 16))) return boat;
    // Heavy guns use the moments in which nothing protects the machine.
    const held = s.boss && !a.air && shut(s, s.boss, a.x);
    if (a.k === 2 && s.boss?.hp > 0 && !held) return s.boss;
    let first, open, aiming, post, scout, last;
    for (const f of s.foes) {
      if (f.hp <= 0 || f.boat && !afloat(f)) continue;
      // Nobody wastes a shot on a shield while there is something else to hit.
      if (held && f === s.boss && f.screen) {
        last = f;
        continue;
      }
      if (!a.air && (f.station ? !exposed(f) : f.low || blocked(a.x, a.y - 16, f.x, f.y - 16))) continue;
      first ??= f;
      if (a.air && f.low) scout ??= f;
      if (f.reserved >= f.hp) continue;
      open ??= f;
      if (f.station) {
        post ??= f;
        if (f.aim) aiming ??= f;
        if (a.air || aiming) break;
      }
    }
    return a.air && (post || scout) || aiming || open || first || last;
  }
  function shot(a, power, r = 0) {
    const b = targetFor(a);
    if (!b) return false;
    b.reserved += power * factor(armOf(a), b, a.air);
    fire(a, b, power, a.k === 2 ? 540 : 910, a.k === 1 ? 'pierce' : 'ally', b.dense ? r * CROWDED : r);
    return true;
  }
  function prepareTargets() {
    for (let f of s.foes) f.reserved = 0;
    for (let b of s.bullets) if (b.goal.hp) b.goal.reserved += b.p * factor(b.arm, b.goal, b.air);
    s.foes.sort((a, b) => b.y - a.y);
  }
  function project(dt) {
    let A = s.army;
    s.bullets = s.bullets.filter(b => {
      let ox = b.x,
        oy = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = clamp(b.z + b.vz * dt, 0, 120);
      if ((b.ttl -= dt) < 0 || b.y < 45 || b.y > 750 || b.x < 0 || b.x > 450) return false;
      if (b.z < 17 && !b.air && blocked(ox, oy + b.z - b.vz * dt, b.x, b.y + b.z)) {
        flash(b.x, b.y, 10, '#ffc177');
        return false;
      }
      const hit = (u, radius) => {
        const dx = u.x - b.x,
          dy = u.y - 16 - b.y,
          dz = (u.z || 0) - b.z;
        return dx * dx + dy * dy + dz * dz < radius * radius;
      };
      if (b.type == 'enemy') {
        let a = A.find(u => hit(u, u.k == 2 ? 26 : 17)) || guests(s).find(u => hit(u, u.k === 2 ? 26 : 17));
        if (!a) return true;
        hurt(s, a, b.p, b.from);
        flash(b.x, b.y, 17, '#ff5533');
        if (a.hp <= 0) fall(s, a);
        return false;
      }
      // A machine is wide and grows as it comes closer.
      const touches = u => {
        const m = u.modules[b.part];
        return m?.hp > 0 ? hit(m, 24) : hit(u, 46 * u.scale + 6);
      };
      let f = s.foes.find(u => u.hp > 0 && (!u.low || b.air) && !b.seen.includes(u) && (u.modules ? touches(u) : u.boat ? afloat(u) && reach(u, b.x, b.y) < 4 : hit(u, u.tank ? 29 : u.elite || u.air ? 26 : 16)));
      if (!f) return true;
      if (!exposed(f) && !b.air) {
        flash(b.x, b.y, 6, '#ffd891');
        return false;
      }
      const w = factor(b.arm, f, b.air);
      if (f.role === 'shield' && f.shield > 0) {
        let take = Math.min(f.shield, b.p * w);
        f.shield -= take;
        b.p -= take / w;
      }
      if (b.p > 0) f.hit = s.t;
      if (f.modules) wound(s, f, b.p * w, b.part, b.start);
      else f.hp -= b.p * w * (f.mg && !f.air && !b.air && !f.shotAt ? .25 : 1);
      flash(b.x, b.y, b.r || 9, b.r ? '#ffc270' : '#80fafa');
      if (b.r) for (let u of s.foes) if ((b.air || !u.low && !blocked(b.x, b.y, u.x, u.y - 16)) && u !== f && (u.boat ? afloat(u) && reach(u, b.x, b.y) < b.r : hit(u, b.r)) && (b.air || exposed(u))) {
        if (b.p > 0) u.hit = s.t;
        if (u.modules) wound(s, u, b.p * .7 * factor(b.arm, u), undefined, b.start);
        else u.hp -= b.p * .7 * factor(b.arm, u);
      }
      if (b.type == 'pierce' && !b.seen.length && !f.station) {
        b.seen.push(f);
        b.p *= .55;
        return true;
      }
      return false;
    });
  }
  return {
    fire,
    flash,
    blocked,
    shot,
    targetFor,
    prepareTargets,
    project
  };
}
