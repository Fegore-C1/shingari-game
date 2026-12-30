import { $, text, make, twoDigits } from '../core/dom.js';
import { course } from '../data/course.js';
import { goalText } from '../data/goals.js';
import { missions, kinds, practiceMap } from '../data/missions.js';
import { overview, regions, levelsOf, regionOf } from '../data/world.js';
import { places } from '../data/scenery.js';
import { drawRelief } from './hologram.js';
import { icon } from './icons.js';
import { put, show } from './map.js';

const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const LOCK = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';

// One region with its missions. The introduction lies there as "00", beside the
// campaign: choosing it does not change the mission that is up.
export function createRegion({ session, options, radio, deploy, go }) {
  let region = regions[0], intro = false, visit = false;
  // The mission chosen last in each region is still chosen when you come back.
  const last = {};
  $('mapStart').onclick = () => visit ? go('vista', { id: region.id }) : intro ? go('course') : deploy();
  $('mapRadio').onclick = () => {
    radio.open($('region'), session.level);
    $('region').scrollTop = 0;
  };

  function pin(at, number, label, state, chosen, pick) {
    const node = make('button', { className: 'pin ' + state, onclick: pick }, make('b', { textContent: number }));
    node.setAttribute('aria-label', 'Mission ' + number + ' ' + label);
    node.setAttribute('aria-pressed', String(chosen));
    return put(node, at);
  }
  function pins() {
    const { limit } = session;
    const nodes = levelsOf(region).map(i => {
      const m = missions[i], reached = session.stars[i], trial = practiceMap(i, limit), closed = !trial && i > limit;
      const chosen = !intro && i === session.level, boss = m.goal === 'boss';
      const state = reached ? 'gesichert, ' + reached + ' von 3 Sternen' : trial ? 'Probeeinsatz' : closed ? 'gesperrt' : 'verfügbar';
      const look = [reached ? 'done' : trial ? 'trial' : closed ? 'closed' : 'open', boss && 'boss', chosen && 'chosen'].filter(Boolean).join(' ');
      // The second tap on a mission opens its briefing.
      const node = pin(region.missions[i], twoDigits(i + 1), `${m.title}, ${boss ? 'Boss, ' : ''}${state}`, look, chosen, () => chosen && !closed ? go('squad') : select(i));
      if (closed) node.insertAdjacentHTML('beforeend', icon(LOCK));
      if (reached) node.append(make('i', { textContent: '★'.repeat(reached) }));
      return node;
    });
    if (region.intro) {
      const done = session.onboarding.status === 'completed';
      nodes.unshift(pin(region.intro, '00', course.title + ', Einführung, ' + (done ? 'abgeschlossen' : 'freiwillig'), (done ? 'done' : 'open') + (intro ? ' chosen' : ''), intro, introduce));
    }
    $('pins').replaceChildren(...nodes);
  }
  // Everything the card below the map says.
  function card({ map, place, kind = '', name, note, reached = '', start = '', squad = false, call = false, closed = false }) {
    $('task').style.setProperty('--map', 'url(' + new URL(map, document.baseURI) + ')');
    text($('taskPlace'), place);
    text($('taskKind'), kind);
    text($('taskName'), name);
    text($('taskNote'), note);
    text($('taskStars'), reached);
    text($('mapStart'), start);
    // The long word needs the whole button.
    $('mapStart').toggleAttribute('data-plain', start.length > 9);
    $('taskSteps').hidden = !start;
    $('mapSquad').hidden = !squad;
    $('mapRadio').hidden = !call;
    $('mapStart').disabled = $('mapSquad').disabled = closed;
  }
  function introduce() {
    radio.close();
    intro = true;
    pins();
    card({
      map: course.map, place: 'Mission 00 · Kontrollpunkt', kind: 'Einführung', name: course.title,
      note: 'Alle Grundlagen in 2 bis 3 Minuten, freiwillig und ohne Wertung.',
      start: session.onboarding.status === 'completed' ? 'Einführung wiederholen' : 'Einführung starten'
    });
  }
  function select(level) {
    radio.close();
    intro = false;
    session.level = last[region.id] = level;
    pins();
    const { data, mission: m, trial, closed } = session;
    const best = data.best[level] ? 'Rekord ' + data.best[level].toLocaleString('de-DE') + ' · ' : '';
    // Goals are collected one by one, a filled star stays filled.
    const goals = m.stars.map((goal, i) => (data.goals[level] >> i + 1 & 1 ? '★ ' : '☆ ') + goalText(goal)).join(' · ');
    card({
      map: m.map, place: 'Mission ' + twoDigits(level + 1) + ' · ' + m.sector, name: m.title,
      kind: closed ? 'Gesperrt' : trial ? 'Ohne Wertung' : kinds[m.goal],
      note: trial || closed ? 'Für die Wertung zuerst „' + missions[level - 1].title + '“ abschließen.' : best + goals,
      reached: closed ? '' : stars(session.stars[level]),
      start: trial ? 'Probeeinsatz' : 'Ausrücken', squad: true, call: !closed, closed
    });
  }
  // The overview grows towards the region and fades. The region is there from the
  // first moment, so no tap is lost or late.
  function arrive() {
    const veil = $('veil');
    if (options.calm || !veil.animate) return;
    show(veil, overview);
    veil.hidden = false;
    veil.style.transformOrigin = region.at.map(n => 100 * n + '%').join(' ');
    veil.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.2)', opacity: 0 }], { duration: 340, easing: 'ease-in' }).onfinish = () => { veil.hidden = true; };
  }
  // Without an id it is the region of the mission that is up.
  function enter({ id, arrive: coming = false } = {}) {
    region = regions.find(r => r.id === id) ?? regionOf(session.level);
    const own = levelsOf(region), { limit, data, level } = session;
    text($('place'), region.name);
    show($('regionPicture'), region.map);
    $('regionPicture').alt = 'Karte: ' + region.name;
    drawRelief($('regionRelief'), $('regionPicture'));
    visit = !own.length;
    // The painting of the place is needed next.
    new Image().src = places[region.id].picture;
    if (coming) arrive();
    if (own.length) return select(own.includes(level) ? level : last[region.id] ?? own.find(i => i <= limit && !data.goals[i]) ?? own[0]);
    intro = false;
    pins();
    card({ map: places[region.id].picture, place: region.quiet.kind, name: region.name, note: region.quiet.text, start: 'Ansehen' });
  }
  return { section: 'region', title: '', enter, leave: () => radio.close() };
}
