import { boats, order } from '../data/boats.js';
import { nearest } from './assets.js';
import { clamp } from '../core/math.js';

// Landing craft. A boat runs to its berth, lays on, lets its soldiers off one by
// one and leaves. Whoever is still aboard when it sinks never comes ashore. While
// it is afloat it stands among the enemies, so every weapon finds it by the rules
// of combat.js. "boats" of a mission holds the edge of the quay, the berths as
// [x, x at the horizon, edge, edge for a barge], and the plan of the arrivals:
// [second, boats]. A berth needs 19 to 21 seconds from one boat to the next, or
// they would meet on the way. marches: attackers on foot along the quay, [second,
// side, kinds]. raid: share of the soldiers who go for the assets, vest: how much
// more those who come this way stand than usual.
//
// hatch: berth of the craft that come out of a ship, see cruiser.js.
// phase: approach, dock, unload, retreat, sunk, and guard for an escort. y is the
// middle, "bow" the lowest point. early: landing craft sunk before the first
// soldier was ashore, down: sunk boats by kind, landed: soldiers ashore.
const FAR = -40;          // where they come into sight and leave
const BRAKE = 80;         // way over which a boat slows down
const LIP = 4;            // so far the bow reaches over the edge
const GONE = 3.4;         // seconds a sinking boat stays in the picture

export function initFleet(s) {
  s.fleet = { list: [], next: 0, march: 0, sent: 0, early: 0, down: { craft: 0, barge: 0, gunboat: 0 }, landed: 0, docked: false, fired: false };
  s.focus = null;
}
// How far down the water reaches at a place, the bays of a berth included.
export const shoreline = (s, x) => Math.max(s.mission.boats.edge, ...s.mission.boats.berths.map(([at, , edge = 0]) => Math.abs(at - x) < 34 ? edge : 0));
const vest = (s, kind) => boats[kind].vest * (s.mission.boats.vest ?? 1);
const size = (s, bow) => .58 + .42 * bow / s.mission.boats.edge;
function place(s, f) {
  const way = Math.max(40, f.goal - 94 - f.far), u = clamp((f.bow - f.far) / way, 0, 1), ease = u * u * (3 - 2 * u);
  f.x = f.start + (f.berth - f.start) * ease + f.drift;
  f.base = f.x;
  f.turn = (f.start - f.berth) * 6 * u * (1 - u) / way;
  f.scale = size(s, f.bow);
  f.y = f.bow - f.long * f.scale / 2;
}

// "chief": health of a captain who comes along. "hatch": place of the door when
// the boat comes out of a ship and not over the horizon.
export function launch(s, entry, chief = 0, hatch = null) {
  const [berth, kind] = order(entry), { hp, speed, wide, long, cargo, line } = boats[kind], { edge, berths } = s.mission.boats;
  const [x, from = 225 + (x - 225) * .5, shore = edge, tight = shore] = berths[berth];
  const start = hatch?.x ?? from, far = hatch?.y ?? FAR;
  const f = {
    boat: kind, k: 2, role: '', phase: 'approach', hp, full: hp, v: speed, wide, long, cargo: chief ? [...cargo, 'captain'] : [...cargo], chief,
    bow: far, far, hatch: !!hatch, goal: line ?? (kind === 'barge' ? tight : shore) + LIP, shore, berth: x, start, x, y: 0, born: s.t, since: s.t, garrison: true, sway: berth * 1.7, cd: 0, drift: 0
  };
  place(s, f);
  s.fleet.sent++;
  s.fleet.list.push(f);
  s.foes.push(f);
}

// One soldier steps onto the quay. The first two look for cover, the captain of
// the last run is the last to leave.
function disembark(s, f, force) {
  const kind = f.cargo.shift(), ashore = f.cargo.length, spread = boats[f.boat].wide > 90 ? 15 : 9;
  const changes = { x: f.berth + (ashore % 2 ? spread : -spread), y: f.shore + 9, base: f.berth, side: f.berth < 225 ? -1 : 1, routeBank: null, cd: .35, landed: s.t };
  if (kind === 'captain') force.captain('ANFÜHRER', f.chief, changes);
  else {
    const bank = s.mission.cover.find(b => Math.abs((b[0] + b[1]) / 2 - f.berth) < 60 && !s.foes.some(u => u.hp > 0 && u.routeBank === b));
    const u = force.muster(kind, { ...changes, routeBank: kind === 'light' && bank || null });
    u.hp = u.full = u.hp * vest(s, f.boat);
    // The pattern is the same for every boat, so nobody has to guess.
    if (s.assets && (ashore + 1) % 4 < 4 * (s.mission.boats.raid ?? .5)) u.raid = nearest(s, u.x);
  }
  s.fleet.landed++;
}

const steps = {
  approach(s, f, dt, tell) {
    const { goal } = f, rest = goal - f.bow;
    f.bow = Math.min(goal, f.bow + f.v * clamp(rest / BRAKE, .3, 1) * dt);
    if (f.bow < goal) return;
    f.phase = boats[f.boat].line ? 'guard' : 'dock';
    f.since = s.t;
    if (f.phase === 'guard') return;
    if (!s.fleet.docked) tell('Boot legt an · versenken, bevor die Rampe fällt', 2.2);
    s.fleet.docked = true;
  },
  dock(s, f) {
    if (s.t - f.since < boats[f.boat].dock) return;
    f.phase = 'unload';
    f.since = s.t;
    f.next = s.t;
  },
  unload(s, f, dt, tell, force) {
    if (s.t < f.next) return;
    f.next = s.t + boats[f.boat].pace;
    if (f.cargo.length) return disembark(s, f, force);
    f.phase = 'retreat';
    f.since = s.t;
    if (s.focus === f) s.focus = null;
  },
  // An escort stays out of reach of the quay, moves from side to side and marks
  // the place of the squad like a tank does. Sunk in time, it never fires.
  guard(s, f, dt, tell) {
    const { stay, salvo } = boats[f.boat];
    f.drift = 18 * Math.sin((s.t - f.since) * .55);
    f.cd -= dt;
    if (s.t - f.since > stay && !s.strikes.list.some(z => z.source === f)) {
      f.phase = 'retreat';
      f.since = s.t;
      if (s.focus === f) s.focus = null;
      return;
    }
    if (f.cd > 0 || s.strikes.list.length) return;
    const at = clamp(s.x, 62, 388);
    s.strikes.list.push({ x: at, half: salvo.half, wait: salvo.wait, at: s.t + salvo.wait, aimed: true, source: f, damage: salvo.damage, harm: 'boat' });
    f.cd = salvo.wait + salvo.pause;
    if (!s.fleet.fired) tell('Begleitboot feuert · Markierung verlassen', 2);
    s.fleet.fired = true;
  },
  retreat(s, f, dt) {
    f.bow -= f.v * clamp(s.t - f.since, .2, 2) * dt;
  }
};

export function updateFleet(s, dt, force, tell, flash) {
  const fleet = s.fleet, next = s.mission.boats.waves[fleet.next];
  if (next && s.t >= next[0] && !(s.boss?.hp <= 0)) {
    fleet.next++;
    for (const entry of next[1]) launch(s, entry);
  }
  const march = s.mission.boats.marches?.[fleet.march];
  if (march && s.t >= march[0]) {
    fleet.march++;
    march[2].forEach((kind, i) => {
      const x = march[1] < 0 ? 4 - 16 * i : 446 + 16 * i, u = force.muster(kind, { x, base: x, y: s.mission.boats.edge + 46 + 12 * (i % 3), side: march[1], routeBank: null, landed: s.t });
      u.hp = u.full = u.hp * vest(s, 'craft');
      if (s.assets) u.raid = nearest(s, x);
    });
    tell(march[1] < 0 ? 'Trupp von links am Kai' : 'Trupp von rechts am Kai', 2);
  }
  for (const f of fleet.list) if (f.phase !== 'sunk') {
    if (f.hp <= 0) {
      fleet.down[f.boat]++;
      if (!boats[f.boat].line && ['approach', 'dock'].includes(f.phase)) fleet.early++;
      if (s.focus === f) s.focus = null;
      tell(f.cargo.length ? 'Boot versenkt · ' + f.cargo.length + ' Gegner weniger' : boats[f.boat].name + ' versenkt', 1.8);
      flash(f.x, f.y, 62, '#ff9a3c');
      f.phase = 'sunk';
      f.since = s.t;
      continue;
    }
    steps[f.phase](s, f, dt, tell, force);
    place(s, f);
  }
  fleet.list = fleet.list.filter(f => f.phase === 'sunk' ? s.t - f.since < GONE : f.phase !== 'retreat' || f.bow > f.far);
}

// Its own business ends, but it is no target any more once it is empty.
export const afloat = f => f.hp > 0 && f.phase !== 'retreat';
export const gone = (s, f) => !s.fleet.list.includes(f);
// Distance from a place to the hull, 0 inside. Boats are long, not round.
export function reach(f, x, y) {
  const dx = Math.max(0, Math.abs(x - f.x) - f.wide * .42 * f.scale), dy = Math.max(0, Math.abs(y - f.y) - f.long * .46 * f.scale);
  return Math.hypot(dx, dy);
}

// A tap on a boat sends the fire there first, the same tap again lifts the order.
export const boatAt = (s, { x, y }) => s.fleet?.list.filter(f => afloat(f) && reach(f, x, y) < 16).sort((a, b) => reach(a, x, y) - reach(b, x, y))[0];
export function focusBoat(s, f, tell) {
  if (!f || s.result) return;
  s.focus = s.focus === f ? null : f;
  tell(s.focus ? 'Feuer auf dieses Boot' : 'Feuer frei auf alles', 1.4);
}
