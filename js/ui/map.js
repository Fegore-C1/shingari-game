import { $, text, make, twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { overview, regions, levelsOf, regionOf } from '../data/world.js';
import { drawRelief } from './hologram.js';

// A picture that failed without a connection gets another try with the next visit.
export function show(picture, file) {
  if (picture.getAttribute('src') !== file || picture.complete && !picture.naturalWidth) picture.src = file;
}
// All places on a map are shares of the picture, so they stay on their spot.
export function put(node, [x, y]) {
  node.style.left = 100 * x + '%';
  node.style.top = 100 * y + '%';
  return node;
}

// The whole coast with its six regions. The mission that is up stays as it is.
export function createMap({ session, go }) {
  const areas = regions.map(region => {
    const state = make('span'), node = make('button', { className: 'area' }, make('i'), make('b', { textContent: region.short ?? region.name }), state);
    node.onclick = () => go('region', { id: region.id, arrive: true });
    return { region, state, node: put(node, region.at) };
  });
  $('areas').replaceChildren(...areas.map(area => area.node));
  $('mapNext').onclick = () => {
    session.level = session.next;
    go('region', { arrive: true });
  };
  function enter() {
    const { next, finished, data } = session, ahead = regionOf(next);
    show($('worldPicture'), overview);
    drawRelief($('worldRelief'), $('worldPicture'));
    for (const { region, state, node } of areas) {
      const own = levelsOf(region), won = own.filter(i => data.goals[i]).length, here = region === ahead && !finished;
      const words = region.quiet ? region.quiet.kind : `${won}/${own.length} gesichert`;
      text(state, region.quiet ? '' : words);
      node.classList.toggle('next', here);
      node.classList.toggle('civil', !!region.quiet);
      node.setAttribute('aria-label', region.name + ', ' + words + (here ? ', hier ist der nächste Einsatz' : ''));
    }
    text($('mapNext'), (finished ? 'Noch einmal: ' : 'Weiter: ') + twoDigits(next + 1) + ' ' + missions[next].title);
    // The picture most players open next.
    new Image().src = ahead.map;
  }
  return { section: 'map', title: 'Gesamtkarte', enter };
}
