import { skills } from '../data/skills.js';

// What the abilities of the commanders change. Other modules only ask for a
// factor: 1 as long as nothing runs.
const [COORDINATE, GUARD, SCOUT, INTERCEPT] = [0, 1, 2, 3];

export function initSkill(s, leader) {
  s.skill = { leader, left: 1, at: -99, until: -99, blocked: -99 };
}
const running = (s, leader) => s.skill.leader === leader && s.t < s.skill.until;

// First row of the squad. During an advance it stands further up.
const frontRow = s => 571 - (s.front?.rise || 0);
export const interceptLine = s => frontRow(s) - skills[INTERCEPT].reach;
// A machine counts with its lowest point.
const isClose = (s, f) => (f.foot ?? f.y) > interceptLine(s);

export const drill = s => running(s, COORDINATE) ? skills[COORDINATE].damage : 1;
export const pace = s => running(s, COORDINATE) ? skills[COORDINATE].speed : 1;
export const taken = s => running(s, GUARD) ? skills[GUARD].taken : 1;
// "own" is true for shots of the troops, false for supports.
export const exposure = (s, f, own) => running(s, SCOUT) ? f.marked > s.t ? skills[SCOUT].marked : 1
  : own && running(s, INTERCEPT) && isClose(s, f) ? skills[INTERCEPT].close : 1;

export function useSkill(s, tell) {
  const k = s.skill;
  if (!k.left || s.result) return false;
  const { name, seconds } = skills[k.leader];
  k.left--;
  k.at = s.t;
  k.until = s.t + seconds;
  tell(name + ' · ' + seconds + ' Sekunden', 1.8);
  return true;
}

const light = f => !f.boss && !f.station && !f.tank && !f.boat && !f.elite && f.k !== 2;
export function updateSkill(s) {
  // The drone marks whoever is in sight, also those who arrive later.
  if (running(s, SCOUT) && s.t > s.skill.at + skills[SCOUT].delay) for (const f of s.foes) f.marked = s.skill.until;
  if (running(s, INTERCEPT)) for (const f of s.foes) if (f.stopped !== s.skill.at && light(f) && isClose(s, f)) {
    f.stopped = s.skill.at;
    f.held = s.t + skills[INTERCEPT].hold;
  }
}
