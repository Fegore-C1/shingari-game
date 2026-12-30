import { STEP } from '../data/rules.js';
import { drill, weapons } from '../data/flak.js';
import { alive, createFlak } from './flak.js';

// The exercise at the gun: the same rules and controls as in the mission, one
// lesson after the other. Nobody attacks, nothing runs out, there is no clock.
const { lessons } = drill, PRAISE = 1.3;
const targets = { gun: [['scout', 12, 15]], heat: [['striker', -10, 16]], rocket: [['striker', 16, 15]], guided: [['striker', -20, 18]], wave: [['scout', -18, 14], ['scout', 4, 21], ['scout', 26, 15]] };

export function createDrill({ seed = 4100, assist = 1 } = {}) {
  const b = createFlak({ drill: true, seed, assist }), { s } = b;
  const d = s.lesson = { step: 0, left: 0, right: 0, done: 0 };

  function begin() {
    s.landed = s.struck = null;
    s.cooled = false;
    d.done = 0;
    for (const target of targets[lessons[d.step].key] ?? []) b.spawn(...target, true);
  }
  function achieved() {
    const { key } = lessons[d.step];
    d.left = Math.min(d.left, s.x);
    d.right = Math.max(d.right, s.x);
    if (key === 'look') return d.left < -35 && d.right > 35;
    if (key === 'heat') return s.cooled;
    if (key === 'rocket' || key === 'guided') return s.landed === key;
    return key !== 'assist' && !s.foes.some(alive);
  }
  function advance() {
    s.foes.length = 0;
    if (++d.step >= lessons.length) { s.result = 'win'; return; }
    begin();
  }
  begin();
  return {
    ...b,
    // The choice of help is a lesson of its own.
    choose(index) {
      b.help(index);
      if (lessons[d.step]?.key === 'assist' && !d.done) d.done = s.t || STEP;
    },
    step(input) {
      if (s.result) return true;
      b.step(input);
      for (const kind of ['rocket', 'guided']) if (!s.ammo[kind]) s.ammo[kind] = weapons[kind].count;
      if (d.done) {
        if (s.t - d.done > PRAISE) advance();
        return !!s.result;
      }
      // Whoever shot the target too early gets a new one.
      const { key } = lessons[d.step];
      if (achieved()) d.done = s.t;
      else if (['heat', 'rocket', 'guided'].includes(key) && !s.foes.some(alive)) b.spawn(...targets[key][0], true);
      return false;
    }
  };
}
