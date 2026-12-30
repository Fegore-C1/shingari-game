import { standing, strike } from './assets.js';
import { afloat, launch } from './boats.js';
import { giveUp, lostModules, nextPhase, place, salvo } from './siege.js';

// Kaiken comes across the water. In turns he moves on, fires at the squad and
// charges his gun at one of the protected things. While he charges his armour is
// open, and enough damage breaks the shot. First both sides are covered and only
// the lane in front of his bow counts. Then one shield is left that changes sides
// with every turn, and the ramp lets landing craft out. In the end nothing covers
// him any more. At the quay he crushes everything there.
// guard: lane: half width of the free lane, margin: how far the shield reaches
//   over the middle, turn: seconds to change sides. phases: speed, seconds of
//   cruise, salvo: patterns of strikes.js, charge: seconds, strain: damage that
//   breaks it, shell: damage of the shot, boats: escorts that join. ram: damage
//   at the quay, relief: seconds of the helicopter that comes when the ramp falls.
const STAGGER = 2.6, STUN = 4.4, LAUNCH = 1.3, PRESS = 1.4;
// Seconds from the last hit until he is under water and the round may end.
export const SINKING = 2.4;
// Height of the door above the lowest point at full size. Craft come out of it.
const DOOR = 118;
export const doorOf = b => b.foot - DOOR * b.scale;

export function initCruiser(s) {
  const { guard, start } = s.mission.siege;
  Object.assign(s.boss, {
    mode: 'cruise', since: 0, ends: start, need: 1, turn: 0, door: null, escorts: [], sunk: null,
    screen: { both: true, up: true, broken: false, side: 1, ready: 0, margin: guard.lane, hit: -9 }
  });
}
function next(s, b, mode, seconds) {
  Object.assign(b, { mode, since: s.t, ends: s.t + seconds, salvo: 0, door: mode === 'cruise' ? s.t + LAUNCH : b.door });
  const g = b.screen, { turn } = s.mission.siege.guard;
  if (g.broken) return;
  g.up = mode === 'cruise' || mode === 'fire';
  if (mode === 'cruise' && !g.both) Object.assign(g, { side: -g.side, ready: s.t + turn });
}
// The gun takes turns with what still stands.
function aim(s, b, act, tell) {
  const list = standing(s), a = list[b.turn++ % list.length];
  if (!a) return;
  Object.assign(b, { strain: 0, need: act.strain, shell: { x: a.x < 225 ? 28 : 422, y: a.y + 4, half: 30, high: 112, thing: a, at: s.t + act.charge, wait: act.charge } });
  tell('Turm ' + (a.x < 225 ? 'links' : 'rechts') + ' im Visier · volles Feuer auf ihn', 2.4);
}
function charge(s, b, act, tell, flash) {
  if (b.strain >= b.need) {
    b.shell = null;
    next(s, b, 'stun', STAGGER);
    return tell('Schuss verhindert · ' + s.mission.bossName + ' ist offen', 2.2);
  }
  if (b.shell && s.t < b.shell.at) return;
  if (b.shell) {
    const { x, y, thing } = b.shell;
    strike(s, thing, act.shell);
    flash(x, y - 40, 74, '#ffb03a');
    Object.assign(b, { shotAt: s.t, shotTargetX: x, shotTargetY: y - 40, shell: null });
  }
  next(s, b, 'cruise', act.cruise);
}
// Out of his own ramp, one at a time.
function landing(s, b) {
  b.door = null;
  if (b.phase && !b.modules.ramp.broken && !s.fleet.list.some(f => f.hatch && afloat(f))) launch(s, [s.mission.boats.hatch, 'craft'], 0, { x: b.x, y: doorOf(b) });
}
function press(s, b, plan, flash) {
  if (b.foot < plan.to || s.t < (b.ram ?? 0)) return;
  b.ram = s.t + PRESS;
  b.stomp = s.t;
  for (const a of standing(s)) strike(s, a, plan.ram);
  flash(b.x, b.foot + 14, 70, '#ffb03a');
}
// The last boats turn away, those from his own ramp go down with him.
function sink(s, b, tell) {
  if (b.sunk !== null) return;
  Object.assign(b, { sunk: s.t, shell: null });
  s.mark = null;
  s.strikes.list = [];
  tell(s.mission.bossName + ' sinkt', SINKING);
  for (const f of s.fleet.list) if (afloat(f)) {
    if (f.hatch) f.hp = 0;
    else Object.assign(f, { phase: 'retreat', since: s.t });
  }
}

export function updateCruiser(s, dt, force, tell, flash) {
  const b = s.boss, plan = s.mission.siege, { ramp, shield } = b.modules, g = b.screen;
  if (b.hp <= 0) return sink(s, b, tell);
  if (nextPhase(s, force, tell)) {
    b.door = s.t + LAUNCH;
    if (g.both) Object.assign(g, { both: false, margin: plan.guard.margin, ready: s.t + plan.guard.turn });
    if (b.phase === 2) giveUp(s, shield, flash);
    b.escorts = [...plan.phases[b.phase].boats || []];
  }
  const act = plan.phases[b.phase], lost = lostModules(s, flash);
  if (shield.broken && !g.broken) Object.assign(g, { up: false, broken: true });
  if (lost.length) {
    b.shell = null;
    next(s, b, 'stun', STUN);
    if (lost.includes(ramp)) s.active[2] = Math.max(s.active[2], plan.relief);
    tell(lost.includes(ramp) ? 'Rampe gesprengt · Kampfheli hilft' : 'Schild abgerissen · jetzt trifft alles', 2.4);
  }
  if (b.mode === 'cruise') b.foot = Math.min(plan.to, b.foot + act.speed * dt);
  if (b.door !== null && s.t >= b.door) landing(s, b);
  // An escort waits until its berth is free.
  b.escorts = b.escorts.filter(entry => {
    const busy = s.fleet.list.some(f => f.phase !== 'sunk' && f.berth === s.mission.boats.berths[entry[0]][0]);
    if (!busy) launch(s, entry);
    return busy;
  });
  // He keeps moving from side to side, less the closer he comes.
  b.x = 225 + plan.sway * (1 - .8 * (b.foot - plan.from) / (plan.to - plan.from)) * Math.sin(s.t * .42);
  place(b);
  shield.x = b.x + shield.at[0] * b.scale * g.side;
  press(s, b, plan, flash);
  if (b.mode === 'charge') return charge(s, b, act, tell, flash);
  if (b.mode === 'fire') {
    if (!salvo(s, b, act, b)) return;
    next(s, b, 'charge', act.charge);
    return aim(s, b, act, tell);
  }
  if (s.t >= b.ends) next(s, b, b.mode === 'cruise' ? 'fire' : 'cruise', b.mode === 'cruise' ? 99 : act.cruise);
}
