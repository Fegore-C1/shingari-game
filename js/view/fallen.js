// The simulation removes a defeated unit at once. Keep a short trace of it on
// the ground. Reads the round only, so replays and hit detection are untouched.
const LIFE = 1.15, DROP = .3, LIMIT = 16;
const ease = u => u * u * (3 - 2 * u);

export function createFallen() {
  let round = null, before = new Map(), bodies = [];
  function note(u, s, red) {
    const last = before.get(u) || { side: 1 };
    last.x = u.x;
    last.y = u.y;
    last.red = red;
    if (u.shotTargetX != null && Math.abs(u.shotTargetX - u.x) > 6) last.side = u.shotTargetX > u.x ? -1 : 1;
    last.seen = s.t;
    before.set(u, last);
  }
  // Returns units that fell since the previous picture.
  function track(s) {
    if (round !== s) {
      round = s;
      before = new Map();
      bodies = [];
    }
    const lost = [], scroll = s.front?.scroll || 0;
    for (const u of s.foes) note(u, s, true);
    for (const u of s.army) note(u, s, false);
    for (const u of s.medics?.list || []) note(u, s, false);
    for (const [u, last] of before) {
      if (last.seen === s.t) continue;
      before.delete(u);
      if (u.hp > 0 || u.deck?.y > 560) continue;
      const body = { u, red: last.red, x: last.x, ground: last.y - scroll, side: last.side, t: s.t };
      lost.push(body);
      if (last.red ? u.station || u.boss || u.tank || u.boat : u.k === 2) continue;
      if (bodies.length === LIMIT) bodies.shift();
      bodies.push(body);
    }
    bodies = bodies.filter(b => s.t - b.t < LIFE && s.t >= b.t);
    return lost;
  }
  // Angle, height and opacity of a body at the current time.
  function shape(b, t) {
    const age = t - b.t, u = ease(Math.min(1, age / DROP));
    return { angle: b.side * 1.38 * u, squeeze: 1 - .24 * u, alpha: Math.min(1, (LIFE - age) / .5), landing: age > .22 && age < .5 ? (age - .22) / .28 : 0 };
  }
  return { track, shape, get bodies() { return bodies; } };
}
