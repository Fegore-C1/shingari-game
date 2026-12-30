import { MORTAR, OVERDRIVE, supports, tasks } from '../data/supports.js';
import { clamp } from '../core/math.js';
import { afloat, reach } from './boats.js';
import { wound } from './siege.js';
import { exposure } from './skills.js';

// Support from outside: two kinds are chosen before the mission, each can be used
// once. Tasks during the mission earn further uses.
export const SHELL = Object.freeze({
  wait: 1.1,     // from the order to the impact
  reach: 64,     // radius of the area
  damage: 125,   // light infantry and armour fall, a captain is shaken
  post: 2.3,     // mounted guns and riflemen on towers cannot move away
  tank: 2,
  top: 96, gap: 58, // highest place on the field, distance to the own squad
  slack: 30         // so far beside it a tap still means the nearest good place
});

// Both are a choice here and no longer on board together, so they are closer.
export const SUPPORT_FIRE = { 0: 15, 2: 8.5 };

export function initKit(s, kit) {
  s.order = kit;
  s.kit = { [OVERDRIVE]: 1 };
  for (const i of kit) s.kit[i] = 1;
  s.shells = [];
  s.aiming = null;
  s.earned = 0;
  s.elites = s.tanks = 0;
}

// The use goes to the kind that has the fewest left, the first chosen one wins.
export function updateTasks(s, tell) {
  const list = s.mission.earn;
  if (s.earned >= list.length) return;
  const [kind, n] = list[s.earned];
  if (tasks[kind].value(s) < n) return;
  s.earned++;
  const [id] = Object.keys(s.kit).map(Number).filter(i => i !== OVERDRIVE).sort((a, b) => s.kit[a] - s.kit[b] || s.order.indexOf(a) - s.order.indexOf(b));
  s.kit[id]++;
  tell('Zwischenziel erreicht · ' + supports[id].name + ' +1', 2.6);
}

// Where a shell lands for a chosen place: on the field, never on the own squad.
// "valid" is false when that is somewhere else than the finger pointed at.
export function shellPlace(s, { x, y }) {
  const lowest = 571 - (s.front?.rise || 0) - SHELL.gap;
  const to = { x: clamp(x, 26, 424), y: clamp(y, Math.min(SHELL.top, lowest), lowest) };
  return { ...to, valid: Math.hypot(to.x - x, to.y - y) <= SHELL.slack };
}
// A place out of reach costs nothing, the mark turns red and one can aim again.
export function fireMortar(s, place, tell) {
  if (s.result || !(s.kit[MORTAR] > 0)) return false;
  const { valid, ...to } = shellPlace(s, place);
  if (!valid) {
    if (s.aiming) s.aiming = { ...to, valid };
    return false;
  }
  s.kit[MORTAR]--;
  s.aiming = null;
  s.shells.push({ ...to, at: s.t + SHELL.wait });
  tell('Mörser · Granate unterwegs', 1.2);
  return true;
}
export function updateShells(s, flash) {
  s.shells = s.shells.filter(z => {
    if (z.at > s.t) return true;
    flash(z.x, z.y, SHELL.reach + 22, '#8ffff0');
    for (const f of s.foes) {
      if (f.hp <= 0 || f.air || f.boat && !afloat(f)) continue;
      if ((f.boat ? reach(f, z.x, z.y) : Math.hypot(f.x - z.x, (f.y - z.y) * 1.15)) > SHELL.reach + (f.modules ? 60 * f.scale : f.tank ? 14 : 0)) continue;
      f.shield = 0;
      f.hit = s.t;
      const damage = SHELL.damage * exposure(s, f, false);
      if (f.modules) wound(s, f, damage * SHELL.tank, s.mark);
      else f.hp -= damage * (f.station ? SHELL.post : f.tank || f.boat ? SHELL.tank : 1);
    }
    return false;
  });
}
// The place with the most to hit. First suggestion while aiming.
export function bestPlace(s) {
  const worth = f => f.station || f.tank || f.boat ? 3 : f.captain || f.boss ? 2 : f.k === 2 ? 1.5 : 1;
  const list = s.foes.filter(f => f.hp > 0 && !f.air && f.y > 90 && (!f.boat || afloat(f)));
  let best = { x: s.x, y: 330 - (s.front?.rise || 0) * .6 }, most = 0;
  for (const c of list) {
    const sum = list.reduce((n, f) => n + (Math.hypot(f.x - c.x, (f.y - c.y) * 1.15) < SHELL.reach * .85 ? worth(f) : 0), 0);
    if (sum > most) [most, best] = [sum, { x: c.x, y: c.y }];
  }
  return { ...shellPlace(s, best), worth: most };
}
