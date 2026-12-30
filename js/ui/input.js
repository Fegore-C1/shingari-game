import { clamp } from '../core/math.js';
import { MORTAR } from '../data/supports.js';
import { afloat, boatAt } from '../sim/boats.js';
import { moduleAt } from '../sim/siege.js';

const steering = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up' };

// The key goes through the weapons and the hull of a boss, or from one
// boat to the next.
function nextMark(s) {
  if (s.fleet && !s.boss) {
    const list = s.fleet.list.filter(afloat);
    return list[(list.indexOf(s.focus) + 1) % list.length];
  }
  if (!s.boss?.modules) return undefined;
  const list = [...Object.keys(s.boss.modules).filter(key => !s.boss.modules[key].broken), 'hull'], at = list.indexOf(s.mark);
  return at === list.length - 1 ? s.mark : list[at + 1];
}

// Turns fingers, mouse and keys into the three inputs of a round: target,
// axis and forward. "round" returns the running round or null.
export function createInput(field, { round, send, pause }) {
  const held = new Set();
  let pointer = null, startX = 0, startY = 0, pushing = false, aimed = false, tapped = false;
  const name = event => event.key.length === 1 ? event.key.toLowerCase() : event.key;

  function spot(event) {
    const box = field.getBoundingClientRect();
    return { x: (event.clientX - box.left) * 450 / box.width, y: (event.clientY - box.top) * 800 / box.height };
  }
  function move(event) {
    const s = round();
    if (!s || pointer !== event.pointerId) return;
    // While a shell is being aimed a tap gives the place and pulling steers. The
    // same holds for a tap on a rolling boss or a boat.
    if ((aimed || tapped) && Math.hypot(event.clientX - startX, event.clientY - startY) < 14) return;
    aimed = tapped = false;
    const box = field.getBoundingClientRect();
    s.target = clamp((event.clientX - box.left) * 450 / box.width, 37, 413);
    // Pulling up also advances, unless the squad already marches on its own.
    pushing = !!s.front && !s.front.auto && startY - event.clientY > 32;
  }
  field.onpointerdown = event => {
    if (!round() || pointer !== null) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    aimed = !!round().aiming;
    tapped = !aimed && (moduleAt(round(), spot(event)) ?? boatAt(round(), spot(event))) !== undefined;
    field.setPointerCapture(pointer);
    move(event);
  };
  field.onpointermove = move;
  field.onpointercancel = field.onpointerup = field.onlostpointercapture = event => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    pushing = false;
    if (event.type !== 'pointerup') return;
    const place = spot({ clientX: startX, clientY: startY });
    if (aimed) send('mortar', place);
    if (tapped) send('mark', place);
  };
  window.addEventListener('keydown', event => {
    const s = round();
    if (!s) return;
    const key = name(event);
    if (key === 'Escape' && s.aiming) return send('action', MORTAR);
    if (key === 'Escape') return pause();
    if (steering[key]) {
      held.add(steering[key]);
      event.preventDefault();
    }
    if (event.repeat) return;
    if (key === ' ') {
      // The focused button would react to the space bar as well.
      event.preventDefault();
      send('march');
    }
    if (key === 'n') send('toggleCall');
    if (key === '5') send('skill');
    if (key === '6') send('action', MORTAR);
    if (key === 'm') send('mark', nextMark(s));
    // Without a pointer the suggested place is the target.
    if (key === 'Enter' && s.aiming) {
      event.preventDefault();
      if (s.aiming.valid) send('mortar', s.aiming);
    }
    if (/^[1-4]$/.test(key)) send(s.choosingCargo ? 'choice' : 'action', Number(key) - 1);
  });
  window.addEventListener('keyup', event => held.delete(steering[name(event)]));
  return {
    axis: () => Number(held.has('right')) - Number(held.has('left')),
    forward: () => pushing || held.has('up'),
    stopPushing() { pushing = false; },
    release() {
      held.clear();
      pointer = null;
      pushing = false;
    }
  };
}
