import { GATE, damageGate } from './gate.js';
import { giveUp, lostModules, nextPhase, place, salvo } from './siege.js';

// Eisen-Oni moves in turns. While it rolls and fires its armour is shut,
// afterwards it has to cool down and every shot counts. phases: speed, seconds
// of rolling and cooling, salvo: patterns of strikes.js, shell: damage to the
// barrier. spare: what is left to fire without the launcher.
const STUN = 4, CHARGE = 2.2;

export function initRoller(s) {
  Object.assign(s.boss, { armored: true, mode: 'roll', stirred: false, turn: 0 });
}

// The barrel aims at one third of the barrier. Without the gun nothing happens.
function gun(s, b, act, flash) {
  const m = b.modules.cannon;
  if (!b.shell && b.mode === 'roll' && !m.broken && !b.stirred && s.t > b.ends - CHARGE - .4) {
    b.stirred = true;
    b.shell = { x: 225 + [-122, 0, 122][b.turn % 3], at: s.t + CHARGE, wait: CHARGE };
    m.aim = { x: b.shell.x, y: GATE.y };
  }
  if (!b.shell) return;
  if (m.broken) b.shell = m.aim = null;
  else if (s.t >= b.shell.at) {
    damageGate(s, act.shell);
    flash(b.shell.x, GATE.y - 8, 62, '#ffb03a');
    Object.assign(m, { shotAt: s.t, shotTargetX: b.shell.x, shotTargetY: GATE.y, aim: null });
    b.shell = null;
  }
}
function next(s, b, mode, seconds) {
  b.mode = mode;
  b.ends = s.t + seconds;
  b.armored = mode === 'roll' || mode === 'fire';
  b.salvo = 0;
  if (mode === 'roll') {
    b.stirred = false;
    b.turn++;
  }
}

export function updateRoller(s, dt, force, tell, flash) {
  const b = s.boss, plan = s.mission.siege, { launcher, cannon } = b.modules;
  if (b.hp <= 0) return;
  if (s.t > 2.6 && !b.hinted) {
    b.hinted = true;
    if (!s.mark) tell('Werfer oder Kanone antippen · die Truppe zielt darauf', 3.6);
  }
  // In the last phase the gun has had enough.
  if (nextPhase(s, force, tell) && b.phase === 2) giveUp(s, cannon, flash);
  const act = plan.phases[b.phase];
  for (const m of lostModules(s, flash)) {
    next(s, b, 'stun', STUN);
    tell(m.name + ' ausgeschaltet · Eisen-Oni steht', 2.4);
  }
  if (b.mode === 'roll' && b.foot < plan.to) b.foot = Math.min(plan.to, b.foot + act.speed * dt);
  place(b);
  gun(s, b, act, flash);
  if (b.foot >= plan.to && s.t >= (b.ram ?? 0) && b.mode === 'roll') {
    b.ram = s.t + GATE.pause;
    damageGate(s, GATE.ram);
    flash(b.x, GATE.y - 14, 70, '#ffb03a');
  }
  if (b.mode === 'fire') {
    if (salvo(s, b, launcher.broken ? plan.spare : act, launcher.broken ? b : launcher)) {
      next(s, b, 'cool', act.cool);
      if (!b.told) tell('Kühlschlitze offen · jetzt trifft alles voll', 2.6);
      b.told = true;
    }
  } else if (s.t >= b.ends && !b.shell) {
    if (b.mode === 'roll') next(s, b, 'fire', 99);
    else next(s, b, 'roll', act.roll);
  }
}
