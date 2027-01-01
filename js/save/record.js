import { twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';

// What the saved game tells about the rounds played so far, see progress.js.
const sum = list => list.reduce((a, b) => a + b, 0);
const lots = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const defeats = n => lots(n, 'Niederlage', 'Niederlagen');
export function record({ runs, wins, time }) {
  const rounds = sum(runs), won = sum(wins);
  return { rounds, won, lost: rounds - won, time: time < 3600 ? Math.floor(time / 60) + ' min' : Math.floor(time / 3600) + ' h ' + twoDigits(Math.floor(time / 60) % 60) + ' min' };
}
// One line for the feedback: which missions took more than one try.
export function played(progress) {
  const { rounds, won, lost, time } = record(progress);
  if (!rounds) return 'noch nichts gezählt';
  const hard = progress.runs.map((n, i) => n - progress.wins[i] ? twoDigits(i + 1) + ' × ' + (n - progress.wins[i]) : '').filter(Boolean);
  return [lots(rounds, 'Runde', 'Runden'), lots(won, 'Sieg', 'Siege'), defeats(lost), time].join(', ') + (hard.length ? '. Niederlagen je Mission: ' + hard.join(', ') : '');
}
export const missionRecord = ({ runs, wins, tries, goals }, i) => [
  lots(runs[i], 'Runde', 'Runden'),
  defeats(runs[i] - wins[i]),
  tries[i] ? 'geschafft im ' + tries[i] + '. Versuch' : goals[i] ? '' : 'noch offen'
].filter(Boolean).join(' · ');
export const counted = ({ runs }) => missions.map((m, i) => i).filter(i => runs[i]);
