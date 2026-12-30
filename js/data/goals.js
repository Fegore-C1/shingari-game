import { seats } from './units.js';

// The three stars of a mission. The first one is always the order itself.
// Pure functions of the finished round, used by briefing, report and saving.
// Health of everything on the quay that has to be kept.
const kept = s => s.assets.reduce((n, a) => n + a.hp, 0) / s.assets.reduce((n, a) => n + a.full, 0);
const alive = s => s.army.reduce((n, a) => n + seats[a.sani ? 3 : a.k], 0);
const criteria = {
  loss: { text: n => n > 1 ? `Höchstens ${n} Verluste` : n ? 'Höchstens ein Verlust' : 'Keine Verluste', met: (s, n) => s.loss <= n, value: s => s.loss },
  time: { text: n => `In ${n} Sekunden`, met: (s, n) => s.t <= n, value: s => Math.ceil(s.t) + ' s' },
  // Seconds with an enemy on the way of the evacuation, right in front of the troops.
  flow: { text: n => `Weg höchstens ${n} s versperrt`, met: (s, n) => s.blocked <= n, value: s => Math.ceil(s.blocked) + ' s' },
  gate: { text: n => `Sperre mit mindestens ${n} %`, met: (s, n) => 100 * s.gate.hp >= n * s.gate.full, value: s => Math.ceil(100 * s.gate.hp / s.gate.full) + ' %' },
  power: { text: n => `Energie mit mindestens ${n} %`, met: (s, n) => criteria.gate.met(s, n), value: s => criteria.gate.value(s) },
  // By seats, so a Colossus counts as much as ten rangers. Reinforcements count as sent.
  kept: { text: n => `${n} % der Truppe zurückbringen`, met: (s, n) => 100 * alive(s) >= n * s.sent, value: s => Math.floor(100 * alive(s) / s.sent) + ' %' },
  boats: { text: n => `${n} Boote vor der Landung versenkt`, met: (s, n) => s.fleet.early >= n, value: s => s.fleet.early + ' von ' + s.fleet.sent },
  base: { text: n => `Basis mit mindestens ${n} %`, met: (s, n) => 100 * s.base.hp >= n * s.base.full, value: s => Math.ceil(100 * s.base.hp / s.base.full) + ' %' },
  escaped: { text: n => `Höchstens ${n} Gegner entkommen`, met: (s, n) => s.escaped <= n, value: s => s.escaped },
  units: { text: () => 'Beide Aggregate stehen noch', met: s => s.assets.every(a => a.hp > 0), value: s => s.assets.filter(a => a.hp > 0).length + ' von ' + s.assets.length },
  works: { text: n => `Aggregate zusammen mit mindestens ${n} %`, met: (s, n) => 100 * kept(s) >= n, value: s => Math.floor(100 * kept(s)) + ' %' },
  harbour: { text: n => `Hafen mit mindestens ${n} %`, met: (s, n) => criteria.works.met(s, n), value: s => criteria.works.value(s) },
  ferry: { text: n => `Fähre mit mindestens ${n} %`, met: (s, n) => criteria.works.met(s, n), value: s => criteria.works.value(s) },
  escorts: { text: n => `${n} Begleitboote versenkt`, met: (s, n) => s.fleet.down.gunboat >= n, value: s => s.fleet.down.gunboat },
  posts: { text: n => `${n} Stellungen ausgeschaltet`, met: (s, n) => s.cleared >= n, value: s => s.cleared },
  calls: { text: n => n ? 'Höchstens ein Nachschubflug' : 'Ohne Nachschub', met: (s, n) => 2 - s.calls <= n, value: s => 2 - s.calls }
};
export const goalText = ([kind, n]) => criteria[kind].text(n);

// One entry per star: text, reached value and whether it counts.
export function rate(s, order = '') {
  const won = s.result === 'win';
  return [{ text: 'Auftrag erfüllt', met: won, value: order },
    ...s.mission.stars.map(([kind, n]) => ({ text: criteria[kind].text(n), met: criteria[kind].met(s, n), value: criteria[kind].value(s) }))];
}
