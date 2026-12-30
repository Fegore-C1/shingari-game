import { $, choice, make, text, twoDigits } from '../core/dom.js';
import { assists, weapons } from '../data/flak.js';
import { goalText } from '../data/goals.js';
import { battery } from '../data/scenery.js';
import { loadFlak } from '../view/flak.js';
import { icon, flakIcons } from './icons.js';

// Formation of the air defence mission. The gun has no troop, so instead of
// commander and support it shows the weapons and lets the player choose the help.
export function createBattery({ session, go, deploy }) {
  const arms = [
    ['gun', 'ohne Grenze, kühlt von selbst ab'],
    ['rocket', 'geradeaus, trifft auch ringsum'],
    ['guided', 'findet das erfasste Ziel selbst']
  ];
  $('arms').replaceChildren(...arms.map(([key, note]) => {
    const { name, count } = weapons[key], item = make('li');
    item.innerHTML = icon(flakIcons[key]) + `<b>${name}</b><span>${note}</span><em>${count ? count + ' Stück' : '∞'}</em>`;
    return item;
  }));
  const cards = assists.map(({ name }) => make('button', { textContent: name }));
  $('assist').replaceChildren(...cards);
  const mark = choice(cards, i => {
    session.flak.set('assist', i);
    text($('assistNote'), assists[i].note);
  });
  let back = 'region';
  $('batteryBack').onclick = () => go(back);
  $('batteryStart').onclick = deploy;
  $('batteryDrill').onclick = () => go('flak', { training: true });
  return {
    section: 'battery',
    title: 'Formation',
    enter({ from = 'region' } = {}) {
      const { mission: m, level, flak } = session;
      back = from;
      $('batteryCard').style.setProperty('--map', 'url(' + new URL(battery.picture, document.baseURI) + ')');
      text($('batteryPlace'), (session.trial ? 'Probeeinsatz ' : 'Mission ') + twoDigits(level + 1) + ' · ' + m.sector);
      text($('batteryName'), m.title);
      text($('batteryBrief'), m.order);
      text($('batteryGoals'), m.stars.map(goal => '★ ' + goalText(goal)).join('\n'));
      mark(flak.assist);
      text($('assistNote'), assists[flak.assist].note);
      text($('batteryDrill'), flak.status === 'done' ? 'Übung wiederholen' : 'Übung starten · 2 Minuten');
      loadFlak().catch(() => {});
    }
  };
}
