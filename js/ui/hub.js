import { $, text } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { chiefSlot, officers } from '../data/units.js';
import { hub, places } from '../data/scenery.js';
import { regionOf } from '../data/world.js';
import { upgradeCost } from '../save/progress.js';
import { createAtmosphere } from './atmosphere.js';

const squadNames = ['10 Ranger', 'Gemischte Truppe', 'Colossus'];

// The command centre: the table in the picture leads to the missions, the rooms
// below it to the other screens.
export function createHub({ session, options, radio, go, deploy }) {
  const scene = $('scene'), weather = createAtmosphere($('sceneWeather'), options);

  const affordable = slots => slots.some(i => {
    const cost = upgradeCost(session.data, i);
    return cost && cost <= (i < 3 ? session.data.cr : session.data.tp);
  });
  function room(id, news, hint) {
    const button = $(id);
    button.classList.toggle('news', news);
    button.setAttribute('aria-label', button.dataset.name + (news ? ' · ' + hint : ''));
  }
  // The view moves towards the table, then the map opens.
  let moving = null;
  $('spotTable').onclick = () => {
    if (moving) return;
    const open = () => {
      moving = null;
      go('map');
    };
    if (options.calm || !scene.animate) return open();
    moving = scene.animate([{ scale: 1, opacity: 1 }, { scale: 1.5, opacity: .2 }], { duration: 260, easing: 'ease-in' });
    moving.onfinish = open;
  };
  $('quick').onclick = deploy;
  // The first decision of a new player takes the place of the start button.
  function offer(shown) {
    $('offer').hidden = !shown;
    $('quick').hidden = shown;
  }
  $('offerSkip').onclick = () => {
    session.onboarding.set('skipped');
    go('squad', { from: 'hub' });
  };

  // Each new mission calls once. The logo and the first decision come before.
  function call() {
    const level = session.finished ? missions.length : session.level;
    if (!options.calls || level <= options.heard) return;
    options.set('heard', level);
    radio.open($('hub'), level);
  }

  return {
    section: 'hub',
    title: 'Zentrale',
    enter({ covered = false, first = false } = {}) {
      session.toCurrent();
      const { squad } = session, m = session.mission;
      const safe = session.data.goals.filter(Boolean).length;
      text($('tableName'), `Missionen · ${safe}/${missions.length} gesichert`);
      $('tableShare').style.setProperty('--share', 100 * safe / missions.length + '%');
      text($('quickInfo'), m.title + ' · ' + (m.flak ? 'Flugabwehr' : officers[squad.leader].name + ' · ' + squadNames[squad.mode]));
      room('spotDojo', affordable([0, 1, 2]), 'Ausbildung möglich');
      room('spotLab', affordable([3, 4, chiefSlot(squad.leader)]), 'Verbesserung möglich');
      const offered = first || session.onboarding.offered;
      offer(offered);
      if (!offered && !covered) call();
      weather.play(hub);
      // The first picture on the way into the mission.
      new Image().src = places[regionOf(session.level).id].picture;
    },
    leave() {
      radio.close();
      weather.stop();
    }
  };
}
