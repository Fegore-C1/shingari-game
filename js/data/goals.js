import { seats } from './units.js';

// The three stars of a mission. The first one is always the order itself.
// Pure functions of the finished round, used by briefing, report and saving.
const number = new Intl.NumberFormat('de-DE');
const alive = s => s.army.reduce((n, a) => n + seats[a.sani ? 3 : a.k], 0);
const criteria = {
  loss: { text: n => n > 1 ? `Höchstens ${n} Verluste` : n ? 'Höchstens ein Verlust' : 'Keine Verluste', met: (s, n) => s.loss <= n, value: s => s.loss },
  time: { text: n => `In ${n} Sekunden`, met: (s, n) => s.t <= n, value: s => Math.ceil(s.t) + ' s' },
  saved: { text: n => number.format(n) + ' Menschen gerettet', met: (s, n) => s.saved >= n, value: s => number.format(Math.floor(s.saved)) },
  convoy: { text: n => `Konvoi mit mindestens ${n} % LP`, met: (s, n) => 100 * s.convoy.hp >= n * s.convoy.full, value: s => Math.floor(100 * Math.max(0, s.convoy.hp) / s.convoy.full) + ' %' },
  gate: { text: n => `Sperre mit mindestens ${n} %`, met: (s, n) => 100 * s.gate.hp >= n * s.gate.full, value: s => Math.ceil(100 * s.gate.hp / s.gate.full) + ' %' },
  power: { text: n => `Energie mit mindestens ${n} %`, met: (s, n) => criteria.gate.met(s, n), value: s => criteria.gate.value(s) },
  // By seats, so a Colossus counts as much as ten rangers. Reinforcements count as sent.
  kept: { text: n => `${n} % der Truppe zurückbringen`, met: (s, n) => 100 * alive(s) >= n * s.sent, value: s => Math.floor(100 * alive(s) / s.sent) + ' %' },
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
