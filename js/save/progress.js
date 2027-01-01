import { rate } from '../data/goals.js';
import { missions } from '../data/missions.js';
import { catalog, STEPS } from '../data/units.js';
import { KEYS } from './storage.js';

const valid = n => Number.isSafeInteger(n) && n >= 0;

function vector(values, size, max) {
  return Array.from({
    length: size
  }, (_, i) => {
    const v = values?.[i];
    return valid(v) && v <= max ? v : 0;
  });
}

// Format of the saved text in the field "v". Nothing that was bought or won gets lost.
//   none: the improvements had four big steps, each of them is worth two of ten now
//   2: seventeen missions. The air defence came in as the twelfth, what was won
//      from there on moves one place further
const VERSION = 3, OLD_STEPS = 4, FLAK = 11;
const widened = list => Array.isArray(list) && list.length > FLAK ? [...list.slice(0, FLAK), 0, ...list.slice(FLAK)] : list;
function upgraded(data) {
  if (data.v === VERSION) return data;
  if (![undefined, 2].includes(data.v) || !Array.isArray(data.levels)) throw new Error('Unknown progress');
  let { levels } = data;
  if (!data.v) {
    if (levels.some(v => v > OLD_STEPS)) throw new Error('Unknown progress');
    levels = levels.map(v => 2 * v);
  }
  return { ...data, levels, goals: widened(data.goals), best: widened(data.best) };
}

// levels: training and research, see catalog in data/units.js. goals: reached star goals of each mission as bits
// 1, 2, 4, the first one is the victory. best: best scores.
// runs, wins: finished rounds and victories of each mission, tries: rounds until the first
// victory, time: seconds in battle. Counted since Testversion 15, 0 stands for unknown.
export function readProgress(storage) {
  const data = upgraded(JSON.parse(storage.getItem(KEYS.progress)) ?? { v: VERSION, cr: 0, tp: 1, levels: [] });
  if (!valid(data.cr) || !valid(data.tp) || !Array.isArray(data.levels) || data.levels.some(v => !valid(v) || v > STEPS) || data.levels.length > catalog.length) throw new Error('Invalid progress');
  return {
    cr: data.cr,
    tp: data.tp,
    levels: vector(data.levels, catalog.length, STEPS),
    goals: vector(data.goals, missions.length, 7),
    ...Object.fromEntries(['best', 'runs', 'wins', 'tries'].map(key => [key, vector(data[key], missions.length, Number.MAX_SAFE_INTEGER)])),
    time: valid(data.time) ? data.time : 0
  };
}

// The form that is stored and carried in a backup.
export const packed = progress => ({ v: VERSION, ...progress });
export function writeProgress(storage, progress) {
  storage.setItem(KEYS.progress, JSON.stringify(packed(progress)));
}

// "temporary" means that nothing can be saved, or that the saved text is damaged
// and must not be overwritten.
export function loadProfile(storage) {
  try {
    return { data: readProgress(storage), temporary: !!storage.temporary };
  } catch {
    return { data: readProgress({ getItem: () => null }), temporary: true };
  }
}

const count = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2);
// Stars of every mission. None means that it is still to be won.
export const starsOf = profile => profile.goals.map(count);

export function report(s) {
  if (!s.result) throw new Error('Battle not finished');
  const won = s.result === 'win';
  // A defeat pays for the part of the order that was done, not for waiting.
  const reward = won ? 100 : Math.floor(50 * Math.min(1, s.share));
  const points = won ? 2 : Number(s.share >= .5);
  // Goals count one by one: bit 1 for the order, 2 and 4 for the others.
  const goals = won ? rate(s).reduce((bits, goal, i) => bits + (goal.met ? 1 << i : 0), 0) : 0;
  const stars = count(goals);
  let score = Math.min(4500, s.kills * 30);
  if (!s.level) score = 10 * Math.floor(s.t) + 100 * s.kills;
  else if (won) score = 5000 + Math.max(0, 7500 - 50 * Math.floor(s.t) - 150 * s.loss) + 5 * s.kills;
  return {
    reward,
    points,
    stars,
    goals,
    score
  };
}

export function settle(profile, s) {
  if (s.settled) return s.settled;
  if (s.practice) return s.settled = { practice: true };
  const result = report(s);
  const i = s.level;
  const before = profile.goals[i], first = result.stars > 0 && !before;
  profile.cr += result.reward;
  profile.tp += result.points;
  profile.best[i] = Math.max(profile.best[i], result.score);
  profile.goals[i] |= result.goals;
  profile.runs[i]++;
  profile.time += Math.round(s.t);
  if (s.result === 'win') profile.wins[i]++;
  // A mission won before the counting began has no first victory to report.
  if (first) profile.tries[i] = profile.runs[i];
  return s.settled = {
    ...result,
    first,
    // The next mission is new to the player.
    opens: first && i + 1 < missions.length && !profile.goals[i + 1],
    // Goals reached for the first time and all of them so far.
    fresh: result.goals & ~before,
    reached: profile.goals[i],
    best: profile.best[i]
  };
}

// The price of the next step, undefined at the top. Troops cost credits, all the rest
// tech points.
export const upgradeCost = (profile, index) => catalog[index]?.price[profile.levels[index]];

export function purchase(profile, index) {
  const cost = upgradeCost(profile, index);
  const currency = index < 3 ? 'cr' : 'tp';
  if (!cost || profile[currency] < cost) return false;
  profile[currency] -= cost;
  profile.levels[index]++;
  return true;
}
