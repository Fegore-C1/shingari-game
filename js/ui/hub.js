import { $, text, twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { officers, catalog } from '../data/units.js';
import { upgradeCost } from '../save/progress.js';
import { createRadio } from './radio.js';

const squadNames = ['10 Ranger', 'Gemischte Truppe', 'Colossus'];

// The command centre. Things in the picture lead to the other screens.
export function createHub({ session, options, go, deploy }) {
  const scene = $('scene');
  const radio = createRadio(session, () => $('spotRadio').classList.remove('news'));
  let heard = -1;

  const affordable = slots => slots.some(i => {
    const cost = upgradeCost(session.data, i);
    return cost && cost <= (i < 3 ? session.data.cr : session.data.tp);
  });
  function spot(id, news, hint) {
    const button = $(id);
    button.classList.toggle('news', news);
    button.setAttribute('aria-label', button.dataset.name + (news ? ' · ' + hint : ''));
  }
  // The view moves towards the thing that was tapped, then the screen changes.
  let moving = null;
  function dive(button) {
    if (moving) return;
    const open = () => {
      moving = null;
      go(button.dataset.go);
    };
    if (options.calm || !scene.animate) return open();
    const a = scene.getBoundingClientRect(), b = button.getBoundingClientRect();
    scene.style.transformOrigin = (b.x + b.width / 2 - a.x) + 'px ' + (b.y + b.height / 2 - a.y) + 'px';
    moving = scene.animate([{ scale: 1, opacity: 1 }, { scale: 1.5, opacity: .2 }], { duration: 260, easing: 'ease-in' });
    moving.onfinish = open;
  }
  for (const button of scene.querySelectorAll('.spot[data-go]')) button.addEventListener('click', event => {
    event.preventDefault();
    dive(button);
  });
  $('spotRadio').onclick = () => {
    heard = session.level;
    radio.open();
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

  return {
    section: 'hub',
    title: 'Zentrale',
    enter({ intro = false, first = false } = {}) {
      session.toCurrent();
      const { data, squad } = session, m = session.mission;
      text($('tableName'), 'Missionen · ' + twoDigits(session.level + 1) + '/' + missions.length);
      text($('quickInfo'), m.title + ' · ' + officers[squad.leader].name + ' · ' + squadNames[squad.mode]);
      spot('spotDojo', affordable([0, 1, 2]), 'Ausbildung möglich');
      spot('spotLab', affordable([3, 4, 5]), 'Verbesserung möglich');
      spot('spotRadio', heard !== session.level, 'neuer Funkspruch');
      const offered = first || session.onboarding.offered;
      offer(offered);
      if (intro && !offered && !data.stars[0]) {
        heard = 0;
        radio.open();
      }
    },
    leave: () => radio.close()
  };
}
