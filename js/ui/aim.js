import { $ } from '../core/dom.js';
import { MORTAR } from '../data/supports.js';
import { bestPlace, shellPlace } from '../sim/support.js';

// Aiming the own mortar. Two ways lead to the same order: tap the button and
// then the field, or pull the finger from the button onto the field and let go.
const PULL = 22;          // pixels until a touch of the button counts as pulling
const LIFT = 74;          // the mark lies above the finger that hides the place
const PACE = .35;         // the round slows down while aiming ...
const PATIENCE = 2500;    // ... for so many milliseconds per use, however often one starts

export function createAim(field, { round, send }) {
  const button = $('bar').querySelector('.s' + MORTAR);
  let pointer = null, from = null, pulled = false, started = 0, left = 0, owner = null, uses = 0;

  function begin(s) {
    if (s.aiming) return;
    const { x, y } = bestPlace(s);
    s.aiming = { x, y, valid: true };
    started = performance.now();
    if (owner === s && uses === s.kit[MORTAR]) return;
    [owner, uses, left] = [s, s.kit[MORTAR], PATIENCE];
  }
  function cancel(s) {
    if (!s?.aiming) return;
    s.aiming = null;
    left -= performance.now() - started;
  }
  const place = (s, event) => {
    const box = field.getBoundingClientRect();
    return shellPlace(s, { x: (event.clientX - box.left) * 450 / box.width, y: (event.clientY - box.top) * 800 / box.height - LIFT });
  };
  // Back on the instruments the finger takes the order back.
  const inside = event => event.clientY < $('bar').getBoundingClientRect().top;

  button.addEventListener('pointerdown', event => {
    if (!round()?.kit[MORTAR] || pointer !== null) return;
    pointer = event.pointerId;
    from = [event.clientX, event.clientY];
    pulled = false;
    button.setPointerCapture(pointer);
  });
  button.addEventListener('pointermove', event => {
    const s = round();
    if (!s || pointer !== event.pointerId) return;
    if (!pulled && Math.hypot(event.clientX - from[0], event.clientY - from[1]) < PULL) return;
    pulled = true;
    begin(s);
    if (inside(event)) s.aiming = place(s, event);
  });
  button.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    const s = round();
    if (!pulled || !s?.aiming) return;
    // Let go over the instruments, beside the field or on the own squad: nothing
    // is fired and nothing used up.
    const goal = place(s, event);
    if (inside(event) && goal.valid) send('mortar', goal);
    else cancel(s);
  });
  button.addEventListener('pointercancel', event => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    if (pulled) cancel(round());
  });
  // A finished pull also ends in a click. That one is not a tap.
  button.addEventListener('click', event => {
    if (!pulled) return;
    pulled = false;
    event.stopImmediatePropagation();
  }, true);

  return {
    cancel,
    // A tap opens the choice of a place, a second one closes it.
    toggle(s) {
      if (s.aiming) cancel(s);
      else if (s.kit[MORTAR]) begin(s);
    },
    pace: s => s.aiming && performance.now() - started < left ? PACE : 1
  };
}
