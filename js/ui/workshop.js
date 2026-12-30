import { $, make, percent, text, twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { portrait } from '../data/pictures.js';
import { describe, skills } from '../data/skills.js';
import { STEPS, catalog, chiefSlot, health, damage, officers } from '../data/units.js';
import { upgradeCost } from '../save/progress.js';
import { art, watchArt } from '../view/art.js';
import { createCourseEntry } from './course.js';
import { icon, skillIcons } from './icons.js';
import { drawGroup, playColossus } from './previews.js';
import { bonuses, gains, leaderHeads } from './troops.js';

const battery = missions.findIndex(m => m.flak);

// Dojo and development are the same list with another currency.
const rooms = {
  dojo: { title: 'Ausbildung', slots: [0, 1, 2], currency: 'cr', unit: ' CR', verb: 'Ausbilden',
    tip: 'Trainiere einen Einheitentyp für alle Einsätze. Ein Sieg bringt 100 Credits, eine Niederlage bis zu 50, je nach Fortschritt.' },
  lab: { title: 'Entwicklung', slots: [3, 4], currency: 'tp', unit: ' TP', verb: 'Entwickeln',
    tip: 'Ein Sieg bringt 2 Tech-Punkte, eine Niederlage ab halbem Fortschritt einen.' }
};

export function createWorkshop({ session, go, refresh }) {
  const { data } = session, entry = createCourseEntry({ session, go });
  let stop = () => {}, shown = null, chief = 0;
  const heads = leaderHeads($('chiefHeads'), i => {
    chief = i;
    show(rooms.lab);
  });

  function value(i, rank) {
    const { bonus, percent: step } = catalog[i];
    if (bonus) return '+' + percent(officers[i - chiefSlot(0)][bonus] + step * rank) + ' ' + gains[bonus];
    if (i >= 3) return '+' + percent(step * rank);
    return health(i, rank, data.levels[3]) + ' LP · ' + damage(i, rank).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Schaden';
  }
  function picture(i) {
    if (catalog[i].bonus) return icon(skillIcons[i - chiefSlot(0)]);
    if (i >= 3) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${catalog[i].path}"/></svg>`;
    return '<canvas width="142" height="120"></canvas>';
  }
  function card(room, i) {
    const { title, bonus } = catalog[i], role = catalog[i].role ?? 'Nur unter diesem Kommando', rank = data.levels[i], cost = upgradeCost(data, i);
    const closed = bonus && session.locked(i - chiefSlot(0));
    const missing = cost - data[room.currency];
    const box = make('section', { innerHTML: `<div class="sigil">${picture(i)}</div>
      <div class="spec"><small>${role}</small><h2>${title}</h2>
        <div class="tier">Stufe ${rank} / ${STEPS} <i style="--share:${100 * rank / STEPS}%"></i></div>
        <p>${value(i, rank)}</p><p class="gain">${cost ? '→ ' + value(i, rank + 1) : 'Maximum erreicht'}</p></div>` });
    const buy = make('button', { disabled: closed || !cost || missing > 0 });
    buy.textContent = closed ? 'Verfügbar nach Mission ' + twoDigits(officers[i - chiefSlot(0)].unlockAfter + 1) : !cost ? 'Maximal' : missing > 0 ? cost + room.unit + ' · ' + missing + (missing === 1 ? ' fehlt' : ' fehlen') : room.verb + ' · ' + cost + room.unit;
    buy.onclick = () => {
      if (session.buy(i)) show(room, title + ' · Stufe ' + data.levels[i] + ' erreicht · ' + value(i, data.levels[i]));
    };
    box.append(buy);
    return box;
  }
  // Each commander has a line of improvements. Whoever is not there yet can be looked at.
  function commanders(room) {
    $('chiefs').hidden = $('everyone').hidden = room !== rooms.lab;
    if (room !== rooms.lab) return;
    heads.forEach((b, i) => {
      const locked = session.locked(i), rank = data.levels[chiefSlot(i)];
      b.dataset.need = locked ? twoDigits(officers[i].unlockAfter + 1) : '';
      b.setAttribute('aria-pressed', String(i === chief));
      b.setAttribute('aria-label', officers[i].name + ', Stufe ' + rank + ' von ' + STEPS + (locked ? ' · nach Mission ' + b.dataset.need : ''));
    });
    $('chiefCard').style.setProperty('--portrait', 'url(' + new URL(portrait(chief), document.baseURI) + ')');
    text($('chiefName'), officers[chief].name);
    $('chiefSkill').innerHTML = icon(skillIcons[chief]) + '<span>' + skills[chief].name + '</span>';
    text($('chiefPerks'), bonuses(chief, data.levels).join('\n'));
    text($('chiefAbility'), describe(chief) + '. Einmal je Einsatz.');
    $('chiefLine').replaceChildren(card(room, chiefSlot(chief)));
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
    // The gun can be tried as soon as its mission is in sight.
    $('drillCard').hidden = room !== rooms.dojo || session.limit < battery && !session.flak.status;
    text($('tip'), room.tip);
    text($('notice'), session.temporary ? 'Speicher nicht verfügbar. Fortschritt gilt nur in dieser Sitzung.' : message);
    $('roster').replaceChildren(...room.slots.map(i => card(room, i)));
    commanders(room);
    pictures();
    stop = room === rooms.dojo ? playColossus($('roster').lastElementChild.querySelector('canvas')) : () => {};
    refresh();
  }
  watchArt(pictures);
  $('drillStart').onclick = () => go('flak', { training: true });
  const screen = room => ({ section: 'work', title: room.title, enter() {
    chief = session.squad.leader;
    show(room);
  }, leave() { stop(); shown = null; } });
  return { dojo: screen(rooms.dojo), lab: screen(rooms.lab) };
}
