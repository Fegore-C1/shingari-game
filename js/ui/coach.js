import { $, text, twoDigits } from '../core/dom.js';
import { course, lessons, pictures } from '../data/course.js';
import { face } from '../data/pictures.js';
import { choices, supports } from '../data/supports.js';
import { officers } from '../data/units.js';
import { spoken } from './directive.js';

// The command centre in the field: a card for each lesson, a light on the control it is about,
// and the pictures before and after the action. The light sits on the real
// button, nothing lies over the field.
const places = { supply: '#supply', choice: '#bar .choice', heli: '#bar .s2', mortar: '#bar .s4', medic: '#bar .s3', skill: '#chief', overdrive: '#bar .s1', gun: '#bar .s0', march: '#march' };
const film = picture => `<div class="reel"><img src="${picture}" alt=""></div>`;
const load = src => { if (src) new Image().src = src; };

export function createCoach({ proceed, pause }) {
  const card = $('coach');
  let step = -1, phase = '', part = 0, focus = null;
  function light(name) {
    if (name === focus) return;
    for (const b of document.querySelectorAll(places[focus] || '#none')) b.removeAttribute('data-focus');
    focus = name;
    for (const b of document.querySelectorAll(places[focus] || '#none')) b.dataset.focus = '';
  }
  // A missing picture leaves the words.
  for (const image of card.querySelectorAll('img')) image.onerror = () => { image.hidden = true; };
  $('coachGo').onclick = proceed;
  $('coachSkip').onclick = pause;

  function show(lesson, leader) {
    text($('coachStep'), 'Einsatzzentrale · ' + (step + 1) + ' / ' + lessons.length);
    text($('coachTitle'), lesson.title);
    text($('coachWords'), lesson.words);
    text($('coachMore'), spoken(lesson.more, leader));
    const drawing = $('coachPicture');
    const picture = lesson.id === 'skill' ? face(leader) : lesson.picture;
    drawing.hidden = !picture;
    if (picture) drawing.src = picture;
    card.classList.toggle('drawn', !!picture);
    // The next pictures arrive while this lesson runs.
    load(lessons[step + 1]?.picture);
    if (step >= lessons.length - 2) load(pictures.corridor);
  }
  return {
    // Tells whether something new is due.
    update({ course: c, skill }) {
      const lesson = lessons[c.step], fresh = c.step !== step || c.phase !== phase || c.part !== part;
      part = c.part;
      if (c.step !== step || c.phase !== phase) {
        [step, phase] = [c.step, c.phase];
        if (phase === 'brief' && lesson) show(lesson, skill.leader);
        card.hidden = phase !== 'brief' || !lesson;
      }
      light(!lesson || phase === 'done' ? null : lesson.focus[c.part]);
      return fresh;
    },
    hide() {
      card.hidden = true;
      step = -1;
      light(null);
    }
  };
}

export const arrivalPanel = () => `${film(pictures.arrival)}
  <div class="words"><small>Mission 00 · ${course.sector}</small><h2>${course.title}</h2><p>${course.order}</p><button class="go">Los</button></div>`;

const ways = [['Missionen', 'am Kartentisch.'], ['Ausbildung', 'verbessert Ranger, Titan und Colossus und kostet Credits.'], ['Entwicklung', 'verbessert alle Truppen und die vier Kommandanten und kostet Tech-Punkte.']];
const campaign = (label, level) => `<button class="go" data-step="campaign">${label}Mission ${twoDigits(level + 1)}${label ? '' : ' starten'}</button>`;

// What was lent for this one action, and when it is there for good.
const lent = [...choices.map(i => supports[i]), ...officers].filter(o => o.unlockAfter !== null).sort((a, b) => a.unlockAfter - b.unlockAfter)
  .map(o => `${o.name} nach Mission ${twoDigits(o.unlockAfter + 1)}`).join(', ');

// The hint about the menus comes only after the first time.
export const closingPanel = ({ first, level }) => `${film(pictures.corridor)}
  <div class="words"><small>Einsatz abgeschlossen</small><h2>${course.closing}</h2>
  <p><b>Einsatzzentrale</b> Die Versorgungstransporte sind durch, ihr könnt euch lösen. Der nächste Einsatz liegt auf dem Kartentisch.</p>
  ${first ? `<ul class="fine">${ways.map(([name, words]) => `<li><b>${name}</b> ${words}</li>`).join('')}</ul>` : ''}
  <p class="fine">Einiges war nur geliehen. Du bekommst: ${lent}.</p>
  <p class="fine">Ohne Wertung. Du kannst die Einführung in der Ausbildung wiederholen.</p>
  ${campaign('', level)}<button data-step="hub">Zur Zentrale</button></div>`;

export const breakPanel = ({ step, level }) => `<small>Einführung · ${step + 1} / ${lessons.length}</small><h2>Pause</h2>
  <p>${lessons[step].words}</p><button class="go" data-step="resume">Weiter</button><button data-step="repeat">Schritt wiederholen</button>
  <p class="fine">Du kannst jederzeit aussteigen. Die Einführung bleibt in der Ausbildung.</p>
  <div class="pair"><button data-step="campaign">Zu Mission ${twoDigits(level + 1)}</button><button data-step="hub">Zentrale</button></div>`;
