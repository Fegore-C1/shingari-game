import { make, choice } from '../core/dom.js';
import { face } from '../data/pictures.js';
import { officers, growth, troops } from '../data/units.js';
import { drawGroup, playColossus } from './previews.js';

// The four commanders as buttons with their faces.
export function leaderHeads(box, pick) {
  const heads = officers.map((officer, i) => make('button', {
    innerHTML: `<span class="headshot"><img src="${face(i)}" width="320" height="320" alt=""></span><b>${officer.name}</b>`,
    onclick: () => pick(i)
  }));
  box.replaceChildren(...heads);
  return heads;
}

// The three starting troops as cards, used by the formation and the introduction.
export const gains = { recruitment: 'Nachschubtempo', damage: 'Schaden', hp: 'LP', rate: 'Feuerrate' };
// The bonuses of a commander with everything he has learned so far.
export function bonuses(leader, ranks) {
  const own = growth(leader, ranks), total = key => officers[leader][key] + Math.round(100 * own[key]);
  return Object.keys(gains).filter(total).map(key => '+' + total(key) + ' % ' + gains[key]);
}

export function troopCards(box, pick) {
  const cards = troops.map(name => make('button', { innerHTML: `<em hidden>Im Vorteil</em><canvas width="170" height="130"></canvas><b>${name}</b><sub></sub>` }));
  const pictures = cards.map(b => b.querySelector('canvas'));
  box.replaceChildren(...cards);
  return {
    mark: choice(cards, pick),
    // Which one has the advantage in this mission.
    advise(best) {
      cards.forEach((b, i) => { b.querySelector('em').hidden = i !== best; });
    },
    note(lines) { cards.forEach((b, i) => { b.querySelector('sub').innerHTML = lines[i]; }); },
    paint() {
      drawGroup(pictures[0], 'swarm');
      drawGroup(pictures[1], 'mixed');
    },
    // Returns a function that stops the moving picture.
    play: () => playColossus(pictures[2])
  };
}
