import { GATE, damageGate } from './gate.js';
import { giveUp, lostModules, nextPhase, place, salvo } from './siege.js';

// Kurogane walks. His shield covers one side of him and follows the squad, but
// it is slow: from the open side every shot counts. Then he plants his feet,
// lowers the shield and charges his gun at one of the two power stations. Enough
// damage during that time breaks the charge and he staggers.
// guard: margin: how far the shield reaches over the middle, turn: seconds to
//   swing it to the other side. phases: steps, pace: seconds for one step,
//   stride: way of one step, react: seconds on the open side until the shield
//   follows, salvo: patterns of strikes.js, charge: seconds, strain: damage that
//   breaks it, shell: damage to the power supply.
const STAGGER = 3, LIMP = 4;
// Shares of a step: the foot is in the air, then it lands.
const LIFT = .2, LAND = .8;

export function initStrider(s) {
  const { guard, start } = s.mission.siege;
  Object.assign(s.boss, {
    mode: 'walk', since: 0, ends: start, leg: 0, landed: -1, stomp: -9, strain: 0, need: 1, turn: 0,
    screen: { up: true, broken: false, side: 1, moved: 0, ready: guard.turn, margin: guard.margin, lost: 0, hit: -9 }
  });
}
function next(s, b, mode, seconds) {
  Object.assign(b, { mode, since: s.t, ends: s.t + seconds, salvo: 0, landed: -1 });
  if (!b.screen.broken) hold(s, b, mode === 'walk' || mode === 'fire');
}
function hold(s, b, up) {
  if (up && !b.screen.up) swing(s, b, s.x < b.x ? -1 : 1);
  b.screen.up = up;
}
function swing(s, b, side) {
  Object.assign(b.screen, { side, moved: s.t, ready: s.t + s.mission.siege.guard.turn, lost: 0 });
}
// The shield comes over when the squad stays on the open side.
function guard(s, b, act, dt) {
  const g = b.screen;
  if (!g.up || s.t < g.ready) return;
  g.lost = (s.x - b.x) * g.side < -g.margin ? g.lost + dt : 0;
  if (g.lost >= act.react) swing(s, b, -g.side);
}
function walk(s, b, plan, act, dt, flash) {
  const u = (s.t - b.since) / act.pace, step = Math.floor(u), part = u - step;
  if (part > LIFT && part < LAND) b.foot = Math.min(plan.to, b.foot + act.stride * dt / ((LAND - LIFT) * act.pace));
  if (part < LAND || b.landed === step) return;
  b.landed = step;
  b.leg = 1 - b.leg;
  b.stomp = s.t;
  if (b.foot < plan.to) return;
  damageGate(s, GATE.ram);
  flash(b.x + (b.leg ? 34 : -34), GATE.y - 14, 70, '#ffb03a');
}
function charge(s, b, act, tell, flash) {
  if (b.strain >= b.need) {
    b.shell = null;
    next(s, b, 'stun', STAGGER);
    return tell('Ladung unterbrochen · ' + s.mission.bossName + ' taumelt', 2.2);
  }
  if (s.t < b.shell.at) return;
  damageGate(s, act.shell);
  flash(b.shell.x, GATE.y - 14, 74, '#ffb03a');
  Object.assign(b, { shotAt: s.t, shotTargetX: b.shell.x, shotTargetY: GATE.y, shell: null });
  next(s, b, 'walk', act.steps * act.pace);
}

export function updateStrider(s, dt, force, tell, flash) {
  const b = s.boss, plan = s.mission.siege, { joint } = b.modules;
  if (b.hp <= 0) return;
  if (nextPhase(s, force, tell) && b.phase === 2) {
    giveUp(s, joint, flash);
    drop(s, b);
  }
  const act = plan.phases[b.phase];
  if (lostModules(s, flash).length) {
    drop(s, b);
    b.shell = null;
    next(s, b, 'stun', LIMP);
    tell('Schildarm ausgefallen · ' + s.mission.bossName + ' steht', 2.4);
  }
  if (b.mode === 'walk') walk(s, b, plan, act, dt, flash);
  place(b);
  guard(s, b, act, dt);
  if (b.mode === 'charge') return charge(s, b, act, tell, flash);
  if (b.mode === 'fire') {
    if (!salvo(s, b, act, b)) return;
    next(s, b, 'charge', act.charge);
    const { at } = plan.control;
    Object.assign(b, { strain: 0, need: act.strain, shell: { x: at[b.turn++ % at.length], at: s.t + act.charge, wait: act.charge } });
    return tell('Er lädt · volles Feuer bricht die Ladung ab', 2.4);
  }
  if (s.t >= b.ends) next(s, b, b.mode === 'walk' ? 'fire' : 'walk', b.mode === 'walk' ? 99 : act.steps * act.pace);
}
function drop(s, b) {
  if (b.screen.broken) return;
  Object.assign(b.screen, { up: false, broken: true, fell: s.t, x: b.x, foot: b.foot, scale: b.scale });
}
