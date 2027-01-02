import { $, text, twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { arms, chiefSlot, officers } from '../data/units.js';
import { hub, places } from '../data/scenery.js';
import { regionOf } from '../data/world.js';
import { upgradeCost } from '../save/progress.js';
import { createAtmosphere } from './atmosphere.js';


// The command centre: the table in the picture leads straight into the mission that
// is up. Below it the rooms, then the two ways to play: the campaign and the quick game.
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
  $('spotTable').onclick = deploy;
  // The view moves towards the table, then the map opens.
  let moving = null;
  $('career').onclick = () => {
    if (moving) return;
    const open = () => {
      moving = null;
      go('map');
    };
    if (options.calm || !scene.animate) return open();
    moving = scene.animate([{ scale: 1, opacity: 1 }, { scale: 1.5, opacity: .2 }], { duration: 260, easing: 'ease-in' });
    moving.onfinish = open;
  };
  // The first decision of a new player takes the place of everything else to play.
  function offer(shown) {
    $('offer').hidden = !shown;
    $('modes').hidden = $('spotTable').hidden = shown;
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
      text($('tableInfo'), 'Ausrücken · ' + (m.flak ? 'Flugabwehr' : officers[squad.leader].name + ' · ' + arms[squad.mode]));
      text($('tableName'), twoDigits(session.level + 1) + ' ' + m.title);
      text($('careerInfo'), `${safe} von ${missions.length} gesichert`);
      $('careerShare').style.setProperty('--share', 100 * safe / missions.length + '%');
      const { wave } = session.records.best.stand;
      text($('quickInfo'), wave ? 'Rekord Welle ' + wave : 'Nachhut · Flugabwehr');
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
