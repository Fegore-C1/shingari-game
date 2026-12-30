import { rate } from '../data/goals.js';
import { missions } from '../data/missions.js';
import { catalog } from '../data/units.js';
import { timeLimit } from '../data/rules.js';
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

// levels: training and research. goals: reached star goals of each mission as bits
// 1, 2, 4, the first one is the victory. best: best scores.
export function readProgress(storage) {
  const data = JSON.parse(storage.getItem(KEYS.progress)) ?? { cr: 0, tp: 1, levels: [] };
  if (!valid(data.cr) || !valid(data.tp) || !Array.isArray(data.levels) || data.levels.some(v => !valid(v) || v > 4) || data.levels.length > catalog.length) throw new Error('Invalid progress');
  return {
    cr: data.cr,
    tp: data.tp,
    levels: vector(data.levels, catalog.length, 4),
    goals: vector(data.goals, missions.length, 7),
    best: vector(data.best, missions.length, Number.MAX_SAFE_INTEGER)
  };
}

export function writeProgress(storage, progress) {
  storage.setItem(KEYS.progress, JSON.stringify(progress));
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
  const reward = won ? 100 : Math.floor(Math.min(1, s.t / timeLimit(s.mission)) * 50);
  const points = won ? 2 : Number(s.t >= 45);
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
  return s.settled = {
    ...result,
    first,
    // Goals reached for the first time and all of them so far.
    fresh: result.goals & ~before,
    reached: profile.goals[i],
    best: profile.best[i]
  };
}
const credits = [60, 100, 150, 210],
  tech = [1, 2, 3, 4];

export function upgradeCost(profile, index) {
  if (!Number.isInteger(index) || !catalog[index]) return;
  return (index < 3 ? credits : tech)[profile.levels[index]];
}

export function purchase(profile, index) {
  const cost = upgradeCost(profile, index);
  const currency = index < 3 ? 'cr' : 'tp';
  if (!cost || profile[currency] < cost) return false;
  profile[currency] -= cost;
  profile.levels[index]++;
  return true;
}
