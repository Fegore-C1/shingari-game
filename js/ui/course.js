import { $, text, choice } from '../core/dom.js';
import { course, lessons, pictures } from '../data/course.js';
import { strengths } from '../data/forces.js';
import { face } from '../data/pictures.js';
import { describe, skills } from '../data/skills.js';
import { officers } from '../data/units.js';
import { watchArt } from '../view/art.js';
import { icon, skillIcons } from './icons.js';
import { leaderHeads, troopCards } from './troops.js';

// Briefing of the introduction: the first lesson is the choice of troop and
// bonus. All four commanders can be tried. Nothing of it touches the campaign.
export function createCourseScreen({ session, options, go }) {
  const chosen = { mode: null, bonus: null, leader: 0 };
  let stop = () => {}, ready = false;
  const cards = troopCards($('courseUnits'), i => choose('mode', i, 'courseBonus'));
  const markBonus = choice([...$('courseBonus').children], i => choose('bonus', i, 'courseUnits'));
  const heads = leaderHeads($('courseLeaders'), command);
  function command(leader) {
    chosen.leader = leader;
    heads.forEach((b, i) => b.setAttribute('aria-pressed', String(i === leader)));
    $('courseLeader').innerHTML = icon(skillIcons[leader]) + `<span><b>${skills[leader].name}</b> ${describe(leader)}</span>`;
  }
  cards.note(strengths.map(words => 'gegen ' + words));

  function choose(what, i, next) {
    chosen[what] = i;
    update();
    // On short screens the other choice may be out of sight.
    if (Object.values(chosen).includes(null)) $(next).scrollIntoView({ block: 'nearest', behavior: options.calm ? 'auto' : 'smooth' });
  }
  // One thing at a time lights up: troop, bonus, start.
  function update() {
    const troop = chosen.mode !== null, bonus = chosen.bonus !== null;
    $('courseUnits').toggleAttribute('data-focus', !troop);
    $('courseBonus').toggleAttribute('data-focus', troop && !bonus);
    $('courseStart').toggleAttribute('data-focus', troop && bonus && ready);
    $('courseStart').disabled = !(troop && bonus && ready);
    text($('courseStart'), !troop ? 'Truppe wählen' : !bonus ? 'Bonus wählen' : ready ? 'Ausrücken' : 'Bilder laden …');
  }
  $('courseStart').onclick = () => go('battle', { loan: { ...chosen } });
  text($('courseName'), course.title);
  text($('coursePlace'), 'Mission 00 · ' + course.sector);
  text($('courseOrder'), course.order);
  watchArt(art => {
    ready = art.ready;
    cards.paint();
    update();
  });
  return {
    section: 'course',
    title: 'Einführung',
    enter() {
      Object.assign(chosen, { mode: null, bonus: null });
      command(session.squad.leader);
      cards.mark(-1);
      markBonus(-1);
      update();
      stop = cards.play();
      for (const src of [pictures.arrival, course.map]) new Image().src = src;
    },
    leave() { stop(); }
  };
}

// In the training hall: the way back into the introduction and its pictures to
// look up. The opening scene can be seen again, on a test page with the offer
// that follows it at the first start.
export function createCourseEntry({ session, go }) {
  const { data, onboarding, probe } = session;
  const pages = [{ title: 'Truppenauswahl', picture: pictures.troops, about: 'Der Transport hat zehn Plätze. Ein Ranger braucht einen, ein Titan drei, ein Colossus alle.' }, ...lessons.filter(lesson => lesson.picture)];
  $('basicsList').innerHTML = pages.map(({ title, drawing = title, picture, about }) =>
    `<figure><img src="${picture}" width="480" height="427" loading="lazy" alt=""><figcaption><b>${drawing}</b> ${about}</figcaption></figure>`).join('')
    + '<h3>Fähigkeiten der Kommandanten</h3>' + officers.map(({ name }, i) =>
    `<figure class="face"><img src="${face(i)}" width="320" height="320" loading="lazy" alt=""><figcaption><b>${icon(skillIcons[i])}${name} · ${skills[i].name}</b> ${describe(i)}. ${skills[i].use}</figcaption></figure>`).join('');
  text($('courseFirst'), probe ? 'Ersten Start zeigen' : 'Vorspann ansehen');
  $('courseFirst').onclick = () => go('story', { first: !!probe });
  return shown => {
    const card = $('courseCard');
    card.hidden = $('basics').hidden = !shown;
    // Whoever is past the first mission comes for the troops.
    if (data.goals[0]) $('roster').after(card);
    text($('courseAgain'), onboarding.status === 'completed' ? 'Wiederholen' : 'Starten');
  };
}
