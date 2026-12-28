import { $, text, make, twoDigits } from '../core/dom.js';
import { course } from '../data/course.js';
import { missions, chapters, chapterOf, kinds, practiceMap } from '../data/missions.js';
import { intel } from '../data/forces.js';
import { goalText } from '../data/goals.js';

const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// Smooth line through all places, drawn in percent of the table.
export function route(points) {
  return points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = points[i - 1], middle = (b + y) / 2;
    return `C${a} ${middle} ${x} ${middle} ${x} ${y}`;
  }).join('');
}

// The mission map on the table. The introduction lies there as "00", beside the
// campaign: choosing it does not change the mission that is up.
export function createMap({ session, deploy, go }) {
  let intro = false;
  const tabs = chapters.map((chapter, i) => {
    const tab = make('button', { textContent: chapter.name });
    tab.onclick = () => {
      // Continue where this chapter stands, or at its first mission.
      select(Math.max(chapter.from, Math.min(chapter.to - 1, session.limit)));
    };
    return tab;
  });
  $('chapters').replaceChildren(...tabs);
  $('mapStart').onclick = () => intro ? go('course') : deploy();

  function place(node, [x, y], label, chosen) {
    node.style.left = x + '%';
    node.style.top = y + '%';
    node.setAttribute('aria-label', 'Mission ' + label);
    node.setAttribute('aria-pressed', String(chosen));
    return node;
  }
  function places(chapter) {
    const { data, limit, record } = session, points = [];
    const nodes = missions.slice(chapter.from, chapter.to).map((m, slot) => {
      const i = chapter.from + slot, won = data.stars[i], reached = record.stars[i];
      const chosen = !intro && i === session.level, state = chosen ? 'chosen' : won ? 'done' : i > limit ? 'far' : 'open';
      const status = won ? 'gesichert, ' + reached + ' von 3 Sternen' : practiceMap(i, limit) ? 'Probeeinsatz' : i > limit ? 'gesperrt' : 'verfügbar';
      points.push(m.point);
      const node = make('button', { className: state, onclick: () => select(i) }, twoDigits(i + 1));
      if (reached) node.append(make('i', { textContent: '★'.repeat(reached) }));
      return place(node, m.point, twoDigits(i + 1) + ' ' + m.title + ', ' + status, chosen);
    });
    if (!chapter.from) {
      const done = session.onboarding.status === 'completed';
      const node = make('button', { className: intro ? 'chosen' : done ? 'done' : 'open', onclick: introduce }, '00');
      nodes.unshift(place(node, course.point, '00 ' + course.title + ', Einführung, ' + (done ? 'abgeschlossen' : 'freiwillig'), intro));
      points.unshift(course.point);
    }
    $('nodes').replaceChildren(...nodes);
    $('routeLine').setAttribute('d', route(points));
  }
  const backdrop = map => $('task').style.setProperty('--map', 'url(' + new URL(map, document.baseURI) + ')');
  function introduce() {
    intro = true;
    places(chapters[0]);
    backdrop(course.map);
    text($('taskPlace'), 'Mission 00 · Kontrollpunkt');
    text($('taskKind'), 'Einführung');
    text($('taskName'), course.title);
    text($('taskBrief'), course.order + ' Dabei lernst du alle Grundlagen.');
    text($('taskIntel'), '');
    text($('taskNote'), 'Freiwillig und ohne Wertung · 2 bis 3 Minuten');
    text($('taskStars'), '');
    $('mapSquad').hidden = true;
    $('mapStart').disabled = false;
    text($('mapStart'), session.onboarding.status === 'completed' ? 'Einführung wiederholen' : 'Einführung starten');
  }
  function details() {
    const { data, level, mission: m, trial, closed, record } = session;
    backdrop(m.map);
    text($('taskPlace'), 'Mission ' + twoDigits(level + 1) + ' · ' + m.sector);
    text($('taskKind'), closed ? 'Gesperrt' : trial ? 'Ohne Wertung' : kinds[m.goal]);
    text($('taskName'), m.title);
    text($('taskBrief'), m.brief);
    const best = record.scores[level] ? 'Rekord ' + record.scores[level].toLocaleString('de-DE') + ' · ' : '';
    // Goals are collected one by one, a filled star stays filled.
    const goals = m.stars.map((goal, i) => (data.goals[level] >> i + 1 & 1 ? '★ ' : '☆ ') + goalText(goal)).join(' · ');
    text($('taskIntel'), !closed ? 'Gegner: ' + intel(m).map(g => g.name).join(', ') : '');
    text($('taskNote'), trial || closed ? 'Für die Wertung zuerst „' + missions[level - 1].title + '“ abschließen.' : best + goals);
    text($('taskStars'), closed ? '' : stars(record.stars[level]));
    $('mapSquad').hidden = false;
    $('mapStart').disabled = $('mapSquad').disabled = closed;
    text($('mapStart'), trial ? 'Probeeinsatz' : 'Ausrücken');
  }
  function select(level) {
    intro = false;
    session.level = level;
    const chapter = chapterOf(level);
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(chapters[i] === chapter)));
    places(chapter);
    details();
  }
  return { section: 'map', title: 'Missionen', enter: () => select(session.level) };
}
