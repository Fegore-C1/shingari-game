import { twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { levelsOf, regionOf } from '../data/world.js';
import { SPEAKER, calls } from '../data/radio.js';
import { answer } from '../data/forces.js';
import { rate } from '../data/goals.js';
import { pictures } from '../data/pictures.js';
import { MORTAR, supports, tasks } from '../data/supports.js';
import { officers } from '../data/units.js';
import { describe, skills } from '../data/skills.js';
import { overrun } from '../sim/assets.js';
import { MEDICS } from '../sim/medics.js';
import { objective, progress } from '../sim/objectives.js';
import { assists, weapons } from '../data/flak.js';
const GUN = 0, HELI = 2, MEDIC = 3;
// Only what this round has: its enemies, the supports on board, the commander.
export function help(s) {
  const { mission: m, order: kit } = s, { leader } = s.skill, vehicles = (m.vehicles || []).map(([kind]) => kind);
  const lines = [
    ['Steuern', 'Ziehe die Truppe mit dem Finger oder nutze die Pfeiltasten. Sie feuert automatisch. Verlasse markierte Flächen, bevor sie sich schließen.'],
    m.assault && ['Vorrücken', '„Vor“ antippen zum Vorrücken, erneut tippen zum Anhalten. Wechsle seitlich zu den markierten Zielen. Im Stand feuert die Truppe schneller.'],
    [skills[leader].name, `Tippe unten auf das Bild von ${officers[leader].name}, ${m.ability ?? 'einmal je Einsatz'}. ${describe(leader)}.`],
    ['Nachschub', `${s.stand ? 'Ein Flug je Runde' : 'Zwei Flüge je Mission'}: Ranger, Titanen oder ein Sani. ${s.stand ? 'Alles Weitere bringen die Karten.' : 'Dazwischen liegen 18 Sekunden.'} Du kannst weiterziehen und weiterfeuern.`],
    ['Overdrive', 'Immer dabei. +60 % Feuerrate für 8 Sekunden, lädt sich in 45 Sekunden wieder auf.'],
    kit.includes(MEDIC) && ['Sanitätstrupp', `Drei Sanitäter kommen zu Fuß, folgen dir ${MEDICS.stay} Sekunden lang und versorgen zuerst die am schwersten Verletzten. ${m.ward ? 'Was ihr schützt, reparieren sie auch. ' : ''}Sie können getroffen werden. Ein neuer Trupp kommt erst, wenn der alte weg ist.`],
    kit.includes(GUN) && ['Geschütz', 'Steht 16 Sekunden dort, wo du es rufst. Stark gegen alles, was nah herankommt.'],
    kit.includes(HELI) && ['Kampfheli', 'Greift 12 Sekunden lang von selbst an. Er trifft auch Schützen hinter ihrer Brüstung und andere Helikopter.'],
    kit.includes(MORTAR) && ['Mörser', 'Knopf antippen und das Ziel antippen, oder vom Knopf aufs Feld ziehen und loslassen. Währenddessen läuft alles langsamer. Ein roter Kreis heißt: dort nicht möglich, die Granate bleibt dir.'],
    m.earn.length && ['Weitere Einsätze', `Jede Unterstützung hat einen Einsatz. Ein Zwischenziel bringt einen weiteren: ${m.earn.map(([kind, n]) => tasks[kind].text(n)).join(', dann ')}.`],
    m.posts.length && ['Stellungen', 'Hochgeschütze sind bis zur ersten Salve gepanzert. Scharfschützen sind nur zu treffen, wenn sie sich zeigen.'],
    m.assets && ['Was ihr schützt', { works: 'Gegner, die auf ein Aggregat losgehen, lassen nur ab, wenn sie fallen. Verloren ist der Einsatz erst, wenn beide ausgefallen sind.', ferry: 'Die Menschen gehen nur an Bord, solange kein Gegner im markierten Bereich an der Rampe steht. Wer dort steht, beschädigt auch die Fähre.', sweep: 'Fällt die Signalanlage aus, ist der Einsatz verloren. Er endet, wenn kein Boot und kein Gegner mehr übrig ist.', boss: 'Die Türme links und rechts gehören zur Hafenanlage. Verloren ist der Einsatz erst, wenn beide gefallen sind.' }[m.goal]],
    JSON.stringify(m.boats || '').includes('gunboat') && ['Begleitboote', 'Sie bleiben draußen, markieren die Truppe und feuern. Sinkt eines, bevor die Fläche sich schließt, fällt der Schuss aus.'],
    m.boats && ['Landungsboote', 'Sinkt ein Boot, bevor die Rampe fällt, kommt niemand an Land. Tippe ein Boot an, dann feuert die Truppe zuerst darauf. Derselbe Tipp noch einmal gibt das Feuer frei. Gegner direkt vor der Truppe gehen immer vor.'],
    (vehicles.includes('tank') || m.finale.tank) && ['Kampfpanzer', 'Er kündigt jeden Schuss am Boden an. Wird er vorher zerstört, fällt der Schuss aus.'],
    (vehicles.includes('gunship') || m.finale.gunship) && ['Kampfhelikopter', 'Er markiert eine Fläche, feuert eine Salve und fliegt nach kurzer Zeit wieder ab.'],
    m.siege && [m.bossName, 'Tippe auf eine markierte Schwachstelle, dann zielt die Truppe darauf. Ein Tipp auf den Boss selbst lenkt das Feuer dorthin. Derselbe Tipp noch einmal gibt das Feuer frei.'],
    m.siege?.guard && ['Sein Schild', `${{ strider: 'Er deckt eine Seite und folgt euch langsam.', cruiser: 'Zuerst sind beide Seiten gedeckt. Fällt die Rampe, bleibt ein Schild, der mit jeder Runde die Seite wechselt.' }[m.siege.style]} „Offen“ zeigt, von wo ihr trefft. Lädt er, füllt euer Schaden die Anzeige über ihm. Ist sie voll, bricht der Schuss ab.`],
    m.siege?.modules.ramp && ['Seine Rampe', 'Aus ihr kommen Landungsboote. Ist sie zerstört, setzt er niemanden mehr ab, und ein Kampfheli hilft euch für kurze Zeit.'],
    ['Truppen', 'Ranger sind stark gegen leichte Infanterie, Titanen gegen Gepanzerte und Schilde, der Colossus gegen dichte Gruppen.'],
    ['Tastatur', '1 bis 4 Unterstützung, 5 Kommandant, 6 Mörser, M Waffe des Bosses oder nächstes Boot, N Nachschub, Leertaste Vorrücken und Anhalten, Esc Pause.']
  ];
  return `<details><summary>Steuerung &amp; Unterstützung</summary>${lines.filter(Boolean).map(([name, words]) => `<p><b>${name}</b> ${words}</p>`).join('')}</details>`;
}
const titles = {
  win: 'Erfolg',
  lose: 'Überrannt',
  timeout: 'Zeit abgelaufen'
};
export const outcome = s => s.flak && s.result === 'lose' ? 'Basis gefallen' : overrun(s) ? s.mission.ward.lost : titles[s.result];
// Source of damage and one thing to try next time.
const causes = {
  melee: ['Nahkampf', 'Gegner kamen bis an die Truppe. Stell dich vor sie, damit alle feuern, und nutze Geschütz oder Overdrive, bevor sie nah sind.'],
  rifle: ['Gewehrfeuer', 'Schützen halten auf die Position, an der die Truppe steht. Setz dich nach ihrer Salve ein Stück zur Seite ab.'],
  sniper: ['Scharfschützen', 'Der Kampfheli trifft sie auch hinter dem Schild. Verlasse die rote Bahn, bevor sie sich schließt.'],
  mg: ['Hochgeschütz', 'Räume die orange Fläche vor der Salve. Danach ist das Geschütz ungeschützt.'],
  strike: ['Mörser', 'Jeder Einschlag wird am Boden markiert. Zieh die Truppe ganz aus der Fläche, bevor sie sich schließt.'],
  boat: ['Begleitboote', 'Sie markieren die Stelle, an der die Truppe steht. Weiche aus oder tippe sie an und versenke sie, bevor sie feuern.'],
  tank: ['Kampfpanzer', 'Er schießt dorthin, wo die Truppe bei der Ankündigung steht. Weiche aus oder zerstöre ihn vorher. Mörser, Titanen und der Colossus helfen.'],
  boss: ['Einschläge', 'Die Fläche zielt auf deine Position bei der Ankündigung. Zieh sie an einen Rand und wechsle dann die Seite.']
};

export function diagnose(s) {
  const total = Object.values(s.harm).reduce((a, b) => a + b, 0);
  if (!total) return [];
  return Object.entries(s.harm).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    .map(([key, n]) => ({ key, name: causes[key][0], advice: causes[key][1], share: Math.round(100 * n / total) }));
}

function unlockMessage(level, opens) {
  if (level === missions.length - 1) return 'Alle Missionen abgeschlossen!';
  if (!opens) return 'Mission abgeschlossen';
  const officer = officers.find(item => item.unlockAfter === level);
  const support = supports.find(item => item.unlockAfter === level);
  const fresh = [officer, support].filter(Boolean).map(item => item.name).join(' und ');
  return (fresh ? fresh + ' freigeschaltet · ' : '') + missions[level + 1].title + ' verfügbar';
}

// Goals count only with a victory. A star from an earlier round stays lit. During a
// pause the list shows the values as they are.
function goals(s, { fresh = 0, reached = 0 } = {}) {
  const won = s.result === 'win', list = rate(s, won ? Math.ceil(s.t) + ' s' : Math.floor(100 * (s.flak ? s.share : progress(s))) + ' %');
  return '<ul class="goals">' + list.map(({ text, met, value }, i) => {
    const bit = 1 << i, state = met && won ? 'met' : reached & bit ? 'kept' : '';
    return `<li class="${state}">${text}${fresh & bit ? '<em>neu</em>' : ''}<span>${value}</span></li>`;
  }).join('') + '</ul>';
}
const advice = [
  'Hier kommt vor allem leichte Infanterie. Am besten helfen Ranger.',
  'Hier kommen viele Gepanzerte und Schildträger. Am besten helfen Titanen.',
  'Hier kommt der Gegner in dichten Gruppen. Am besten hilft der Colossus.'
];
const counsel = ({ fleet, mission }) => `<p>${mission.bossName ? `Gegen ${mission.bossName} richtet der Colossus am meisten aus.` : (fleet ? 'Jedes Boot, das du vor der Landung versenkst, erspart dir alle an Bord. Tippe es an, dann feuert die Truppe zuerst darauf. ' : '') + advice[answer(mission)]}</p>`;

// The air defence has instruments and advice of its own.
const flakGoal = s => `Basis ${Math.ceil(100 * s.base.hp / s.base.full)} % · ${s.kills} ${s.kills === 1 ? 'Abschuss' : 'Abschüsse'}`;
export const flakHelp = ({ rush }) => `<details><summary>Steuerung &amp; Waffen</summary>${[
  ['Zielen', 'Steuerkreuz links. Je weiter du drückst, desto schneller dreht das Geschütz.'],
  ['MG', 'Gedrückt halten. Es wird heiß und kühlt dann von selbst ab. Kurze Pausen halten es länger bereit.'],
  ['Rakete', `${rush ? 'Fünf Treffer in Folge bringen eine neue, vier passen an Bord.' : weapons.rocket.count + ' Stück für die ganze Mission.'} Fliegt geradeaus und trifft alles rund um das Fadenkreuz.`],
  ['Lenkrakete', `${rush ? 'Jede abgeschossene Angriffsdrohne bringt eine neue, zwei passen an Bord.' : weapons.guided.count + ' Stück für die ganze Mission.'} Findet das Ziel selbst, sobald es erfasst ist.`],
  ['Warnung', 'Ecken schließen sich um einen Gegner, bevor er angreift. Triff ihn vorher. Beim Angriffsflugzeug brechen genug Treffer die Salve ab.'],
  ['Zielhilfe', assists.map(({ name, note }) => name + ': ' + note).join(' ') + ' Zu wählen in der Formation.'],
  ['Tastatur', 'Pfeile zielen, Leertaste MG, 2 Rakete, 3 Lenkrakete, Esc Pause.']
].map(([name, words]) => `<p><b>${name}</b> ${words}</p>`).join('')}</details>`;
const flakLesson = s => `<div class="cause"><b>Die Basis ist gefallen</b><p>${s.escaped > 3 ? 'Viele Gegner kamen zweimal zum Angriff. Nimm zuerst, was eine Warnung zeigt.' : s.ammo.rocket + s.ammo.guided > 5 ? 'Du hattest noch viele Raketen. Setz sie gegen die schweren Drohnen und das Angriffsflugzeug ein.' : 'Lass das MG kurz ruhen, bevor es überhitzt, und halte Raketen für das Angriffsflugzeug zurück.'}</p></div>`;

// A defeat names the main reason. Running out of time has a reason of its own.
function lesson(s) {
  if (s.result === 'win') return '';
  if (s.flak) return flakLesson(s);
  const list = diagnose(s), top = list[0];
  if (s.result === 'timeout') {
    const rest = Math.max(0, Math.ceil(100 - 100 * progress(s)));
    return `<div class="cause"><b>Es fehlten ${rest} %.</b><p>${s.front ? 'Rücke vor, sobald der Weg frei ist. Jede Sekunde vor einer Sperre fehlt am Ziel.' : s.mission.goal === 'passage' ? 'Gegner direkt vor der Truppe versperren den Weg. Räum sie früher ab, mit Geschütz oder Overdrive.' : s.mission.goal === 'ferry' ? 'Solange ein Gegner an der Rampe steht, kommt niemand an Bord. Stell die Truppe in die Nähe der Fähre.' : 'Mehr Feuerkraft bringt Tempo. Rufe Ranger früh und nutze Overdrive jedes Mal, wenn er bereit ist.'}</p></div>`;
  }
  if (overrun(s)) return `<div class="cause"><b>${s.mission.ward.cause}</b><p>${s.mission.ward.advice}</p>${counsel(s)}</div>`;
  if (!top) return '';
  return `<div class="cause"><b>Das hat die Truppe gestoppt</b>
  ${list.slice(0, 3).map(c => `<div>${c.name}<i style="--n:${c.share}%"></i>${c.share} %</div>`).join('')}
  <p>${top.advice}</p>${counsel(s)}</div>`;
}

// The last mission of a region has room for a painted picture.
function closing(s) {
  const region = regionOf(s.level), file = s.result === 'win' && levelsOf(region).at(-1) === s.level && pictures.regions[region.id];
  return file ? `<img class="picture" src="${file}" alt="">` : '';
}

// What the two buttons below a report offer. The third always leads home.
export function nextSteps(s, report) {
  const map = { label: 'Missionen', step: 'map' };
  if (!report) return [{ label: 'Weiter', step: 'resume' }, map];
  if (s.result !== 'win') return [{ label: 'Erneut spielen', step: 'again' }, { label: 'Formation', step: 'squad' }];
  if (report.opens) return [{ label: 'Nächste Mission', step: 'next' }, map];
  return [map];
}
const buttons = ([main, side], ended) => `<button class="go" data-step="${main.step}">${main.label}</button>
  <div class="pair">${side ? `<button data-step="${side.step}">${side.label}</button>` : ''}<button data-step="hub">Zentrale</button></div>${ended ? '<button class="quiet" data-step="feedback">Feedback geben</button>' : ''}`;

// Without a report the round is only paused.
export function reportPanel(s, report, temporary = false) {
  const number = twoDigits(s.level + 1), steps = buttons(nextSteps(s, report), !!report);
  if (!report) return `<small>${number} / ${s.mission.title}</small><h2>Pause</h2>
  <p>${s.mission.brief}</p>${goals(s)}${s.flak ? flakHelp(s) : help(s)}${steps}`;
  const head = `<h2>${outcome(s)}</h2><p><strong>${s.flak ? flakGoal(s) : objective(s)}</strong></p>`;
  if (s.practice) return `<small>Probeeinsatz · ${s.mission.title}</small>${head}${lesson(s)}${goals(s)}
  <p>Ohne Wertung. Dein Kampagnenstand bleibt erhalten.</p>${steps}`;
  const { score, best, reward, points, first } = report;
  return `<small>${number} / Einsatzbericht</small>${head}${closing(s)}
  ${s.result === 'win' ? `<div class="word"><p><b>${SPEAKER}</b> ${calls[s.level].after}</p></div>` : ''}
  ${first ? '<p><strong>' + unlockMessage(s.level, report.opens) + '</strong></p>' : ''}${lesson(s)}${goals(s, report)}
  <div class="facts"><div><b>${score.toLocaleString('de-DE')}</b>${score >= best ? 'Bestwert' : 'Rekord ' + best.toLocaleString('de-DE')}</div>
  <div><b>+${reward}</b>Credits</div><div><b>+${points}</b>Tech-Punkte</div></div>
  ${temporary ? '<p>Nur in dieser Sitzung gespeichert</p>' : ''}${steps}`;
}
