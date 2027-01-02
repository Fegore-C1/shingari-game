import { assaultProgress, assaultGoal } from './assault.js';
import { RELAY_KILLS, timeLimit } from '../data/rules.js';
import { clamp } from '../core/math.js';
import { finaleText } from './finale.js';
import { kept } from './assets.js';
import { afloat } from './boats.js';
import { SINKING } from './cruiser.js';
import { course, lessons } from '../data/course.js';

export function progress(s) {
  if (s.course) return s.course.step / lessons.length;
  if(s.front) return assaultProgress(s);
  const {
    goal,
    target
  } = s.mission;
  switch (goal) {
    case 'rescue':
    case 'shore':
      return Math.min(1, s.t / target);
    case 'clear':
    case 'relays':
      return Math.min(1, s.kills / target);
    case 'passage':
    case 'hold':
    case 'works':
    case 'ferry':
      return s.travel / target;
    case 'sweep':
      return cleared(s);
    // Nothing to fulfil: the share is that of the wave.
    case 'stand':
      return s.stand.fighting ? .99 * s.kills / Math.max(1, s.kills + s.stand.left + s.foes.length) : 0;
    case 'boss':
      return s.fleet ? sunk(s) : clamp(1 - s.boss.hp / s.boss.full, 0, 1);
    default:
      throw new Error('Unknown objective: ' + goal);
  }
}

// Nobody passes while attackers stand right in front of the squad.
const LINE = 470;
export const blockedWay = s => s.foes.some(f => !f.station && !f.boss && f.hp > 0 && f.y > LINE);
// Whoever stands at the ramp of the ferry holds up everyone who wants aboard.
export const RAMP = Object.freeze({ half: 62, top: 392, bottom: 505 });
export const rampBlocked = s => s.foes.some(f => !f.boat && f.hp > 0 && Math.abs(f.x - s.assets[0].x) < RAMP.half && f.y > RAMP.top && f.y < RAMP.bottom);
// Share of all boats of the plan that are done with, the rest is for the soldiers
// they left behind.
const planned = ({ boats, finale }) => boats.waves.reduce((n, [, list]) => n + list.length, 0) + finale.berths.length;
const pending = s => planned(s.mission) - s.fleet.sent + s.fleet.list.filter(afloat).length;
function cleared(s) {
  const left = pending(s);
  return left ? .96 * (1 - left / planned(s.mission)) : ashore(s) ? .97 : 1;
}
// A ship has to go down, and whoever it brought ashore has to fall.
const ashore = s => s.foes.filter(f => !f.boat && !f.boss && f.hp > 0).length;
const under = s => s.boss.sunk !== null && s.t >= Math.min(s.boss.sunk + SINKING, timeLimit(s.mission));
const sunk = s => s.boss.hp > 0 ? .96 * clamp(1 - s.boss.hp / s.boss.full, 0, 1) : ashore(s) || !under(s) ? .97 : 1;
const gateShare = s => Math.ceil(100 * s.gate.hp / s.gate.full);

export function objective(s) {
  if (s.course) return s.result ? course.closing : 'Einführung · ' + (lessons[s.course.step] ?? lessons.at(-1)).title;
  const last = s.result ? '' : finaleText(s);
  if (last) return last;
  if(s.front) return assaultGoal(s);
  const {
    goal,
    target
  } = s.mission;
  switch (goal) {
    case 'stand':
      return (s.stand.wave ? 'Welle ' + s.stand.wave : 'Gleich geht es los') + (s.result ? '' : s.stand.fighting ? ' · noch ' + (s.stand.left + s.foes.filter(f => f.hp > 0).length) : s.stand.wave ? ' geschafft' : '') + ' · ' + s.stand.points.toLocaleString('de-DE') + ' Punkte';
    case 'rescue':
      return 'Evakuierungsweg ' + (s.result === 'win' ? 'gesichert' : s.result ? 'verloren' : blockedWay(s) ? 'versperrt' : 'frei') + ' · ' + Math.floor(100 * progress(s)) + ' %';
    case 'clear':
      return Math.min(target, s.kills) + ' / ' + target + ' Gegner besiegt';
    case 'relays':
      return s.relays + ' / ' + target / RELAY_KILLS + ' Relais · ' + Math.min(target, s.kills) + ' / ' + target;
    case 'passage':
      return Math.floor(100 * progress(s)) + ' % der Karawane durch' + (!s.result && blockedWay(s) ? ' · Weg versperrt' : '');
    case 'shore':
      return 'Kai halten · noch ' + Math.max(0, Math.ceil(target - s.t)) + ' s · ' + s.fleet.early + '/' + s.fleet.sent + ' versenkt';
    case 'works':
      return 'Links ' + s.assets.map(a => Math.ceil(100 * a.hp / a.full) + ' %').join(' · rechts ') + ' · noch ' + Math.ceil(target - s.travel) + ' s';
    case 'ferry':
      return Math.floor(100 * progress(s)) + ' % an Bord · Fähre ' + Math.ceil(100 * kept(s)) + ' %';
    case 'sweep':
      return (pending(s) ? 'Noch ' + pending(s) + ' Boote' : 'Kai räumen') + ' · Signalanlage ' + Math.ceil(100 * kept(s)) + ' %';
    case 'hold':
      return s.mission.ward.name + ' ' + gateShare(s) + ' % · noch ' + Math.ceil(target - s.travel) + ' s';
    case 'boss':
      if (s.fleet && s.boss.hp <= 0) return s.mission.bossName + ' gesunken' + (ashore(s) ? ' · Kai räumen' : ' · ' + s.mission.ward.name + ' ' + Math.ceil(100 * kept(s)) + ' %');
      return s.mission.bossName + ' ' + Math.max(0, Math.ceil(100 * s.boss.hp / s.boss.full)) + ' % · ' + s.mission.ward.name + ' ' + (s.gate ? gateShare(s) : Math.ceil(100 * kept(s))) + ' %';
  }
}

export function complete(s) {
  return s.mission.goal === 'relays' ? s.relays * RELAY_KILLS >= s.mission.target : progress(s) >= 1;
}

export function updateObjective(s, dt, tell) {
  const {
    goal,
    target
  } = s.mission;
  if (goal === 'relays' && s.relays * RELAY_KILLS < target && s.kills >= RELAY_KILLS * (s.relays + 1)) {
    for (let u of s.foes) if (!u.station && u.y > 250) u.hp -= 95;
    s.relays++;
    tell('EMP · Relais aktiv · ' + s.relays + ' / ' + target / RELAY_KILLS);
  }
  // Evacuation on foot stops while the way is blocked. An ambush stops the clock
  // of both orders until it is cleared, see finale.js.
  if ((goal === 'passage' || goal === 'rescue') && blockedWay(s) || goal === 'ferry' && rampBlocked(s)) s.blocked += dt;
  else if (['passage', 'hold', 'works', 'ferry'].includes(goal) && !s.finale.halted) s.travel = Math.min(target, s.travel + dt);
}
