import { $, choice, text, twoDigits } from '../core/dom.js';
import { course, lessons } from '../data/course.js';
import { assists } from '../data/flak.js';
import { missions } from '../data/missions.js';
import { games } from '../data/quick.js';
import { IMPRINT, REPOSITORY, SITE } from '../data/site.js';
import { supports } from '../data/supports.js';
import { officers, troops } from '../data/units.js';
import { summary } from '../save/backup.js';
import { played } from '../save/record.js';
import { pass } from './share.js';
import { recordLine } from './tally.js';

const results = { win: 'geschafft', lose: 'überrannt', timeout: 'Zeit abgelaufen' };
const systems = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux/, 'Linux']];
const browsers = [[/Edg\w*\/(\d+)/, 'Edge'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/(?:FxiOS|Firefox)\/(\d+)/, 'Firefox'], [/(?:CriOS|Chrome)\/(\d+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari']];

// iPads pretend to be a Mac, only the touch screen gives them away. An app on
// the Home Screen of iOS does not name its browser.
export function deviceName(agent, touches = 0) {
  let system = systems.find(([sign]) => sign.test(agent))?.[1] || 'Unbekanntes Gerät';
  if (system === 'Mac' && touches > 1) system = 'iPad';
  for (const [sign, name] of browsers) {
    const found = sign.exec(agent);
    if (found) return `${system}, ${name} ${found[1]}`;
  }
  return system;
}

export function lastRound(last) {
  if (!last) return 'noch keine';
  if (last.lesson !== undefined) return '00 ' + course.title + ', ' + (last.lesson < lessons.length ? 'ausgestiegen bei ' + lessons[last.lesson].title : 'abgeschlossen');
  if (last.quick) return ['Schnelles Spiel ' + games[last.quick].title, recordLine(last.quick, last).replace(/^Rekord /, ''), Math.ceil(last.t) + ' s', ...(last.kit ? [officers[last.leader].name, troops[last.mode], last.kit.map(i => supports[i].name).join(' + ')] : [])].join(', ');
  if (last.flak) return [twoDigits(last.level + 1) + ' ' + missions[last.level].title, (last.result === 'win' ? 'geschafft' : 'Basis gefallen') + ' nach ' + Math.ceil(last.t) + ' s', last.kills + ' Abschüsse', last.flak.escaped + ' entkommen', 'Basis ' + last.flak.base + ' %', ...(last.stars ? [last.stars + ' von 3 Sternen'] : []), 'Zielhilfe ' + assists[last.flak.assist].name].join(', ');
  return [twoDigits(last.level + 1) + ' ' + missions[last.level].title, (last.gate || results[last.result]) + ' nach ' + Math.ceil(last.t) + ' s',
    last.kills + ' Abschüsse', last.loss + ' Verluste', ...(last.stars ? [last.stars + ' von 3 Sternen'] : []), officers[last.leader].name, troops[last.mode], ...(last.kit ? [last.kit.map(i => supports[i].name).join(' + ')] : [])].join(', ');
}

// What a tester sends: own words first, then what helps to find the reason.
export const compose = (words, rating, facts) =>
  [words.trim(), rating && 'Schwierigkeit: ' + rating, facts.join('\n')].filter(Boolean).join('\n\n');

export const issueLink = (title, body) =>
  REPOSITORY + '/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);

export function createFeedback({ session, offline }) {
  const words = $('feedbackText'), said = $('feedbackSaid'), copy = $('feedbackCopy'), report = $('feedbackIssue');
  const ratings = [...$('rating').children];
  let rating = '';
  const mark = choice(ratings, i => {
    rating = ratings[i].textContent;
    update();
  });
  const facts = () => [
    `Fassung: ${$('release').textContent} (${$('build').textContent})`,
    `Gerät: ${deviceName(navigator.userAgent, navigator.maxTouchPoints)}, ${innerWidth} × ${innerHeight}${offline().state.installed ? ', als App' : ''}`,
    'Stand: ' + summary(session.data),
    'Gespielt: ' + played(session.data),
    'Letzte Runde: ' + lastRound(session.last)
  ];
  const message = () => compose(words.value, rating, facts());
  const where = last => last && (last.lesson !== undefined ? course.title : (games[last.quick] ?? missions[last.level]).title);
  const title = () => ['Feedback', where(session.last), rating].filter(Boolean).join(' · ');
  function update() {
    text($('feedbackFacts'), facts().join('\n'));
    report.href = issueLink(title(), message());
    copy.hidden = true;
    text(said, '');
  }
  // Without a word there is nothing to send yet.
  function empty() {
    if (words.value.trim() || rating) return false;
    text(said, 'Schreib zuerst, was dir aufgefallen ist, oder wähle die Schwierigkeit.');
    words.focus();
    return true;
  }
  words.oninput = update;
  report.onclick = event => { if (empty()) event.preventDefault(); };
  $('feedbackShare').onclick = async () => {
    if (empty()) return;
    const body = message(), answer = await pass({ title: 'Shingari ' + title(), text: body });
    if (answer === 'refused') {
      copy.value = body;
      copy.hidden = false;
      copy.focus();
      copy.select();
    }
    text(said, {
      shared: 'Weitergegeben. Danke!',
      copied: 'Kopiert. Füge den Text in deinen Chat oder eine Mail ein.',
      refused: 'Bitte den markierten Text selbst kopieren.',
      closed: ''
    }[answer]);
  };
  $('inviteShare').onclick = async () => {
    const answer = await pass({ title: 'Shingari', text: 'Teste mit mir Shingari, Echtzeit-Taktik in 90 Sekunden:', url: SITE });
    text($('inviteSaid'), { shared: 'Weitergegeben.', copied: 'Link kopiert.', refused: SITE, closed: '' }[answer]);
  };
  text($('imprint'), IMPRINT);
  mark(-1);
  return { section: 'feedback', title: 'Feedback', enter() { update(); text($('inviteSaid'), ''); } };
}
