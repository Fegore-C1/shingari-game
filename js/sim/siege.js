import { clamp } from '../core/math.js';
import { patterns, STRIKE } from './strikes.js';

// Machines that are there from the first second and move towards something the
// squad protects. This file holds what they have in common: size, weapons that
// can be marked, damage, announced salvos and phases. How a machine moves and
// fights is a file of its own: roller.js (Eisen-Oni) and strider.js (Kurogane).
// All numbers are in missions.js.
//
// siege: style: roller or strider, wide, heart, tall: half width, height of the
// middle and of the top at full size, ward: what is protected and what the report
// says when it falls, gate: its health, from/to: way of the machine (its lowest
// point), armour: share of damage that comes through, escort: size of the waves
// per phase, modules: health and place at full size, seen from the lowest point,
// sealed: phase in which a module opens, phases: see the two files. enter: group
// that joins, gunship: brings a helicopter, text: message.
export const GATE = Object.freeze({ y: 526, melee: [4, 0, 8], ram: 62, pause: 1.25 });
const FAR = 170, NEAR = 484;
// Things look smaller towards the horizon.
const size = foot => .46 + .54 * (foot - FAR) / (NEAR - FAR);

// b.shell: next shot at the protected object, s.mark: weapon or hull the squad
// fires at.
export function initSiege(s) {
  const plan = s.mission.siege, hp = s.mission.target;
  s.gate = { hp: plan.gate, full: plan.gate, hit: -9 };
  s.mark = null;
  s.broken = 0;
  s.boss = {
    boss: true, k: 2, role: 'boss', x: 225, y: 0, foot: plan.from, scale: 1, hp, full: hp, phase: 0,
    armored: false, mode: '', ends: plan.start, salvo: 0, shell: null, strain: 0, wide: plan.wide, heart: plan.heart, tall: plan.tall,
    modules: Object.fromEntries(Object.entries(plan.modules).map(([key, m]) => [key, { ...m, key, full: m.hp, x: 0, y: 0, broken: false }]))
  };
  place(s.boss);
  s.foes.push(s.boss);
}
export function place(b) {
  b.scale = size(b.foot);
  b.half = b.wide * b.scale;
  b.y = b.foot - b.heart * b.scale;
  for (const m of Object.values(b.modules)) [m.x, m.y] = [b.x + m.at[0] * b.scale, b.foot + m.at[1] * b.scale];
}
// Weapons the squad can fire at now.
export const openModules = b => Object.values(b.modules).filter(m => !m.broken && !(m.sealed > b.phase));

// A shield covers one side and a little more. "x" is the place of the shooter,
// nothing for hits from above.
const covers = (s, b, x) => x != null && b.screen.up && s.t >= b.screen.ready && (x - b.x) * b.screen.side > -b.screen.margin;
export const shut = (s, b, x) => b.screen ? covers(s, b, x) : b.armored;

// Damage counts once: on the marked weapon or on the hull.
export function wound(s, b, damage, part, x) {
  const m = b.modules[part], held = shut(s, b, x), share = held ? s.mission.siege.armour : 1;
  if (held && b.screen) b.screen.hit = s.t;
  const dealt = damage * (m?.hp > 0 && !b.screen ? (1 + share) / 2 : share);
  if (m?.hp > 0) m.hp -= dealt;
  else b.hp -= dealt;
  b.strain += dealt;
}
export function damageGate(s, damage) {
  s.gate.hp = Math.max(0, s.gate.hp - damage);
  s.gate.hit = s.t;
}

// What a tap on the machine means: one of its weapons or the hull. The same
// tap again lets the squad choose its targets.
export function moduleAt(s, { x, y }) {
  const b = s.boss;
  if (!b?.modules || b.hp <= 0 || Math.abs(x - b.x) > b.half + 14 || y > b.foot + 8 || y < b.foot - b.tall * b.scale) return undefined;
  const near = openModules(b).map(m => ({ key: m.key, d: Math.hypot(m.x - x, m.y - y) })).sort((a, c) => a.d - c.d)[0];
  return near && near.d < 30 + 34 * b.scale ? near.key : 'hull';
}
export function markModule(s, key, tell) {
  if (key === undefined || s.result) return;
  s.mark = s.mark === key ? null : key;
  tell(s.mark ? 'Feuer auf ' + (s.boss.modules[key]?.aimName || s.mission.siege.hull) : 'Feuer frei auf alles', 1.4);
}

// Soldiers walk around the machine, not through it.
export function skirt(s, f, dt) {
  const b = s.boss, half = b.half + 16;
  if (b.hp <= 0 || f.y > b.foot + 12 || f.y < b.foot - 190 * b.scale || Math.abs(f.x - b.x) >= half) return;
  f.detour ??= f.x < b.x ? -1 : 1;
  f.x = b.x + f.detour * Math.min(half, Math.max(0, (f.x - b.x) * f.detour) + 260 * dt);
}

// One pattern after the other. Every mark is announced like a mortar. Returns
// true when the last one is over.
export function salvo(s, b, { salvo: names, damage }, source) {
  if (s.strikes.list.length || s.foes.some(f => f.station && f.aim)) return false;
  const name = names[b.salvo++];
  if (!name) return true;
  const x = clamp(s.x, 62, 388);
  s.strikes.list = patterns[name](x).map(([at, half, delay]) => ({
    x: at, half, wait: STRIKE.wait + delay, at: s.t + STRIKE.wait + delay, aimed: Math.abs(at - s.x) < half, source, damage, harm: 'boss'
  }));
  return false;
}

// The next phase begins at 70 and at 30 percent. True in the step it changes.
export function nextPhase(s, force, tell) {
  const b = s.boss, phase = b.hp > .7 * b.full ? 0 : b.hp > .3 * b.full ? 1 : 2;
  if (phase <= b.phase) return false;
  b.phase = phase;
  const { enter, gunship, text } = s.mission.siege.phases[phase];
  force.group(...enter);
  if (gunship) force.gunship();
  tell(text, 2.4);
  return true;
}
// Weapons that were shot off since the last step.
export function lostModules(s, flash) {
  const lost = openModules(s.boss).filter(m => m.hp <= 0);
  for (const m of lost) {
    m.broken = true;
    s.broken++;
    flash(m.x, m.y, 66, '#ff8a3a');
  }
  if (s.boss.modules[s.mark]?.broken) s.mark = null;
  return lost;
}
// It gives up by itself and earns nothing.
export function giveUp(s, m, flash) {
  if (m.broken) return;
  m.hp = 0;
  m.broken = true;
  if (s.mark === m.key) s.mark = null;
  flash(m.x, m.y, 48, '#ff8a3a');
}
