import { clamp } from '../core/math.js';
import { hurt, bury, own } from './harm.js';

// Announced mortar fire. Every area is marked
// on the ground before it is hit, and every pattern leaves room for the whole
// squad. missions.js names the patterns and their pace for each mission.
export const STRIKE = Object.freeze({
  first: 13,         // seconds until the first one
  wait: 1.7,         // from the mark to the impact
  damage: 26,        // a fresh ranger survives one hit
  foe: 60,           // enemies in the area are hit as well
  grouping: .5       // pause between the steps of a barrage
});

// Areas as [x, half width, delay]. "x" is the place of the squad.
export const patterns = {
  // On the squad itself.
  single: x => [[x, 61, 0]],
  // On the squad and beside it. The way out is the wider side.
  pair: x => x < 225 ? [[x, 61, 0], [Math.max(20, x - 125), 61, 0]] : [[x, 61, 0], [Math.min(430, x + 125), 61, 0]],
  // Both edges. The middle stays free.
  pincer: () => [[62, 66, 0], [388, 66, 0]],
  // The half of the road the squad stands on. For the narrow roads of an advance.
  half: x => [[x < 225 ? 152 : 298, 70, 0]],
  // Runs from the far edge towards the squad and stops before the other edge.
  barrage: x => [0, 1, 2].map(i => [x < 225 ? 390 - 88 * i : 60 + 88 * i, 47, i * STRIKE.grouping])
};

export function initStrikes(s) {
  const plan = s.mission.strikes;
  // Its own random numbers: a new pattern leaves the enemies of a seed alone.
  s.strikes = plan ? { ...plan, list: [], next: STRIKE.first, count: 0, avoided: 0, seed: s.seed % 9973 + 11 } : null;
}

function choose(k) {
  k.seed = k.seed * 16807 % 2147483647;
  // The first two are always the simple first one.
  return k.count < 2 ? k.moves[0] : k.moves[k.seed % k.moves.length];
}

function impact(s, z, flash) {
  const y = 615 - (s.front?.rise || 0);
  flash(z.x, y, z.half + 23, '#ff4328');
  // Whoever still walks up behind the marked area is out of reach.
  const struck = own(s).filter(a => Math.abs(a.x - z.x) < z.half && !(a.guest && a.y > y + 81));
  for (const a of struck) hurt(s, a, z.damage ?? STRIKE.damage, z.harm ?? 'strike');
  for (const f of s.foes) if (!f.station && !f.boss && !f.tank && f.y > y - 75 && Math.abs(f.x - z.x) < z.half) f.hp -= STRIKE.foe;
  if (!struck.some(a => !a.guest) && z.aimed) s.strikes.avoided++;
  bury(s);
}

export function updateStrikes(s, tell, flash) {
  const k = s.strikes;
  k.list = k.list.filter(z => {
    // The mark of a destroyed tank disappears.
    if (z.source?.hp <= 0) return false;
    if (z.at > s.t) return true;
    if (z.source) Object.assign(z.source, { shotAt: s.t, shotTargetX: z.x, shotTargetY: 615 - (s.front?.rise || 0), aim: null });
    impact(s, z, flash);
    return false;
  });
  if (s.t < k.next || k.list.length) return;
  // Never together with a sniper or a mounted gun. A boss fires salvos of its own.
  if (s.mission.siege || s.foes.some(f => f.station && f.aim)) return;
  const x = clamp(s.x, 62, 388);
  k.list = patterns[choose(k)](x).map(([at, half, delay]) => ({ x: at, half, wait: STRIKE.wait + delay, at: s.t + STRIKE.wait + delay, aimed: Math.abs(at - s.x) < half }));
  if (!k.count++) tell('Mörser · Markierung verlassen', 2);
  k.next = s.t + k.every;
}
