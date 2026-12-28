import { $, make, text } from '../core/dom.js';
import { catalog, health, damage } from '../data/units.js';
import { upgradeCost } from '../save/progress.js';
import { art, watchArt } from '../view/art.js';
import { createCourseEntry } from './course.js';
import { drawGroup, playColossus } from './previews.js';

// Dojo and development are the same list with another currency.
const rooms = {
  dojo: { title: 'Ausbildung', slots: [0, 1, 2], currency: 'cr', unit: ' CR', verb: 'Ausbilden',
    tip: 'Trainiere einen Einheitentyp für alle Einsätze. Ein Sieg bringt 100 Credits. Bei einer Niederlage zählt die gehaltene Zeit.' },
  lab: { title: 'Entwicklung', slots: [3, 4, 5], currency: 'tp', unit: ' TP', verb: 'Entwickeln',
    tip: 'Du startest mit 1 Tech-Punkt. Ein Sieg bringt 2 TP, eine Niederlage ab 45 Sekunden bringt 1 TP.' }
};

export function createWorkshop({ session, go, refresh }) {
  const { data } = session, entry = createCourseEntry({ session, go });
  let stop = () => {}, shown = null;

  function value(i, rank) {
    if (i >= 3) return '+' + catalog[i].percent * rank + ' %';
    return health(i, rank, data.levels[3]) + ' LP · ' + damage(i, rank).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Schaden';
  }
  function picture(i) {
    if (i >= 3) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${catalog[i].path}"/></svg>`;
    return '<canvas width="142" height="120"></canvas>';
  }
  function card(room, i) {
    const { title, role } = catalog[i], rank = data.levels[i], cost = upgradeCost(data, i);
    const missing = cost - data[room.currency];
    const box = make('section', { innerHTML: `<div class="sigil">${picture(i)}</div>
      <div class="spec"><small>${role}</small><h2>${title}</h2>
        <div class="tier">${i < 3 ? `Level ${rank + 1} / 5` : `Stufe ${rank} / 4`} <span>${'▰'.repeat(rank) + '▱'.repeat(4 - rank)}</span></div>
        <p>${value(i, rank)}</p><p class="gain">${cost ? '→ ' + value(i, rank + 1) : 'Maximum erreicht'}</p></div>` });
    const buy = make('button', { disabled: !cost || missing > 0 });
    buy.textContent = !cost ? 'Maximal' : missing > 0 ? cost + room.unit + ' · ' + missing + (missing === 1 ? ' fehlt' : ' fehlen') : room.verb + ' · ' + cost + room.unit;
    buy.onclick = () => {
      if (session.buy(i)) show(room, title + ' verbessert · ' + value(i, data.levels[i]));
    };
    box.append(buy);
    return box;
  }
  function pictures() {
    if (!art.ready || shown !== rooms.dojo) return;
    const [ranger, titan] = $('roster').querySelectorAll('canvas');
    drawGroup(ranger, 'rangers');
    drawGroup(titan, 'titan');
  }
  function show(room, message = '') {
    stop();
    shown = room;
    entry(room === rooms.dojo);
    text($('tip'), room.tip);
    text($('notice'), session.temporary ? 'Speicher nicht verfügbar. Fortschritt gilt nur in dieser Sitzung.' : message);
    $('roster').replaceChildren(...room.slots.map(i => card(room, i)));
    pictures();
    stop = room === rooms.dojo ? playColossus($('roster').lastElementChild.querySelector('canvas')) : () => {};
    refresh();
  }
  watchArt(pictures);
  const screen = room => ({ section: 'work', title: room.title, enter: () => show(room), leave() { stop(); shown = null; } });
  return { dojo: screen(rooms.dojo), lab: screen(rooms.lab) };
}
