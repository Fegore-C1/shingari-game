// Two consoles in front of the power stations. The squad secures one by standing
// next to it for a moment. With both secured two own tanks roll in, once. They
// are guests like the medics: no seat, no loss, and they cannot hold alone.
// control: at: places, hold: seconds at each, reach: how close the squad has to
// be, tank: health, power and pause of its gun, blast: radius of a shell.
const START = 846, LINE = 556, SPEED = 92, OUTSIDE = 34;

export function initControl(s) {
  s.control = { list: s.mission.siege.control.at.map(x => ({ x, time: 0 })), tanks: [], called: null };
}
export const secured = (s, console) => console.time >= s.mission.siege.control.hold;
export const atConsole = (s, console) => Math.abs(s.x - console.x) < s.mission.siege.control.reach;

export function updateControl(s, dt, tell, shot) {
  const { control, mission: { siege: { control: plan } } } = s;
  for (const c of control.list) if (!secured(s, c) && atConsole(s, c)) {
    c.time += dt;
    if (secured(s, c) && !control.list.every(o => secured(s, o))) tell('Kontrollpult gesichert · jetzt das andere', 2);
  }
  if (control.called === null && control.list.every(c => secured(s, c))) {
    control.called = s.t;
    control.tanks = control.list.map(({ x }, i) => ({
      guest: true, tank: true, k: 2, side: x < 225 ? -1 : 1, x: x + (x < 225 ? -OUTSIDE : OUTSIDE), y: START + 26 * i,
      hp: plan.tank.hp, maxHp: plan.tank.hp, cd: .5 + .8 * i, phase: i
    }));
    tell('Kontrollbereich gesichert · zwei Panzer rollen an', 2.8);
  }
  for (const a of control.tanks) {
    a.y = Math.max(LINE, a.y - SPEED * dt);
    a.rolling = a.y > LINE;
    a.cd -= dt;
    if (!a.rolling && a.cd <= 0 && shot(a, plan.tank.power, plan.tank.blast)) a.cd = plan.tank.pause;
  }
}
