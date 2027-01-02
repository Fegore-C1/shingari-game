import { $, text, twoDigits } from '../core/dom.js';
import { battery, places } from '../data/scenery.js';
import { pictures } from '../data/pictures.js';
import { regions, regionOf } from '../data/world.js';
import { mapReady } from '../view/ground.js';
import { createAtmosphere } from './atmosphere.js';

// The way into a mission: a painting of the region, then the order over the
// battlefield. A tap goes on at once. A boss has an introduction of his own, and
// whoever tries a mission again knows the place already.
const STAY = 2800, PATIENCE = 900;

export function createVista({ session, options, go }) {
  const picture = $('vistaPicture'), back = $('vistaBack'), weather = createAtmosphere($('vistaWeather'), options), seen = new Set();
  let then = null, timer = 0, visit = 0;

  function leave() {
    clearTimeout(timer);
    weather.stop();
    visit++;
    then = null;
  }
  const next = () => { if (then) go(...then); };
  $('vista').onclick = next;
  window.addEventListener('keydown', event => {
    if (!then || event.repeat || !['Escape', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    next();
  });
  function show(region, small, line, button, own) {
    const place = own || places[region.id];
    text($('vistaKind'), small);
    text($('vistaName'), region.name);
    text($('vistaLine'), line);
    text($('vistaGo'), button);
    const frame = $('vistaScene');
    frame.style.setProperty('--ratio', place.ratio);
    for (const [i, share] of place.pan.entries()) frame.style.setProperty('--pan' + i, share);
    back.src = picture.src = place.picture;
    // Starts the camera again.
    frame.classList.remove('gliding');
    void frame.offsetWidth;
    frame.classList.add('gliding');
    weather.play(place);
  }
  return {
    section: 'vista',
    title: '',
    // Whether the mission that is up opens with its place.
    due: () => !session.quick && !seen.has(session.level) && !pictures[session.mission.look],
    // With a region it is only a look at the place, and leads back to its map.
    enter({ id } = {}) {
      const region = regions.find(r => r.id === id) ?? regionOf(session.level), section = $('vista');
      section.style.setProperty('--stay', STAY / 1000 + 's');
      section.classList.toggle('timed', !id);
      then = id ? ['region', { id }] : ['battle'];
      if (id) return show(region, region.quiet.kind, region.quiet.text, 'Zurück');
      const { mission: m, level } = session, mine = visit;
      seen.add(level);
      show(region, 'Mission ' + twoDigits(level + 1) + ' · Einsatzgebiet', m.sector === region.name ? '' : m.sector, 'Weiter', m.flak ? battery : null);
      // The battlefield loads meanwhile. Without a picture of the place nobody waits.
      mapReady(m.map);
      timer = setTimeout(next, PATIENCE);
      picture.decode().then(() => {
        if (mine !== visit) return;
        clearTimeout(timer);
        timer = setTimeout(next, STAY);
      }, () => {});
    },
    leave
  };
}
