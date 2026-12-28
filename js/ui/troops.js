import { make, choice } from '../core/dom.js';
import { face } from '../data/pictures.js';
import { officers } from '../data/units.js';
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
const troops = ['10 Ranger', '2 Titanen + 4 Ranger', '1 Colossus'];
const gains = [['recruitment', 'Rekrutierung'], ['damage', 'Schaden'], ['hp', 'LP'], ['rate', 'Feuerrate']];
export const bonuses = officer => gains.filter(([key]) => officer[key]).map(([key, name]) => '+' + officer[key] + ' % ' + name);

export function troopCards(box, pick) {
  const cards = troops.map(name => make('button', { innerHTML: `<canvas width="170" height="130"></canvas><b>${name}</b><sub></sub>` }));
  box.replaceChildren(...cards);
  return {
    mark: choice(cards, pick),
    note(lines) { cards.forEach((b, i) => { b.querySelector('sub').innerHTML = lines[i]; }); },
    paint() {
      drawGroup(cards[0].firstChild, 'swarm');
      drawGroup(cards[1].firstChild, 'mixed');
    },
    // Returns a function that stops the moving picture.
    play: () => playColossus(cards[2].firstChild)
  };
}
