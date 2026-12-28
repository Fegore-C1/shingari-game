import { assaultProgress, assaultGoal } from './assault.js';
import { RELAY_KILLS } from '../data/rules.js';
import { clamp } from '../core/math.js';
import { finaleText } from './finale.js';
import { course, lessons } from '../data/course.js';
const count = new Intl.NumberFormat('de-DE');

export function progress(s) {
  if (s.course) return s.course.step / lessons.length;
  if(s.front) return assaultProgress(s);
  const {
    goal,
    target
  } = s.mission;
  switch (goal) {
    case 'rescue':
      return Math.min(1, s.t / target);
    case 'clear':
    case 'relays':
      return Math.min(1, s.kills / target);
    case 'convoy':
      return s.travel / target;
    case 'boss':
      return clamp(1 - s.boss.hp / s.boss.full, 0, 1);
    default:
      throw new Error('Unknown objective: ' + goal);
  }
}

// Nobody passes the gate while attackers stand right in front of the squad.
const LINE = 470;
const blockedWay = s => s.foes.some(f => !f.station && !f.boss && f.hp > 0 && f.y > LINE);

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
    case 'rescue':
      const total = s.mission.population ?? 12000;
      return count.format(Math.floor(s.saved)) + ' / ' + count.format(total) + ' gerettet' + (!s.result && blockedWay(s) ? ' · Weg versperrt' : '');
    case 'clear':
      return Math.min(target, s.kills) + ' / ' + target + ' Gegner besiegt';
    case 'relays':
      return s.relays + ' / ' + target / RELAY_KILLS + ' Relais · ' + Math.min(target, s.kills) + ' / ' + target;
    case 'convoy':
      return 'Konvoi · ' + Math.floor(progress(s) * 100) + ' % der Strecke · ' + Math.ceil(100 * s.convoy.hp / s.convoy.full) + ' % LP';
    case 'boss':
      return s.mission.bossName + ' ' + Math.max(0, Math.ceil(100 * s.boss.hp / s.boss.full)) + ' % · ' + s.mission.siege.ward.name + ' ' + Math.ceil(100 * s.gate.hp / s.gate.full) + ' %';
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
  if (goal === 'rescue' && !blockedWay(s)) s.saved = Math.min(s.mission.population ?? 12000, s.saved + (s.mission.population ?? 12000) / target * dt);
  if (goal === 'convoy' && !s.convoy.halted) {
    s.travel = Math.min(target, s.travel + dt);
    s.wagon = 88 + 274 * s.travel / target;
  }
}
