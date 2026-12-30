import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { drawAdvance, drawTargets } from './advance.js';
import { createAssets } from './assets.js';
import { createBoats } from './boats.js';
import { createEffects } from './effects.js';
import { createFallen } from './fallen.js';
import { createHints } from './course.js';
import { createFigures } from './figures.js';
import { bossShape } from './bosses.js';
import { createControl } from './control.js';
import { approach } from './motion.js';
import { createMedics } from './medics.js';
import { createPaint, plate } from './paint.js';
import { createShells } from './shells.js';
import { createShots } from './shots.js';
import { createSoldiers } from './soldiers.js';
import { createSiege } from './siege.js';
import { createSkills } from './skills.js';
import { createStructures } from './structures.js';
import { createTelegraph } from './telegraph.js';
import { createTowers } from './towers.js';
import { cannon, helicopter } from './vehicles.js';

// Draws one state of a round. Reads the simulation, never changes it. This file
// only decides the order, from the ground up. The parts know how they look.
export function createRenderer() {
  const g = $('field').getContext('2d');
  const paint = createPaint(g), { rect, line, label } = paint;
  const towers = createTowers($('world')), effects = createEffects(g), telegraph = createTelegraph(g);
  const figures = createFigures(g), soldiers = createSoldiers(g, paint, figures);
  const structures = createStructures(g, paint, figures, soldiers), shots = createShots(g, paint, figures);
  const skills = createSkills(g), shells = createShells(g), siege = createSiege(g, paint), control = createControl(g, paint);
  const boats = createBoats(g, paint, effects.emit), assets = createAssets(g, paint, effects.emit), medics = createMedics(g, paint, soldiers), fallen = createFallen(), hints = createHints(g);

  // Machines burn out instead of leaving a body.
  function wrecks(s, lost) {
    for (const { u, x, ground, red } of lost) {
      const y = ground + (s.front?.scroll || 0);
      if (u.boat) continue;
      if (u.mg || u.boss || u.tank) for (let i = 0; i < (u.boss || u.tank ? 5 : 2); i++) effects.emit(x + (i % 2 ? 1 : -1) * i * 13, y - 10 - i * 7, s.t + i * .05, u.boss || u.tank ? 1.7 : 1.1, 0);
      else if (!red && u.k === 2) effects.emit(x, y - 16, s.t, 1.1, 0);
    }
  }
  // Heavy steps throw up dust and shake the picture for a moment.
  let stomp = -9, shaken = false;
  function tremble(s, shape) {
    const b = s.boss, age = s.t - b.stomp;
    if (b.stomp !== stomp) {
      stomp = b.stomp;
      if (b.leg !== undefined && age >= 0 && age < .1) for (const side of [-1, 1]) effects.emit(b.x + (b.leg ? -.29 : .21) * shape.width + side * 13 * shape.scale, shape.foot - (b.leg ? 100 : 12) * shape.width / 560, s.t, .5 * shape.scale, 0);
    }
    const down = b.hp <= 0 && shape.pose.fell !== null ? s.t - shape.pose.fell - 1 : -1;
    const force = down > 0 ? 5 * Math.exp(-down * 6) : 2.6 * shape.scale * Math.exp(-age * 13), still = force < .15 || document.body.classList.contains('calm');
    if (still && !shaken) return;
    shaken = !still;
    $('stage').style.translate = still ? '' : '0 ' + (force * Math.cos((down > 0 ? down : age) * 46)).toFixed(2) + 'px';
  }
  let puffAt = 0;
  // The same for a painted boss, from its second phase on.
  // Broken weapons burn, open slits let off steam, tracks throw up water.
  function overheat(s, shape) {
    const b = s.boss, phase = b.hp > 0 ? b.phase || 0 : 3, cooling = !b.screen && !b.armored && b.hp > 0;
    if (s.t < puffAt - 1) puffAt = 0;
    if (s.t < puffAt) return;
    const rolling = b.mode === 'roll' && b.hp > 0, burning = Object.keys(b.modules).filter(key => b.modules[key].broken);
    if (!phase && !cooling && !rolling && !burning.length) return;
    // A chain of blasts runs over the machine when it falls.
    if (b.hp <= 0) {
      if (s.t - (b.sunk ?? s.t) > 3) return;
      puffAt = s.t + .14;
      const n = Math.floor(s.t / .14), x = b.x + Math.sin(n * 2.4) * shape.width * .4, y = shape.top + shape.height * (.35 + .28 * Math.sin(n * 1.7));
      return effects.emit(x, y, s.t, 1.15, 0);
    }
    puffAt = s.t + (rolling || cooling ? .2 : .75 / Math.max(1, phase));
    const spots = [...(phase ? [...shape.muzzles, shape.vent] : []), ...burning.map(key => shape.muzzle[key] ?? b.modules[key]), ...(cooling ? [shape.vent, shape.vent] : [])];
    const spot = spots[Math.floor(s.t * 5) % (spots.length || 1)];
    if (spot) effects.emit(spot.x, spot.y, s.t, (.6 + .13 * phase) * shape.scale, 0);
    if (rolling) for (const side of [-1, 1]) effects.emit(b.x + side * shape.width * .36, shape.foot - 5, s.t, .34 * shape.scale, 0);
  }
  function ally(s, a) {
    skills.shield(s, a);
    if (a.k === 2) cannon(g, 'colossus', a, s.t);
    else soldiers.body(a, false);
    if (a.hp >= a.maxHp) return;
    rect(a.x - 9, a.y + 2, 18, 3, '#401814');
    rect(a.x - 9, a.y + 2, 18 * a.hp / a.maxHp, 3, '#59f9aa');
  }
  // Name and health above a vehicle of the enemy, below it near the upper edge.
  function plateOf(u, name, above) {
    const y = u.y - above > 84 ? u.y - above : u.y + 30;
    const w = Math.max(74, name.length * 7.8 + 12), x = clamp(u.x, w / 2 + 4, 446 - w / 2);
    plate(g, x - w / 2, y, w, 21, 4);
    g.fillStyle = '#081321ed';
    g.fill();
    label(x, y + 13.5, name, '#ff9a70', 11);
    rect(x - w / 2 + 4, y + 16.5, w - 8, 2.4, '#3a3036');
    rect(x - w / 2 + 4, y + 16.5, (w - 8) * Math.max(0, u.hp) / u.full, 2.4, '#ff8a5c');
  }
  function armour(s, f) {
    cannon(g, 'tank', f, s.t);
    plateOf(f, f.title || 'PANZER', 92);
  }
  function raiders(s) {
    for (const f of s.foes) if (f.air) {
      helicopter(g, 'raider', f.x, f.y - 14, s.t, f.shotAt);
      plateOf(f, 'KAMPFHELI', 98);
    }
  }
  // Whoever stands closer covers what is behind. Cover blocks take part, so
  // the squad passes in front of or behind them instead of through them.
  function layers(s) {
    const front = 545 - (s.front?.rise || 0), near = [], far = [];
    const add = (y, draw) => (y < front ? far : near).push({ y, draw });
    for (const bank of s.mission.barriers || []) add(s.mission.cover[bank][2] - 1, () => effects.barrier(s, bank));
    for (const f of s.foes) if (!f.boss && !f.station && !f.boat) add(f.y, () => f.tank ? armour(s, f) : soldiers.enemy(f));
    // A painted boss is tall, so whoever walks behind it is covered.
    if (bossShape(s) && !s.fleet) add((s.boss.foot ?? 474) - 19, () => structures.boss(s));
    if (s.gate) add(526, () => s.control ? control.supply(s) : siege.barrier(s));
    for (const a of s.assets || []) if (a.kind === 'pump' || a.kind === 'beacon') add(a.y - 6, () => assets.draw(s, a));
    for (const a of s.control?.tanks || []) near.push({ y: a.y, draw: () => control.tank(s, a) });
    for (const a of s.army) near.push({ y: a.y, draw: () => ally(s, a) });
    // Whoever looks after the barrier stands in front of the first row.
    for (const m of s.medics?.list || []) near.push({ y: m.y, draw: () => medics.draw(s, m) });
    const paintAll = list => { for (const o of list.sort((a, b) => a.y - b.y)) o.draw(); };
    return { far: () => paintAll(far), near: () => paintAll(near) };
  }
  function signals(s) {
    for (const f of s.foes) {
      if (f.beam > s.t && f.patient?.hp > 0) line(f.x, f.y - 12, f.patient.x, f.patient.y - 12, '#72ffbd', 2);
      if (f.until > s.t) {
        const x = clamp(f.x, 47, 403);
        rect(x - 43, f.y - 60, 86, 20, '#131e27ed');
        label(x, f.y - 46, f.signal, '#ffcb78', 13);
      }
    }
  }
  // Helicopters leave over the horizon when their time is up.
  const leave = left => 1500 * Math.max(0, .6 - left) ** 2;
  function support(s) {
    const rise = s.front?.rise || 0;
    if (s.active[0] > 0) {
      const y = s.gunY - Math.max(0, s.lift - .6) * (s.gunY - 444 + rise);
      if (s.lift > 0) {
        const x = s.gun + Math.max(0, .6 - s.lift) * 800;
        helicopter(g, 'cargo', x, 391 - rise, s.t);
        if (s.lift > .6) line(x, 406, x, y - 46, '#fff', 2);
      }
      cannon(g, 'gun', { x: s.gun, y, shotAt: s.gunShotAt, shotTargetX: s.gunTarget?.x, shotTargetY: s.gunTarget?.y }, s.t);
    }
    if (s.active[2] > 0) helicopter(g, 'attack', s.airX, s.airY - leave(s.active[2]), s.t, s.airShotAt);
  }
  // Riflemen announce a burst with a faint line only.
  function aiming(s) {
    g.lineWidth = 1;
    g.setLineDash([8, 5]);
    g.globalAlpha = .3;
    for (const f of s.foes) if (f.aim && !f.station) line(f.x, f.y - 15, f.aim.x, f.aim.y - 16, '#ff6a5a');
    g.setLineDash([]);
    g.globalAlpha = 1;
  }
  return function draw(s) {
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 450, 800);
    towers(s);
    soldiers.begin(s);
    skills.ground(s);
    effects.ground(s);
    const lost = fallen.track(s);
    if (s.front) drawAdvance(g, s, $('stage'));
    telegraph.ground(s);
    shells.ground(s);
    for (const c of s.control?.list || []) control.place(s, c);
    for (const a of s.assets || []) if (a.kind === 'ferry') assets.ferry(s, a);
    else if (a.kind === 'tower') assets.tower(s, a);
    if (s.fleet && bossShape(s)) structures.boss(s);
    if (s.fleet) boats.draw(s);
    for (const a of s.foes) if (!a.boss && !a.tank && !a.boat) soldiers.shadow(a, true);
    for (const a of s.army) soldiers.shadow(a, false);
    for (const m of s.medics?.list || []) soldiers.shadow(m, false);
    wrecks(s, lost);
    soldiers.fallen(fallen);
    structures.goal(s);
    const shape = bossShape(s);
    if (shape) overheat(s, shape);
    if (shape?.pose) tremble(s, shape);
    const { far, near } = layers(s);
    far();
    if (s.age < 5) {
      const flight = approach(s);
      helicopter(g, 'cargo', flight.x, flight.y, s.t);
    }
    signals(s);
    support(s);
    near();
    for (const w of s.walls) structures.post(s, w);
    raiders(s);
    effects.artillery(s);
    aiming(s);
    telegraph.above(s);
    if (s.boss) siege.above(s);
    if (s.fleet) boats.above(s);
    if (s.assets) assets.above(s);
    for (const c of s.control?.list || []) control.tag(s, c);
    shells.above(s);
    if (s.front) drawTargets(g, s);
    skills.above(s);
    if (s.course) hints(s);
    shots(s);
    medics.above(s);
  };
}
