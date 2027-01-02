import { $, seconds, text } from '../core/dom.js';
import { face } from '../data/pictures.js';
import { relief } from '../data/forces.js';
import { arms, cargo, officers } from '../data/units.js';
import { MORTAR, OVERDRIVE, supports } from '../data/supports.js';
import { deliveryTime, timeLimit, DELIVERY_COOLDOWN, SUPPORT_TIME } from '../data/rules.js';
import { lessons } from '../data/course.js';
import { may } from '../sim/course.js';
import { checkpoint } from '../sim/assault.js';
import { progress, objective } from '../sim/objectives.js';
import { heavyAfter, loadFor } from '../sim/stand.js';
import { directive, march as marchState } from './directive.js';
import { describe, skills } from '../data/skills.js';
import { MEDICS } from '../sim/medics.js';
import { icon, skillIcons, supportIcons } from './icons.js';

const radio = 'M12 21V10m0 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4M7.5 12.5a6.4 6.4 0 0 1 0-9m9 0a6.4 6.4 0 0 1 0 9M4.7 15.3a10.4 10.4 0 0 1 0-14.6m14.6 0a10.4 10.4 0 0 1 0 14.6M8 21h8';
const cues = {
  halted: 'M12 20V5m-7 7 7-7 7 7',
  moving: 'M8 5v14M16 5v14',
  target: 'M12 2v5m0 10v5M2 12h5m10 0h5M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
  hold: 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6',
  left: 'M20 12H5m7-7-7 7 7 7',
  right: 'M4 12h15m-7-7 7 7-7 7',
  done: 'M4 12l5 6L20 6'
};

// ready: can be used now, active: running, cooling: comes back, empty: used up,
// locked: a later lesson of the introduction, the place stays free.
const locked = ['locked', '', 0];
function support(s, i) {
  if (!may(s, i)) return locked;
  // A second squad can only be called after the first one has left the field.
  if (i === 3 && s.medics) return s.medics.phase === 'come' ? ['active', 'rückt an', 1]
    : s.medics.phase === 'leave' ? ['cooling', 'rückt ab', 0]
    : ['active', Math.ceil(s.medics.until - s.t) + ' s', (s.medics.until - s.t) / MEDICS.stay];
  const left = s.active[i], uses = s.kit[i];
  if (i === MORTAR && s.aiming) return ['aiming', 'Abbrechen', 0];
  if (i === 0 && s.lift > .6) return ['active', 'Anflug', 1];
  if (left > 0) return ['active', Math.ceil(left) + ' s', left / SUPPORT_TIME[i]];
  if (uses) return ['ready', uses > 1 ? 'Bereit ×' + uses : 'Bereit', 0];
  if (i === 1) return ['cooling', 'in ' + Math.ceil(s.cool) + ' s', 1 - s.cool / 45];
  return ['empty', 'verbraucht', 0];
}
function supply(s) {
  if (!may(s, 'supply')) return locked;
  if (s.age < 0) return ['active', 'im Anflug', 1];
  if (s.remaining) return ['active', 'noch ' + s.remaining, s.remaining / s.load];
  if (!s.calls) return ['empty', 'verbraucht', 0];
  if (s.age < DELIVERY_COOLDOWN) return ['cooling', 'in ' + Math.ceil(DELIVERY_COOLDOWN - s.age) + ' s', s.age / DELIVERY_COOLDOWN];
  return ['ready', 'Bereit ×' + s.calls, 0];
}

// One use per round. While it runs the button shows the time left.
function ability(s) {
  if (!may(s, 'skill')) return locked;
  const { skill: k, t } = s;
  if (t < k.until) return ['active', Math.ceil(k.until - t) + ' s', (k.until - t) / (k.until - k.at)];
  return k.left ? ['ready', 'Bereit', 0] : ['empty', s.stand ? 'Welle ' + heavyAfter(s.stand.wave) : 'verbraucht', 0];
}

export function createHud(send) {
  const bar = $('bar'), size = $('size'), clock = $('clock'), note = $('note'), evac = $('evac');
  function button(name, path, action, key) {
    const b = document.createElement('button');
    b.innerHTML = icon(path) + '<span></span><sub></sub>' + (key ? '<kbd>' + key + '</kbd>' : '');
    b.children[1].textContent = name;
    b.onclick = action;
    bar.append(b);
    return b;
  }
  function show(b, [state, label, share]) {
    if (b.dataset.state !== state) b.dataset.state = state;
    text(b.children[2], label);
    const blocked = state !== 'ready' && state !== 'aiming';
    if (b.disabled !== blocked) b.disabled = blocked;
    b.style.setProperty('--share', (100 * share).toFixed(1) + '%');
  }
  const chief = button('', '', () => send('skill'), 5);
  chief.id = 'chief';
  const call = button('Nachschub', radio, () => send('toggleCall'), 'N');
  call.id = 'supply';
  const choices = cargo.map(({ name }, i) => {
    const b = button(name, supportIcons[3], () => send('choice', i), i + 1);
    b.className = 'choice';
    b.querySelector('path').setAttribute('d', [cues.halted, 'm4 5 8-2 8 2v8q-1 5-8 9-7-4-8-9z', supportIcons[3]][i]);
    return b;
  });
  const buttons = supports.map(({ name, short = name }, i) => {
    const b = button(short, supportIcons[i], () => send('action', i), i === MORTAR ? 6 : i + 1);
    b.className = 'support s' + i;
    return b;
  });
  // The chosen supports stand to the right of Overdrive. The place in the row only
  // changes with the round.
  let round = null, kit = null, aboard = [], best = 0;
  function arrange(s) {
    round = s;
    kit = s.order;
    best = relief(s.mission);
    aboard = [OVERDRIVE, ...s.order];
    buttons.forEach((b, i) => { b.style.order = aboard.indexOf(i) + 1; });
    bar.style.setProperty('--n', aboard.length + 2);
  }
  const march = $('march');
  march.innerHTML = icon(cues.halted) + '<b></b><sub></sub>';
  march.onclick = () => send('march');
  let next = 0,
    pct = -1, cue = '';
  // Poll at 10 Hz. User commands and the final frame always refresh immediately.
  return function update(s, force = false) {
    if (round !== s || kit !== s.order) arrange(s);
    else if (!force && s.t < next) return;
    next = s.t + .099;
    // Without a limit the place of the clock shows how far the lessons are.
    // The endless game counts up.
    const time = s.stand ? Math.floor(s.t) : Math.max(0, Math.ceil(timeLimit(s.mission) - s.t));
    text(clock, s.course ? Math.min(lessons.length, s.course.step + 1) + '/' + lessons.length : String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0'));
    clock.classList.toggle('late', !s.stand && time <= 10);
    let hp = 0,
      max = 0;
    for (const a of s.army) {
      hp += a.hp;
      max += a.maxHp;
    }
    const health = Math.round(100 * hp / Math.max(1, max));
    text(size, s.army.length + ' Einh. · ' + health + ' % LP');
    size.classList.toggle('weak', health < 40);

    bar.classList.toggle('choosing', s.choosingCargo);
    choices.forEach((b, i) => {
      if (b.hidden === s.choosingCargo) b.hidden = !s.choosingCargo;
      b.toggleAttribute('data-best', !s.course && i === best);
      // How many come, and when the last one of them has landed.
      const count = loadFor(s, i);
      text(b.children[1], count ? count + ' ' + cargo[i].name : cargo[i].name);
      text(b.children[2], count ? 'da in ' + seconds(deliveryTime(count, s.speed)) : 'kein Platz');
      if (b.disabled !== !count) b.disabled = !count;
    });
    buttons.forEach((b, i) => {
      const away = s.choosingCargo || !aboard.includes(i);
      if (b.hidden !== away) b.hidden = away;
      if (!away) show(b, support(s, i));
    });
    if (chief.hidden !== s.choosingCargo) chief.hidden = s.choosingCargo;
    show(chief, ability(s));
    const { leader } = s.skill, skill = skills[leader];
    if (chief.dataset.leader !== String(leader)) {
      chief.dataset.leader = leader;
      text(chief.children[1], skill.short);
      chief.querySelector('path').setAttribute('d', skillIcons[leader]);
      chief.setAttribute('aria-label', 'Fähigkeit von ' + officers[leader].name + ': ' + skill.name + ', ' + describe(leader));
      chief.style.setProperty('--officer', 'url(' + new URL(face(leader), document.baseURI) + ')');
    }
    show(call, s.choosingCargo ? ['back', 'schließen', 0] : supply(s));
    if (s.choosingCargo) call.disabled = false;
    text(call.children[1], s.choosingCargo ? 'Zurück' : 'Nachschub');
    call.setAttribute('aria-expanded', String(s.choosingCargo));

    // At the end of the introduction the squad stays where it is.
    const m = s.course && !checkpoint(s) ? null : marchState(s);
    march.hidden = !m;
    if (m) {
      march.dataset.state = m.state;
      text(march.children[1], m.label);
      text(march.children[2], m.sub);
      march.style.setProperty('--share', (100 * m.share).toFixed(1) + '%');
      march.setAttribute('aria-pressed', String(s.front.auto));
      march.setAttribute('aria-label', m.state === 'halted' ? 'Vorrücken' : m.state === 'moving' ? 'Anhalten' : m.label + ', ' + m.sub);
      const now = m.task || m.state;
      if (cue !== now) march.querySelector('path').setAttribute('d', cues[cue = now]);
    }
    const f = s.front, stop = f?.checkpoints[f.index];
    text(evac, stop && !s.course ? 'Ziel ' + (f.index + 1) + ' / ' + f.checkpoints.length + ' · ' + stop.label : objective(s));
    const fraction = Math.round(progress(s) * 1000);
    if (pct !== fraction) {
      pct = fraction;
      evac.style.setProperty('--pct', fraction / 10 + '%');
    }
    const order = s.choosingCargo && !s.course ? { tone: 'info', text: arms[relief(s.mission)] + ' sind hier im Vorteil · Sani heilt' } : directive(s);
    text(note, order.text);
    if (note.dataset.tone !== order.tone) note.dataset.tone = order.tone;
  };
}
