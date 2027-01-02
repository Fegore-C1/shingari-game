import { initAssault, moveAssault, resolveAssault } from './assault.js';
import { initAssets, overrun } from './assets.js';
import { boatAt, focusBoat, initFleet, updateFleet } from './boats.js';
import { course as introduction } from '../data/course.js';
import { missions } from '../data/missions.js';
import { DELIVERY_COOLDOWN, FLIGHT, LANDING, SUPPORT_TIME, STEP, timeLimit } from '../data/rules.js';
import { catalog, officers, growth, health, damage, presets, cargo, loadOf, recruitSpeed, seats } from '../data/units.js';
import { OVERDRIVE } from '../data/supports.js';
import { clamp } from '../core/math.js';
import { recruitMotion, follow } from './formation.js';
import { createEnemies } from './enemies.js';
import { createCombat } from './combat.js';
import { complete, progress, updateObjective } from './objectives.js';
import { createForce } from './force.js';
import { initFinale, updateFinale, settled } from './finale.js';
import { SUPPORT_FIRE, initKit, updateTasks, updateShells, fireMortar } from './support.js';
import { initControl, updateControl } from './control.js';
import { initGate } from './gate.js';
import { initCruiser, updateCruiser } from './cruiser.js';
import { initRoller, updateRoller } from './roller.js';
import { initSiege, moduleAt, markModule } from './siege.js';
import { initStrider, updateStrider } from './strider.js';
import { initStrikes, updateStrikes } from './strikes.js';
import { callMedics, updateMedics } from './medics.js';
import { initSkill, updateSkill, useSkill, drill, pace } from './skills.js';
import { initCourse, updateCourse, proceed, repeat, may } from './course.js';
import { initStand, loadFor, take, updateStand } from './stand.js';

// How the bosses move and fight, named by "style" in missions.js.
const machines = {
  roller: { init: initRoller, update: updateRoller },
  strider: { init: initStrider, update: updateStrider },
  cruiser: { init: initCruiser, update: updateCruiser }
};

// Radius of a shell of the Colossus. It pays off against dense groups.
const SPLASH = 58;

// Only the controller owns the clock, input devices, persistence and DOM.
// Given the same seed and commands a round can be replayed without a browser.

export function createBattle({
  level = 0,
  mode = 1,
  bonus = 0,
  kit = [3, 0],
  leader = 0,
  ranks = catalog.map(() => 0),
  seed = 217 + level * 123 + Math.floor(Math.random() * 2000),
  course = false,
  mission: quick = null
} = {}) {
  const base = course ? introduction : quick ?? missions[level], mission = base.assault ? {...base, cover:base.cover.map(v=>v.slice())} : base,
    officer = officers[leader];
  const s = {
    level,
    mission,
    result: null,
    seed,
    remaining: 0,
    kind: null,
    t: 0,
    x: 225,
    target: 225,
    army: [],
    foes: [],
    fx: [],
    bullets: [],
    walls: [],
    posts: 0,
    spawn: 2,
    next: 0,
    age: 100,
    active: [0, 0, 0],
    lift: 0,
    // The medical squad while it is there.
    medics: null,
    cool: 0,
    airX: 225,
    airY: 526,
    gunY: 521,
    calls: 2,
    eta: -100,
    choosingCargo: false,
    pad: 225,
    gun: 0,
    kills: 0,
    coverSwitches: 0,
    infantryShots: 0,
    loss: 0,
    elite: false,
    relays: 0,
    cleared: 0,
    // Damage taken by source. For the report only, no rule reads it.
    harm: { sniper: 0, mg: 0, rifle: 0, melee: 0, boss: 0, strike: 0, tank: 0, boat: 0 },
    // Seconds that count towards the order, and those the way was blocked.
    // How fast deliveries arrive and land.
    speed: recruitSpeed(leader, ranks),
    // Soldiers in each kind of delivery.
    loads: cargo.map((_, kind) => loadOf(kind, bonus)),
    travel: 0,
    blocked: 0,
    arrived: 0,
    // Seats of everyone who was sent, for the share that comes back.
    sent: 0,
    // How hard enemies hit, and what was gained on the way. Only the quick game
    // changes them.
    threat: 1,
    boost: { rate: 1, power: 1, guard: 1 }
  };
  const machine = machines[mission.siege?.style];
  if (mission.assault && !course) initAssault(s);
  initStrikes(s);
  initSkill(s, leader);
  initFinale(s);
  initKit(s, kit);
  if (mission.goal === 'stand') initStand(s);
  if (mission.ward?.hp) initGate(s);
  if (mission.assets) initAssets(s);
  if (mission.boats) initFleet(s);
  if (machine) {
    initSiege(s);
    machine.init(s);
    if (mission.siege.control) initControl(s);
  }
  const combat = createCombat(s);
  const enemies = createEnemies(s, { ...combat, tell, random });
  const force = createForce(s, { spawn: enemies.spawn, random });
  const cooldowns = [.53, .61, 1.34], limit = timeLimit(mission);
  const own = growth(leader, ranks), toughness = 1 + officer.hp / 100 + own.hp;
  const fireRate = 1 + catalog[4].percent / 100 * ranks[4] + officer.rate / 100 + own.rate;
  const powerScale = (bonus ? 1 : 1.2) * (1 + officer.damage / 100 + own.damage);
  function random() {
    s.seed = s.seed * 16807 % 2147483647;
    return s.seed / 2147483647;
  }
  function tell(msg, d = 2.4) {
    s.msg = msg;
    s.until = s.t + d;
  }
  let serial = 0;
  function recruit(kind, pad) {
    let sani = kind === 3,
      k = sani ? 0 : kind,
      hp = Math.round(health(k, ranks[k], ranks[3]) * toughness);
    s.army.push({
      ...recruitMotion(serial++, k),
      k,
      sani,
      look: s.army.length % 2 ? 2 : 0,
      maxHp: hp,
      hp,
      cd: random() * .4,
      arrival: s.t ? s.t : null,
      pad,
      x: s.x,
      y: 625
    });
    s.sent += seats[kind];
    s.army.sort((a, b) => b.k - a.k);
  }
  presets[mode].forEach(recruit);
  tell(s.front ? 'Vorrücken antippen · Seitlich ziehen zum Lenken' : s.boss?.screen?.both ? 'Seiten gepanzert · mittig vor dem Bug feuern' : s.fleet ? 'Boote versenken · antippen bündelt das Feuer' : 'Ziehen zum Ausweichen · Nachschub per Funk', s.control ? 2.4 : 6);
  function rescue() {
    if (s.medics) return;
    s.kit[3]--;
    callMedics(s, health(0, ranks[0], ranks[3]) * toughness);
    tell('Sanitätstrupp rückt an');
  }
  function action(i) {
    if (!may(s, i) || s.result || !(s.kit[i] > 0)) return;
    if (i === 3) return rescue();
    if (i > 2 || s.active[i] > 0) return;
    s.kit[i]--;
    s.active[i] = SUPPORT_TIME[i];
    if (i == 2) {
      s.airX = clamp(s.x, 66, 384);
    }
    if (i == 1) s.cool = 45;
    if (!i) {
      s.gun = s.x;
      if (s.front) s.gunY = 521-s.front.rise;
      s.lift = 1.6;
    }
    tell(['Geschütz im Anflug', 'Feuerrate +60 %', 'Kampfheli gibt dir Deckung'][i]);
  }
  const skill = () => may(s, 'skill') && useSkill(s, tell);
  function canDispatch() {
    return may(s, 'supply') && !s.result && s.calls > 0 && s.age >= DELIVERY_COOLDOWN;
  }
  function toggleCall() {
    if (canDispatch()) s.choosingCargo = !s.choosingCargo;
  }
  function selectCargo(index) {
    if (!canDispatch() || !s.choosingCargo || !Number.isInteger(index) || !cargo[index]) return;
    const count = loadFor(s, index);
    if (count < 1) return tell('Die Truppe ist voll');
    s.choosingCargo = false;
    s.calls--;
    deliver(index, count);
  }
  // The flight has a fixed destination. Recruits join the moving formation.
  function deliver(index, count) {
    s.kind = index;
    s.load = count;
    s.pad = clamp(s.x, 60, 390);
    s.eta = s.t + FLIGHT / s.speed;
    s.age = s.t - s.eta;
    s.remaining = count;
    s.drop = 0;
    tell(count + ' ' + cargo[index].name + ' im Anflug', 1.5);
  }
  function moveAndDeliver(dt, axis) {
    const t = s.t;
    if (axis) s.target = clamp(s.target + dt * 320 * pace(s) * axis, 37, 413);
    if(s.front) s.target = clamp(s.target,104,346);
    const stride = 550 * pace(s) * dt;
    s.x += clamp(s.target - s.x, -stride, stride);
    s.age = t - s.eta;
    if (s.remaining && s.age >= s.drop) {
      recruit(cargo[s.kind].kind);
      s.remaining--;
      s.next++;
      s.drop += LANDING / s.speed;
      if (!s.remaining) tell(s.load + ' ' + cargo[s.kind].name + ' eingetroffen', 1.3);
    }
    s.airX = clamp(s.x, 66, 384);
    // Fly higher when sharing the lane with artillery support.
    const crowded = s.active[0] > 0 && Math.abs(s.gun - s.x) < 70;
    const altitude = Math.max(168,(crowded ? 284 : 502)-(s.front?.rise||0));
    s.airY = s.active[2] > 0 ? s.airY + clamp(altitude-s.airY,-dt*490,dt*490) : altitude;
  }
  function formation(dt) {
    const A = s.army,
      t = s.t;
    let rangerCount = 0,
      front = 0;
    for (const a of A) {
      if (a.k) front++;
      else if (!a.sani) rangerCount++;
    }
    const frontRows = Math.ceil(front / 4);
    const rows = frontRows + Math.ceil((A.length - front) / 5);
    const gap = Math.min(53, 114 / Math.max(1, rows - 1));
    A.forEach((a, i) => {
      let heavy = i < front,
        slot = heavy ? i : i - front,
        limit = heavy ? 4 : 5,
        row = Math.floor(slot / limit);
      let cols = Math.min(limit, (heavy ? front : A.length - front) - limit * row);
      let step = cols <= 2 ? 62 : cols === 3 ? 50 : cols === 4 ? 42 : 35;
      let half = (cols - 1) * step / 2;
      const edge = s.front ? 80 : 22, rise = s.front?.rise||0;
      const centre = clamp(s.x, half + edge, 450-edge-half);
      a.marching = !!s.front?.moving;
      const slotX = centre + slot % limit * step - half;
      const slotY = (rows === 1 ? 614 : Math.max(571, 602 - (rows - 2) * 15) + gap * (row + (heavy ? 0 : frontRows))) - rise;
      if (a.arrival && t - a.arrival < .85) {
        const u = (t - a.arrival) / .85;
        const pad = a.pad ?? s.pad;
        a.x = pad + (slotX - pad) * u + Math.sin(u * Math.PI) * Math.sin(a.phase) * 12;
        a.y = 476 - rise + (slotY - 476 + rise) * u;
        a.formed = true;
        return;
      }
      follow(a, slotX, slotY, dt);
      a.cd -= dt;
      if (a.sani) {
        let u = A.reduce((b, v) => v.hp / v.maxHp < b.hp / b.maxHp ? v : b);
        u.hp = Math.min(u.maxHp, u.hp + dt * 9);
        if (front + rangerCount > 0) return;
      }
      // Look ahead during reload without reserving any new damage.
      if (a.k === 2) a.tracking = a.cd > 0 && a.cd < .48 ? combat.targetFor(a) : null;
      if (a.cd <= 0) {
        const power = damage(a.k, ranks[a.k]) * powerScale * s.boost.power * (a.k === 0 && rangerCount >= 6 ? 1.2 : 1) * drill(s);
        if (combat.shot(a, power, a.k === 2 ? SPLASH : 0)) a.cd = cooldowns[a.k] * (a.marching ? 1.22 : 1) / fireRate / s.boost.rate / (s.active[1] > 0 ? 1.6 : 1);
      }
    });
  }
  function support(dt) {
    s.lift = Math.max(0, s.lift - dt);
    s.cool -= dt;
    if (s.cool <= 0) s.kit[OVERDRIVE] = 1;
    s.active.forEach((v, i) => {
      if (v > 0) {
        s.active[i] -= dt;
        if (i != 1 && (i || s.lift <= .6) && Math.floor(v * 6) != Math.floor(s.active[i] * 6)) combat.shot({
          air: i === 2,
          turret: i === 0,
          x: i ? s.airX : s.gun,
          y: i ? s.airY : s.gunY
        }, SUPPORT_FIRE[i], i ? 48 : 0);
      }
    });
  }
  function step(axis = 0, forward = false) {
    // The cards lie on the table, nothing moves until one is taken.
    if (s.result || s.stand?.offer) return s.result;
    const dt = STEP;
    s.t += dt;
    moveAndDeliver(dt, axis);
    if (s.front) moveAssault(s, dt, forward);
    updateObjective(s, dt, tell);
    updateFinale(s, force, tell);
    if (s.fleet) updateFleet(s, dt, force, tell, combat.flash);
    if (machine) machine.update(s, dt, force, tell, combat.flash);
    if (s.control) updateControl(s, dt, tell, combat.shot);
    force.arrivals(tell);
    updateTasks(s, tell);
    updateShells(s, combat.flash);
    if (s.strikes) updateStrikes(s, tell, combat.flash);
    updateSkill(s);
    enemies.observe(dt);
    if (s.stand) updateStand(s, { force, tell, deliver });
    else if (!course) enemies.waves(force);
    combat.prepareTargets();
    formation(dt);
    if (s.medics) updateMedics(s, dt, health(0, ranks[0], ranks[3]) / health(0, 0, 0));
    support(dt);
    combat.project(dt);
    enemies.update(dt);
    if (s.front) resolveAssault(s, dt, tell);
    if (course) updateCourse(s, tools);
    s.fx = s.fx.filter(v => (v.life -= dt) > 0);
    if (!s.army.length || overrun(s)) s.result = 'lose';
    else if (complete(s) && settled(s)) s.result = 'win';
    else if (s.t >= limit) s.result = 'timeout';
    s.t = Math.min(limit, s.t);
    if (s.result) s.share = progress(s);
    return s.result;
  }
  // What the lessons of the introduction need from the parts above.
  const tools = { force, post: enemies.emplacement, flash: combat.flash };
  if (course) initCourse(s, tools);
  return {
    s,
    step,
    action,
    mortar: place => fireMortar(s, place, tell),
    // A place on the field or the name of a weapon. A boat in front of a ship wins,
    // and the squad follows one order at a time.
    mark: at => {
      const boat = s.fleet && typeof at !== 'string' && boatAt(s, at);
      if (boat) {
        s.mark = null;
        return focusBoat(s, boat, tell);
      }
      const part = !machine ? undefined : typeof at === 'string' ? at : moduleAt(s, at);
      if (part !== undefined) s.focus = null;
      markModule(s, part, tell);
    },
    skill,
    toggleCall,
    selectCargo,
    take: index => take(s, index),
    proceed: () => proceed(s, tools),
    repeat: () => repeat(s, tools)
  };
}
