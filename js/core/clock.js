import { STEP } from '../data/rules.js';
import { clamp } from './math.js';
// A fixed simulation rate prevents fast displays from changing fire rates.
// A pause drops elapsed wall time, so returning from the background cannot cause damage.
//
// Browsers may round frame times to whole milliseconds. Comparing 16, 17, 17 ms
// with a 16.67 ms step alternates between 0, 1 and 2 steps per picture. A step
// may therefore run up to a quarter step early. The debt stays exact, so the
// round still lasts as long as before.
const EARLY = .25, SETTLE = 1e-4;

export function createClock(callback) {
  let previous = null,
    debt = 0,
    steps = 0;
  function reset() {
    previous = null;
    debt = 0;
  }
  // pace below 1 plays in slow motion. The steps themselves stay the same.
  function advance(now, pace = 1) {
    if (previous === null) previous = now;
    const elapsed = Math.min(.25, Math.max(0, (now - previous) / 1000)) * pace;
    previous = now;
    debt += elapsed;
    steps = 0;
    const due = Math.floor(debt / STEP + EARLY + 1e-7);
    while (steps < due) {
      debt -= STEP;
      steps++;
      if (callback()) {
        reset();
        return true;
      }
    }
    // Drift back to the middle of the tolerance while the display runs evenly.
    if (steps && Math.abs(elapsed - steps * STEP) < .002) debt -= clamp(debt, -SETTLE, SETTLE);
    return false;
  }
  return {
    reset,
    advance,
    // Zero means the picture on screen is still current.
    get steps() { return steps; }
  };
}
