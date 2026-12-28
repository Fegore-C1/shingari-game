import { effect, kindOf } from '../data/forces.js';
import { gunship, tank } from './vehicles.js';

// Composition of the enemy. missions.js gives the mix.
const makeup = { light: [0, ''], runner: [1, ''], heavy: [2, ''], scout: [0, 'scout'], shield: [0, 'shield'], medic: [0, 'medic'] };
const tough = ['heavy', 'shield', 'medic'];
const RAMP = 15;     // seconds until armour comes in full number
const SPACING = 23;  // room between the members of a dense group
const CROWD = 24;    // more attackers wait until some have fallen
const GROUP_HP = 34; // they wear vests: many small hits or one blast

export const weight = (arm, f) => arm == null ? 1 : effect[kindOf(f)][arm];

export function createForce(s, { spawn, random }) {
  const { mission } = s, { mix, pack, size = 1 } = mission.force;
  function draw() {
    const list = Object.entries(mix).map(([kind, n]) => [kind, tough.includes(kind) ? n * Math.min(1, .15 + s.t / RAMP) : n]);
    let q = random() * list.reduce((a, [, n]) => a + n, 0);
    for (const [kind, n] of list) if ((q -= n) < 0) return kind;
    return list[0][0];
  }
  function muster(kind = draw(), changes) {
    const [k, role] = makeup[kind];
    spawn(k, false, role);
    const f = s.foes.at(-1);
    if (role === 'shield') f.shield = 60;
    if (s.convoy && !role && random() < 0.45) f.raid = true;
    return Object.assign(f, changes);
  }
  // Members of a dense group walk in two rows and leave the cover alone.
  function group(count, kinds) {
    const lane = mission.origin + (random() - .5) * 70;
    for (let i = 0; i < count; i++) {
      const x = lane + ((i >> 1) - (count - 1) / 4) * SPACING;
      const f = muster(kinds?.[i % kinds.length]);
      if (f.role !== 'scout') Object.assign(f, { x, base: x, y: f.y - (i % 2) * 21, routeBank: null, v: 44 });
      if (f.k === 0) f.hp = f.full = GROUP_HP;
    }
  }
  // A captain leads the last attack of some missions.
  function captain(title, hp, changes) {
    spawn(2, true);
    return Object.assign(s.foes.at(-1), { title, hp, full: hp, captain: true }, changes);
  }
  function wave(n) {
    if (s.foes.filter(f => !f.station).length >= CROWD) return;
    const count = Math.max(1, Math.round(n * size + random() - .5));
    if (pack && random() < pack) group(count + 2);
    else for (let i = 0; i < count; i++) muster();
  }
  const roll = changes => {
    const f = tank({ x: mission.origin, y: mission.spawnY - 20, ...changes });
    s.foes.push(f);
    return f;
  };
  const swoop = (side = random() < .5 ? -1 : 1) => { s.foes.push(gunship({ side })); };
  // Vehicles of the plan: [kind, second], during an advance [kind, distance].
  function arrivals(tell) {
    const next = mission.vehicles?.[s.arrived];
    if (!next || (s.front ? s.front.distance : s.t) < next[1]) return;
    s.arrived++;
    if (next[0] === 'tank') roll();
    else swoop();
    tell(next[0] === 'tank' ? 'Kampfpanzer · Markierung verlassen' : 'Kampfhelikopter · Salve ausweichen', 2.4);
  }
  return { muster, group, captain, wave, tank: roll, gunship: swoop, arrivals };
}
