import { checkpoint } from './assault.js';
import { launch } from './boats.js';

// The last phase of a mission, one kind for each type of order. missions.js names
// the kind and its numbers. Bosses have phases of their own, see siege.js.
const storm = {
  // Defence: the attackers throw in everything during the last seconds.
  begins: s => s.t >= s.mission.target - s.finale.lead,
  start(s, force) {
    if (s.finale.tank) force.tank({ hp: s.finale.hp });
    else force.captain('STURMFÜHRER', s.finale.hp);
    force.group(4, ['light']);
  },
  message: 'Letzter Ansturm · Linie halten',
  every: 2.6,
  wave: (s, force, n) => force.group(4, n % 2 ? ['light', 'light', 'heavy'] : ['runner', 'light'])
};
const captain = {
  // Clearing a way: the last group is led by a captain, who has to fall.
  begins: s => s.kills >= s.mission.target - s.finale.lead,
  start(s, force) {
    s.finale.captain = force.captain('ANFÜHRER', s.finale.hp);
    force.group(4, ['shield', 'light']);
  },
  message: 'Anführer mit Leibwache · ausschalten',
  every: 4.5,
  wave: (s, force) => force.group(3, ['light', 'light', 'shield']),
  done: s => s.finale.captain.hp <= 0
};
const boot = {
  // Relays: the last one needs time to start, and everyone hears it.
  begins: s => s.relays * 25 >= s.mission.target,
  start: (s, force) => force.group(4, ['light', 'heavy']),
  message: 'Letztes Relais fährt hoch · halten',
  every: 2.4,
  wave: (s, force, n) => force.group(3, n % 2 ? ['runner'] : ['light', 'shield']),
  done: s => s.t >= s.finale.from + s.finale.hold
};
const ambush = {
  // Passage and barrier: nothing goes on until the ambush is broken.
  begins: s => s.travel >= s.mission.target * s.finale.share,
  start(s, force) {
    s.finale.halted = true;
    s.finale.group = [70, 105, 345, 380].map((x, i) => force.muster(i % 3 ? 'light' : 'heavy', { x, base: x, y: 215, role: '', routeBank: null }));
    s.finale.group.push(s.finale.tank ? force.tank({ x: 225, hp: s.finale.hp }) : force.captain('PLÜNDERER', s.finale.hp));
  },
  message: s => 'Hinterhalt · ' + s.finale.stop,
  update(s, tell) {
    if (!s.finale.halted || s.finale.group.some(f => f.hp > 0) && s.t < s.finale.from + s.finale.hold) return;
    s.finale.halted = false;
    tell('Hinterhalt geräumt · ' + s.finale.go, 2);
  }
};
const landing = {
  // Evacuation: the helicopter is an easy target until it is off the ground.
  begins: s => checkpoint(s)?.type === 'landing' && checkpoint(s).time > .2,
  start(s, force) {
    if (s.finale.gunship) force.gunship(1);
    flank(s, force, -1);
  },
  message: 'Heli im Anflug · Landeplatz halten',
  every: 1.3,
  wave: (s, force, n) => flank(s, force, n % 2 ? 1 : -1)
};
const flag = {
  // Conquest: the garrison wants its harbour back.
  begins: s => checkpoint(s)?.type === 'flag' && checkpoint(s).time > 5,
  start(s, force) {
    force.tank({ x: 225, y: 84, title: 'HAFENKOMMANDANT', hp: s.finale.hp });
    flank(s, force, 1);
  },
  message: 'Der Hafenkommandant greift an',
  every: 2.6,
  wave: (s, force, n) => flank(s, force, n % 2 ? 1 : -1)
};
const armada = {
  // Harbour: the last boats come together, one of them carries a captain.
  begins: s => s.t >= (s.finale.at ?? s.mission.target - s.finale.lead),
  start(s) {
    s.finale.berths.forEach((entry, i) => launch(s, entry, i ? 0 : s.finale.hp));
  },
  message: s => 'Letzter Anlauf · ' + ['', 'ein Boot', 'zwei Boote zugleich', 'drei Boote zugleich', 'vier Boote zugleich'][s.finale.berths.length]
};
const kinds = { storm, captain, boot, ambush, landing, flag, armada };

// Attack from one side during an advance, where the road ends.
// Riflemen stay at the edge and fire, the others run in.
function flank(s, force, side) {
  for (const [i, kind] of ['shield', 'heavy', 'light', 'heavy', 'runner'].entries()) {
    const x = 225 + side * (132 - 23 * i);
    force.muster(kind, { x, base: x, y: 116 + 9 * i, side, role: '', routeBank: null, low: false, cd: .3 + .2 * i, garrison: i < 2, ranged: i < 2 });
  }
}

export function initFinale(s) {
  s.finale = { ...s.mission.finale, from: null, waves: 0 };
}

export function updateFinale(s, force, tell) {
  const f = s.finale, kind = kinds[f.kind];
  if (!kind) return;
  if (f.from === null) {
    if (!kind.begins(s)) return;
    f.from = s.t;
    f.next = s.t + kind.every;
    kind.start(s, force);
    tell(typeof kind.message === 'function' ? kind.message(s) : kind.message, 2.6);
    return;
  }
  kind.update?.(s, tell);
  if (kind.wave && s.t >= f.next) {
    f.next = s.t + kind.every;
    kind.wave(s, force, f.waves++);
  }
}
// The order is fulfilled only after its last phase.
export const settled = s => !kinds[s.finale.kind]?.done || s.finale.from !== null && kinds[s.finale.kind].done(s);

// Text for the instruments while the last phase decides.
export function finaleText(s) {
  const f = s.finale;
  if (f.from === null) return '';
  if (f.kind === 'captain' && f.captain.hp > 0) return 'Anführer · ' + Math.ceil(100 * f.captain.hp / f.captain.full) + ' % LP';
  if (f.kind === 'boot') return 'Letztes Relais · noch ' + Math.max(0, Math.ceil(f.from + f.hold - s.t)) + ' s';
  if (f.halted) return 'Hinterhalt · noch ' + f.group.filter(u => u.hp > 0).length + ' Gegner';
  return '';
}
