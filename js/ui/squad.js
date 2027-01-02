import { $, text, make, choice, percent, seconds, twoDigits } from '../core/dom.js';
import { answer, bane, change, intel, strengths, novelties } from '../data/forces.js';
import { pictures, portrait } from '../data/pictures.js';
import { describe, skills } from '../data/skills.js';
import { choices, supports, tasks, KIT_SIZE } from '../data/supports.js';
import { goalText } from '../data/goals.js';
import { STEPS, arms, officers, catalog, loadOf, recruitSpeed } from '../data/units.js';
import { deliveryTime } from '../data/rules.js';
import { stages } from '../save/probe.js';
import { watchArt, loadArt } from '../view/art.js';
import { icon, skillIcons, supportIcons } from './icons.js';
import { drawVehicle } from './previews.js';
import { bonuses, leaderHeads, troopCards } from './troops.js';

// Formation: commander, starting troop and bonus for the chosen mission.
export function createSquad({ session, go, deploy }) {
  const { squad, probe } = session;
  let stop = () => {}, back = 'hub';

  const cards = troopCards($('units'), i => { squad.mode = i; });
  const markBonus = choice([...$('bonus').children], i => {
    squad.bonus = i;
    supplies();
  });
  const heads = leaderHeads($('leaders'), command);

  // Two places. A third choice replaces the one that was chosen first.
  const kit = choices.map(i => make('button', {
    innerHTML: icon(supportIcons[i]) + `<b>${supports[i].name.replace('Sanitäts', 'Sanitäts&shy;')}</b><sub>${supports[i].note}</sub>`,
    onclick() {
      if (squad.kit.includes(i)) return;
      squad.kit = [...squad.kit, i].slice(-KIT_SIZE);
      supply();
    }
  }));
  $('kit').replaceChildren(...kit);
  function supply() {
    const chosen = session.kit, m = session.mission;
    kit.forEach((b, slot) => {
      const i = choices[slot], shut = session.withheld(i), need = shut ? twoDigits(supports[i].unlockAfter + 1) : '';
      b.disabled = shut;
      b.dataset.need = need;
      b.setAttribute('aria-pressed', String(chosen.includes(i)));
      b.setAttribute('aria-label', supports[i].name + ', ' + supports[i].note + (shut ? ' · nach Mission ' + need : ''));
    });
    text($('kitCount'), chosen.length + ' / ' + KIT_SIZE + ' gewählt');
    text($('kitNote'), m.earn.length ? 'Je ein Einsatz. Zwischenziel für einen weiteren: ' + m.earn.map(([kind, n]) => tasks[kind].text(n)).join(', dann ') + '.' : 'Je ein Einsatz. Weitere bringen die Karten zwischen den Wellen.');
  }

  // What the start bonus means for the reinforcements, in numbers one can compare.
  function supplies() {
    const [rangers, titans] = [0, 1].map(kind => loadOf(kind, squad.bonus)), time = seconds(deliveryTime(rangers, recruitSpeed(squad.leader, session.ranks)));
    text($('bonusNote'), (squad.bonus ? `Jeder Flug bringt ${rangers} statt ${loadOf(0, 0)} Ranger oder ${titans} statt ${loadOf(1, 0)} Titanen, ein Sani bleibt einer. ` : `Alle Truppen richten 20 % mehr Schaden an. Ein Flug bringt ${rangers} Ranger oder ${titans} Titanen. `) + `${rangers} Ranger sind nach ${time} vollzählig.`);
  }

  function command(chosen) {
    squad.leader = chosen;
    const officer = officers[chosen];
    heads.forEach((b, i) => {
      const locked = session.locked(i), lines = bonuses(i, session.ranks).join(' · ');
      const need = locked ? twoDigits(officers[i].unlockAfter + 1) : '';
      b.disabled = locked;
      b.dataset.need = need;
      b.setAttribute('aria-pressed', String(i === chosen));
      b.setAttribute('aria-label', officers[i].name + ' · ' + lines + (locked ? ' · nach Mission ' + need : ''));
    });
    $('leader').style.setProperty('--portrait', 'url(' + new URL(portrait(chosen), document.baseURI) + ')');
    text($('leaderName'), officer.name);
    $('epithet').innerHTML = icon(skillIcons[chosen]) + '<span>' + skills[chosen].name + '</span>';
    text($('perks'), bonuses(chosen, session.ranks).join('\n'));
    text($('ability'), describe(chosen) + '. ' + (session.quick ? 'Bereit zu Beginn und in jeder fünften Welle.' : 'Einmal je Einsatz.'));
    const upgrades = [[3, 'LP'], [4, 'Feuerrate']].filter(([slot]) => session.ranks[slot])
      .map(([slot, name]) => '+' + percent(catalog[slot].percent * session.ranks[slot]) + ' ' + name);
    text($('effects'), upgrades.length ? 'Entwicklung: ' + upgrades.join(' · ') : '');
    supplies();
  }
  function mission() {
    const m = session.mission;
    $('orderCard').style.setProperty('--map', 'url(' + new URL(m.map, document.baseURI) + ')');
    text($('orderPlace'), (session.quick ? 'Schnelles Spiel' : (session.trial ? 'Probeeinsatz ' : 'Mission ') + twoDigits(session.level + 1)) + ' · ' + m.sector);
    text($('orderName'), m.title);
    text($('orderHint'), m.assault ? '„Vor“ antippen zum Vorrücken, erneut tippen zum Anhalten. Seitlich ziehen zum Lenken. Im Stand feuert die Truppe schneller.' : '');
    text($('orderBrief'), session.quick ? m.order + ' ' + m.brief : m.order);
    const expected = intel(m);
    $('forces').replaceChildren(...expected.map(({ name, kind, level }) => {
      const item = make('li', { textContent: name });
      item.append(make('i', { textContent: '●'.repeat(level) + '○'.repeat(3 - level) }), make('em', { textContent: arms[bane(kind)] }));
      item.setAttribute('aria-label', `${name}, ${['wenige', 'einige', 'viele'][level - 1]}, am besten ${arms[bane(kind)]}`);
      return item;
    }));
    // What each weapon does to each of them. Closed until someone wants to know.
    $('matchup').open = false;
    $('matchupRows').replaceChildren(...expected.map(({ name, kind }) => make('tr', {}, make('th', { textContent: name, scope: 'row' }), ...change(kind).map((n, i) =>
      make('td', { className: i === bane(kind) ? 'best' : n < 0 ? 'low' : '', textContent: n ? (n > 0 ? '+' : '−') + percent(Math.abs(n)) : 'normal' })))));
    cards.advise(answer(m));
    text($('orderFinale'), m.finale.text);
    introduce(m.novelty);
    text($('orderGoals'), m.stars.map(goal => '★ ' + goalText(goal)).join('  '));
  }
  // The first meeting with a new enemy. A painted picture wins over the drawing.
  function introduce(kind) {
    const card = $('novelty');
    card.hidden = !kind;
    if (!kind) return;
    const { name, text: words, boss } = novelties[kind], [frame, line] = card.children;
    card.classList.toggle('wide', !!boss);
    const picture = pictures[kind] ? make('img', { src: pictures[kind], alt: '' }) : make('canvas', { width: 260, height: 260 });
    frame.replaceChildren(picture);
    if (!pictures[kind]) drawVehicle(picture, kind);
    text(line.children[0], (boss ? 'Boss: ' : 'Neu: ') + name);
    text(line.children[1], words);
  }
  function troopNotes() {
    const level = i => ` ${session.ranks[i]}/${STEPS}`;
    const levels = ['Ranger' + level(0), 'Titan' + level(1) + ' · Ranger' + level(0), 'Colossus' + level(2)];
    cards.note(levels.map((words, i) => 'gegen ' + strengths[i] + '<br>' + words));
  }
  $('probe').hidden = !probe;
  const markStage = choice([...$('stages').children], i => {
    probe.set(stages[i]);
    troopNotes();
    command(squad.leader);
  });
  watchArt(({ ready, failed }) => {
    $('squadStart').disabled = !ready;
    $('retryArt').hidden = !failed;
    text($('artState'), ready ? '' : failed ? 'Truppenbilder konnten nicht geladen werden.' : 'Truppenbilder werden geladen …');
    cards.paint();
    if (!$('novelty').hidden) introduce(session.mission.novelty);
  });
  $('retryArt').onclick = loadArt;
  $('squadStart').onclick = deploy;
  $('squadBack').onclick = () => go(back);

  return {
    section: 'squad',
    title: 'Formation',
    enter({ from = 'region' } = {}) {
      back = from;
      mission();
      command(squad.leader);
      cards.mark(squad.mode);
      markBonus(squad.bonus);
      supply();
      troopNotes();
      if (probe) markStage(stages.indexOf(probe.stage));
      stop = cards.play();
    },
    // Choices count from now on, even when no round follows.
    leave() {
      stop();
      session.keepSquad();
    }
  };
}
