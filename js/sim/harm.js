import { taken } from './skills.js';

// Nobody falls during the introduction, this share of the health always stays.
const FLOOR = .3;

// The one place where own soldiers lose health. Keeps the account for the report
// and knows what protects the squad.
export function hurt(s, a, damage, source) {
  const part = taken(s);
  if (part < 1) s.skill.blocked = s.t;
  // In the quick game enemies hit harder with each wave, a card can soften that.
  damage *= part * s.threat * s.boost.guard;
  if (!a.guest) s.harm[source] += Math.max(0, Math.min(damage, a.hp));
  a.hp -= damage;
  if (s.course) a.hp = Math.max(a.hp, a.maxHp * FLOOR);
  a.hit = s.t;
}
// Medics and tanks who only help out. They take no seat and are no loss.
const NOBODY = [];
export const guests = s => s.medics ? s.control ? [...s.medics.list, ...s.control.tanks] : s.medics.list : s.control?.tanks ?? NOBODY;
// Everyone of the own side who can be hit.
export const own = s => s.medics || s.control ? [...s.army, ...guests(s)] : s.army;

export function fall(s, a) {
  const list = a.medic ? s.medics.list : a.guest ? s.control.tanks : s.army;
  list.splice(list.indexOf(a), 1);
  if (!a.guest) s.loss++;
}

// Takes everyone without health off the field after an area hit.
export function bury(s) {
  for (const a of own(s).filter(a => a.hp <= 0)) fall(s, a);
}
