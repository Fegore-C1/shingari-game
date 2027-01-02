import { text } from '../core/dom.js';
import { assists } from '../data/flak.js';
import { boosts, games, siege } from '../data/quick.js';
import { SITE } from '../data/site.js';
import { supports } from '../data/supports.js';
import { cargo, seats } from '../data/units.js';
import { gainOf, waveOf } from '../sim/stand.js';
import { flakIcons, icon, supportIcons } from './icons.js';
import { diagnose, flakHelp, help } from './report.js';
import { pass } from './share.js';

// Everything the quick games say: cards between the waves, pause, report and record.
const number = n => n.toLocaleString('de-DE');
const lots = (n, one, many) => number(n) + ' ' + (n === 1 ? one : many);

// What a round leaves behind, in the form of save/records.js.
export const resultOf = s => s.stand ? { points: s.stand.points, wave: s.stand.wave, kills: s.kills } : { points: s.rush.points, kills: s.kills, streak: s.rush.top, assist: s.assist };
const details = (game, { wave, kills, streak, assist }) => game === 'stand' ? 'Welle ' + wave : lots(kills, 'Abschuss', 'Abschüsse') + ', Serie ' + streak + ', Zielhilfe ' + assists[assist].name;
export const recordLine = (game, record) => record.points ? 'Rekord ' + number(record.points) + ' Punkte · ' + details(game, record) : 'Noch kein Rekord';

export async function boast(button, game, record) {
  const words = `Mein Rekord in Shingari, ${games[game].title}: ${number(record.points)} Punkte (${details(game, record)}). Schaffst du mehr?`;
  const answer = await pass({ title: 'Shingari', text: words, url: SITE });
  text(button, { shared: 'Geteilt', copied: 'Kopiert', refused: 'Nicht möglich' }[answer] ?? 'Rekord teilen');
}

// A card: its sort, what it brings, and what that means now.
function describe(card, s) {
  if (card.type === 'heal') return [supportIcons[3], 'Versorgung', '+' + 100 * siege.heal + ' % LP', 'für alle, die Truppe ist voll'];
  if (card.type === 'troops') {
    const { name, kind } = cargo[card.kind], taken = s.army.reduce((n, a) => n + seats[a.sani ? 3 : a.k], card.count * seats[kind]);
    return ['M12 3 5 6v6q0 6 7 9 7-3 7-9V6zM12 8v8m-4-4h8', 'Nachschub', card.count + ' ' + (card.count === 1 ? name.replace(/en$/, '') : name), 'sofort · dann ' + taken + ' von ' + siege.seats + ' Plätzen'];
  }
  if (card.type === 'support') {
    const { name, short = name } = supports[card.id];
    return [supportIcons[card.id], 'Unterstützung', short + ' +1', 'dann ' + (s.kit[card.id] + 1) + ' bereit'];
  }
  const { key, name } = boosts[card.boost], gain = Math.round(100 * gainOf(card, s));
  return [supportIcons[1], 'Verstärkung', `+${gain} % ${name}`, key === 'guard' ? 'weniger Schaden an der Truppe' : 'bis zum Ende der Runde'];
}
export function cardsPanel(s) {
  const { wave, offer } = s.stand, next = waveOf(wave + 1);
  return `<small>Welle ${wave} geschafft · wähle eine Karte</small>
  <div class="cards">${offer.map((card, i) => {
    const [path, sort, what, note] = describe(card, s);
    return `<button data-card="${i}" class="${card.type}">${icon(path)}<small>${sort}</small><b>${what}</b><span>${note}</span></button>`;
  }).join('')}</div>
  <p class="fine">Als Nächstes: <b>${next.name}</b>${next.heavy ? ' · schwerer Angriff, Fähigkeit wieder bereit' : ''}</p>`;
}

const ways = list => list.filter(Boolean).map(([step, label]) => `<button data-step="${step}">${label}</button>`).join('');
export const quickPause = s => `<small>Schnelles Spiel · ${s.mission.title}</small><h2>Pause</h2>
  <p>${s.stand ? s.mission.brief : 'Die Uhr steht. Treffer in Folge bringen mehr Punkte, mehr Gegner und neue Raketen.'}</p>${s.stand ? help(s) : flakHelp(s)}
  <button class="go" data-step="resume">Weiter</button><div class="pair">${ways([['again', 'Neu beginnen'], ['finish', 'Runde beenden']])}</div>`;

// One thing to try next time.
const tip = s => s.rush.top < 8 ? 'Nimm zuerst, was eine Warnung zeigt. Jeder Treffer auf die Basis beendet deine Serie.'
  : s.ammo.rocket + s.ammo.guided > 3 ? 'Du hattest noch Raketen an Bord. Nach fünf Treffern in Folge kommt die nächste, also gib sie aus.'
  : 'Lass das MG kurz ruhen, bevor es überhitzt. Zwei Sekunden Zwangspause kosten fast immer die Serie.';
export function quickReport(s, { before, fresh }, temporary = false) {
  const { points } = resultOf(s), [cause] = s.stand ? diagnose(s) : [];
  const facts = s.stand ? [[s.stand.wave, 'Welle'], [s.kills, 'Gegner']] : [[s.kills, 'Abschüsse'], [s.rush.top, 'Serie']];
  return `<small>Schnelles Spiel · ${s.mission.title}</small><h2>${fresh ? 'Neuer Rekord' : s.stand ? 'Welle ' + s.stand.wave : 'Zeit um'}</h2>
  <p><strong>${fresh ? before ? 'Bisher ' + number(before) + ' Punkte' : 'Dein erster Eintrag' : 'Rekord ' + number(before) + ' Punkte · es fehlten ' + number(before - points)}</strong></p>
  <div class="facts"><div><b>${number(points)}</b>Punkte</div>${facts.map(([n, name]) => `<div><b>${number(n)}</b>${name}</div>`).join('')}</div>
  ${cause ? `<div class="cause"><b>${cause.name} · ${cause.share} % des Schadens</b><p>${cause.advice}</p></div>` : s.rush ? `<p>${tip(s)}</p>` : ''}
  ${temporary ? '<p>Nur in dieser Sitzung gespeichert</p>' : ''}
  <button class="go" data-step="again">Noch einmal</button>
  <div class="pair">${ways([s.stand && ['squad', 'Formation'], ['share', 'Rekord teilen'], ['quick', 'Schnelles Spiel'], ['hub', 'Zentrale']])}</div>`;
}
