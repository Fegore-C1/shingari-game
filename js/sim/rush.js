import { STEP } from '../data/rules.js';
import { clamp } from '../core/math.js';
import { weapons } from '../data/flak.js';
import { rush } from '../data/quick.js';
import { alive, createFlak } from './flak.js';

// The quick game at the gun: the same weapons as in the mission against the clock.
// Whoever hits quickly gets more to shoot at and more points for each of them.
export const factor = streak => Math.min(rush.limit, 1 + rush.bonus * streak);
const share = streak => Math.min(1, streak / (rush.every * (rush.most - rush.room)));

export function createRush({ seed = 6100, assist = 1 } = {}) {
  const b = createFlak({ mission: rush, free: true, seed, assist, stock: rush.stock, haste: rush.haste }), { s } = b;
  s.most = rush.full;
  const tell = (msg, tone) => Object.assign(s, { msg, until: s.t + 1.2, tone });
  const r = s.rush = { points: 0, streak: 0, top: 0, left: rush.seconds, sent: 0, next: .4, pop: null };
  let fallen = 0, lost = 0, harm = s.base.hp;
  // Its own random numbers, so the spread of the gun does not change who comes.
  let chance = seed % 7919 + 13;
  const random = () => (chance = chance * 16807 % 2147483647) / 2147483647;
  const room = () => Math.min(rush.most, rush.room + Math.floor(r.streak / rush.every));

  function arrive() {
    // Every fourth crosses the sky, every sixth is a heavy one, none of them at first.
    const n = ++r.sent, kind = n > 5 && n % 6 === 0 ? 'striker' : n > 3 && n % 4 === 0 ? 'jet' : 'scout';
    // Not too far from the sight, and not where somebody is already.
    const taken = s.foes.filter(alive);
    let x = 0, y = 0;
    for (let i = 0; i < 6; i++) {
      x = clamp(s.x + (random() - .5) * 92, -72, 72);
      y = 9 + random() * 17;
      if (!taken.some(f => Math.hypot(f.home - x, f.high - y) < 16)) break;
    }
    b.spawn(kind, kind === 'jet' ? (random() < .5 ? -1 : 1) : x, kind === 'jet' ? 15 + random() * 10 : y);
  }
  function load(kind) {
    if (s.ammo[kind] === rush.full[kind]) return;
    s.ammo[kind]++;
    tell(weapons[kind].name + ' +1', 'good');
  }
  function count(list) {
    list.forEach((f, i) => {
      r.streak++;
      r.top = Math.max(r.top, r.streak);
      const points = Math.round((rush.points[f.kind] * factor(r.streak - 1) + (i ? rush.extra : 0)) / 10) * 10;
      r.points += points;
      r.pop = { points, x: f.x, y: f.y, at: s.t };
      if (r.streak % rush.earn === 0) load('rocket');
      if (f.kind === 'striker') load('guided');
    });
  }

  return {
    ...b,
    step(input) {
      if (s.result) return true;
      const before = s.foes.filter(alive);
      b.step(input);
      if (s.kills > fallen) count(before.filter(f => f.hp <= 0));
      // A target that gets away or a hit on the base ends the row.
      if (s.escaped > lost || s.base.hp < harm) {
        if (r.streak > 2) tell('Serie vorbei · ' + r.streak + ' in Folge', 'bad');
        r.streak = 0;
      }
      [fallen, lost, harm] = [s.kills, s.escaped, s.base.hp];
      // The base is not what this is about, it never falls here.
      s.base.hp = harm = s.base.full;
      if (s.t >= r.next && s.foes.filter(alive).length < room()) {
        arrive();
        const [slow, fast] = rush.gap;
        r.next = s.t + slow + (fast - slow) * share(r.streak);
      }
      r.left = Math.max(0, rush.seconds - s.t);
      if (r.left < STEP / 2) { s.result = 'done'; s.share = 1; }
      return !!s.result;
    }
  };
}
