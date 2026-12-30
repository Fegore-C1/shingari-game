// A barrier in front of the squad that must not fall. A mission with a "ward" has
// one: attackers on foot strike it, a boss shoots at it, medics repair it.
// melee: damage per blow of light infantry, runner and heavy, ram: of a boss.
export const GATE = Object.freeze({ y: 526, melee: [4, 0, 8], ram: 62, pause: 1.25 });

export const initGate = s => { s.gate = { hp: s.mission.ward.hp, full: s.mission.ward.hp, hit: -9 }; };

export function damageGate(s, damage) {
  s.gate.hp = Math.max(0, s.gate.hp - damage);
  s.gate.hit = s.t;
}
