import { STEP } from '../data/rules.js';
import { clamp } from '../core/math.js';
import { assists, base, calls, enemies, pause, phases, sky, waves, weapons } from '../data/flak.js';

// One round of the air defence. Same seed and same commands, same round. "free" is a
// round without waves and without an end of its own: the exercise in sim/drill.js and
// the quick game in sim/rush.js bring theirs. stock: rockets on board at the start,
// haste: how much sooner the enemies are there. They attack as fast as ever.
const { gun, rocket, guided } = weapons;
const TAU = 2 * Math.PI;

// How large something looks: 1 right in front, a quarter at the horizon.
export const scaleAt = far => 1 / (1 + 3 * far);
export const reachOf = f => {
  const { size, tall } = enemies[f.kind], half = size * scaleAt(f.far) / 2;
  return [half * .82, half * tall * .9];
};
export const alive = f => f.hp > 0 && !f.gone;

export function createFlak({ mission = {}, level = null, seed = 5000, assist = 1, free = false, stock = { rocket: rocket.count, guided: guided.count }, haste = 1 } = {}) {
  const s = {
    flak: true, mission, level, seed, assist,
    t: 0, result: null, share: 0,
    // Where the gun points, and how fast it turns.
    x: 0, y: 14, vx: 0, vy: 0, edge: 0,
    heat: 0, resting: 0, firing: false, next: 0, muzzle: 0,
    ammo: { ...stock }, most: stock, ready: 0,
    foes: [], shots: [], fx: [], lock: null, held: 0,
    base: { hp: base, full: base, hit: -9 },
    wave: 0, since: 0, sent: 0, resume: 1.5,
    kills: 0, escaped: 0, loss: 0, broken: 0,
    msg: '', until: 0, tone: 'call'
  };
  const help = () => assists[s.assist], total = waves.reduce((n, w) => n + w.contacts.length, 0);
  let serial = 0;
  function random() {
    s.seed = s.seed * 16807 % 2147483647;
    return s.seed / 2147483647;
  }
  function tell(msg, seconds = 2, tone = 'call') {
    Object.assign(s, { msg, until: s.t + seconds, tone });
  }
  const effect = (type, x, y, far, life, more) => s.fx.push({ type, x, y, far, life, full: life, ...more });

  function spawn(kind, x, y, tame = false) {
    const { hp } = enemies[kind], side = Math.sign(x) || 1;
    const f = { id: serial++, kind, hp, full: hp, tame, home: x, high: y, x, y: y * .5, far: 1, age: 0, turn: random() * TAU, side,
      state: 'come', clock: 0, visits: 0, aim: 0, taken: 0, flash: 0, bank: 0, gone: false };
    if (kind === 'jet') Object.assign(f, { x: side * 104, y, far: .62, passes: 0 });
    if (kind === 'boss') Object.assign(f, { phase: 0, escort: 0 });
    s.foes.push(f);
    return f;
  }

  // The enemy nearest to the sight, in degrees from its middle.
  const away = f => Math.hypot(f.x - s.x, f.y - s.y);
  function closest(within, worth = away) {
    let best = null, least = within;
    for (const f of s.foes) if (alive(f) && Math.abs(f.x) < 92) {
      const d = worth(f);
      if (d < least) [best, least] = [f, d];
    }
    return best;
  }
  function hurt(f, amount, x = f.x, y = f.y) {
    if (!alive(f)) return;
    f.hp -= amount;
    f.flash = .12;
    if (f.state === 'aim') f.taken += amount;
    if (f.hp > 0) {
      if (f.kind === 'boss') change(f);
      return;
    }
    f.hp = 0;
    s.kills++;
    effect('blast', f.x, f.y, f.far, f.kind === 'boss' ? 2.6 : .9, { kind: f.kind });
    if (f.kind === 'boss') s.fall = { x: f.x, y: f.y, far: f.far, at: s.t };
  }
  function change(f) {
    const share = f.hp / f.full, phase = phases.findLastIndex(p => share <= p.from);
    if (phase <= f.phase) return;
    f.phase = phase;
    f.escort = 1.5;
    effect('burst', f.x, f.y, f.far, .8);
    tell(calls.phases[phase], 2.8);
  }

  function steer(dt, input) {
    const { slow, pull, near } = help(), want = clamp(Math.hypot(input.x, input.y), 0, 1), length = Math.hypot(input.x, input.y) || 1;
    // Automatic help goes for whoever is about to attack, then for the nearest one.
    const target = near && closest(near, f => away(f) - (near > 90 && f.state === 'aim' ? 60 : 0) - (near > 90 && f === s.aimed ? 14 : 0));
    s.aimed = target || null;
    const calm = target && away(target) < 7.5 ? slow : 1, blend = Math.min(1, dt / (want ? sky.ease : sky.stop));
    s.vx += (input.x / length * want * sky.turn[0] * calm - s.vx) * blend;
    s.vy += (input.y / length * want * sky.turn[1] * calm - s.vy) * blend;
    let dx = s.vx * dt, dy = s.vy * dt;
    if (target && pull) {
      // The player always has the last word: help fades while the pad is pushed.
      const dist = away(target), step = Math.min(dist, pull * dt * (1 - .75 * want) * (near > 90 ? Math.min(1, .25 + dist / 12) : 1));
      if (dist > .15) { dx += (target.x - s.x) / dist * step; dy += (target.y - s.y) / dist * step; }
    }
    const x = clamp(s.x + dx, -sky.side, sky.side), y = clamp(s.y + dy, sky.low, sky.high);
    // Tells the view that the sky ends here.
    s.edge = x !== s.x + dx && Math.abs(input.x) > .3 ? Math.sign(x) : 0;
    [s.x, s.y] = [x, y];
  }

  function shoot(dt, held) {
    if (s.resting > 0) {
      s.resting = Math.max(0, s.resting - dt);
      s.heat = s.resting / gun.rest;
      s.firing = false;
      if (!s.resting) s.cooled = true;
      return;
    }
    s.firing = held;
    if (!held) {
      s.heat = Math.max(0, s.heat - dt / gun.cool);
      return;
    }
    s.heat += dt / gun.heat;
    while (s.t >= s.next) {
      s.next = Math.max(s.next, s.t - STEP) + 1 / gun.rate;
      s.muzzle++;
      const x = s.x + (random() - .5) * gun.spread, y = s.y + (random() - .5) * gun.spread, grace = help().grace;
      // The first one in the line of fire takes the hit.
      const hit = s.foes.filter(f => alive(f)).sort((a, b) => a.far - b.far)
        .find(f => { const [w, h] = reachOf(f); return ((x - f.x) / (w + grace)) ** 2 + ((y - f.y) / (h + grace)) ** 2 <= 1; });
      effect('tracer', x, y, hit ? hit.far : 1, .09, { barrel: s.muzzle % 2 });
      if (!hit) continue;
      effect('spark', x, y, hit.far, .22);
      hurt(hit, gun.damage, x, y);
    }
    if (s.heat < 1) return;
    s.heat = 1;
    s.resting = gun.rest;
    tell(calls.hot, 1.4, 'info');
  }

  // The lock needs a moment. It stays with its target as long as that is close.
  function seek(dt) {
    const keep = s.lock && alive(s.lock) && away(s.lock) < guided.reach && Math.abs(s.lock.x) < 92 ? s.lock : null;
    const near = closest(guided.reach), best = keep && near !== keep && near && away(near) > away(keep) * .55 ? keep : near;
    if (best !== s.lock) { s.lock = best; s.held = 0; }
    s.held = best ? Math.min(guided.lock, s.held + dt) : 0;
  }
  const locked = () => !!s.lock && s.held >= guided.lock;
  const may = kind => !s.result && s.t >= s.ready && s.ammo[kind] > 0;
  function fire(kind) {
    if (s.result || s.t < s.ready) return false;
    if (!s.ammo[kind]) { tell(calls.empty, 1.2, 'info'); return false; }
    // Without a target nothing is wasted.
    if (kind === 'guided' && !locked()) { tell(calls.none, 1.2, 'info'); return false; }
    s.ammo[kind]--;
    s.ready = s.t + weapons[kind].pause;
    s.shots.push({ kind, x: s.x, y: s.y, from: [s.x, s.y], foe: kind === 'guided' ? s.lock : null, age: 0 });
    return true;
  }
  function fly(dt) {
    for (const m of s.shots) {
      const { flight, damage, blast = 4 } = weapons[m.kind];
      m.age += dt;
      if (m.foe && !alive(m.foe)) m.foe = closest(14, f => Math.hypot(f.x - m.x, f.y - m.y));
      if (m.foe) [m.x, m.y] = [m.foe.x, m.foe.y];
      if (m.age < flight) continue;
      m.done = true;
      effect('burst', m.x, m.y, m.foe?.far ?? .4, .55);
      const struck = m.kind === 'guided' ? [m.foe].filter(Boolean) : s.foes.filter(f => {
        const [w, h] = reachOf(f);
        return alive(f) && Math.hypot(Math.max(0, Math.abs(f.x - m.x) - w), Math.max(0, Math.abs(f.y - m.y) - h)) < blast;
      });
      for (const f of struck) hurt(f, damage);
      s.struck = m.kind;
      if (struck.length) s.landed = m.kind;
    }
    s.shots = s.shots.filter(m => !m.done);
  }

  function attack(f) {
    const { hurts } = enemies[f.kind];
    s.base.hp = Math.max(0, s.base.hp - hurts);
    s.base.hit = s.t;
    effect('impact', f.x * .7, -6, .6, 1.2);
    tell(calls.hit, 1.2, 'bad');
  }
  function depart(f) {
    f.state = 'leave';
    f.clock = 0;
  }
  function move(f, dt) {
    const kind = enemies[f.kind], { near, come, aims, sway } = kind, before = f.x;
    f.age += dt * haste;
    f.clock += dt;
    f.flash = Math.max(0, f.flash - dt);
    if (f.kind === 'jet') return cross(f, dt, kind);
    const phase = phases[f.phase ?? 0], pace = f.kind === 'boss' ? phase.pace : 1;
    f.turn += dt * pace * (f.kind === 'scout' ? 1.15 : .7);
    const wide = sway[0] * (f.state === 'come' ? Math.min(1, f.age / come) : 1);
    if (f.state === 'leave') {
      f.y += 13 * dt;
      f.x += f.side * 16 * dt;
      f.far = Math.min(1, f.far + dt * .3);
      if (f.clock > 2.6) { f.gone = true; s.escaped++; }
    } else {
      const share = Math.min(1, f.age / come), ease = share * share * (3 - 2 * share);
      f.far = 1 - (1 - near) * ease;
      f.x = f.home + wide * Math.sin(f.turn);
      f.y = f.high * (.5 + .5 * ease) + sway[1] * Math.sin(f.turn * 1.7);
      if (f.state === 'come' && share === 1) { f.state = 'wait'; f.clock = 0; if (f.kind === 'boss') tell(calls.phases[0], 3); }
      else if (!f.tame && f.state === 'wait' && f.clock > (f.kind === 'boss' ? phase.wait : f.visits ? kind.wait : .8)) { f.state = 'aim'; f.clock = f.taken = 0; }
      else if (f.state === 'aim') {
        if (f.kind === 'boss' && f.taken >= phase.stagger) {
          f.state = 'wait';
          f.clock = 0;
          s.broken++;
          effect('burst', f.x, f.y, f.far, .6);
          tell(calls.broken, 1.4, 'good');
        } else if (f.clock >= aims) {
          attack(f);
          f.visits++;
          f.state = 'wait';
          f.clock = 0;
          if (f.visits === kind.visits) depart(f);
        }
      }
    }
    if (f.kind === 'boss' && phase.escort && (f.escort -= dt) <= 0) {
      f.escort = phase.escort;
      if (s.foes.filter(o => alive(o) && o !== f).length < 2) spawn('scout', clamp(f.x + (random() < .5 ? -26 : 26), -80, 80), 12 + 10 * random());
    }
    f.aim = f.state === 'aim' ? f.clock / aims : 0;
    f.bank += (clamp((f.x - before) / dt / 40, -.5, .5) - f.bank) * Math.min(1, dt * 5);
  }
  // One pass from edge to edge. The warning runs before the middle of its way.
  function cross(f, dt, kind) {
    if (f.state === 'wait') {
      f.gone = false;
      if (f.clock < kind.wait) return;
      f.state = 'come';
      f.clock = 0;
      f.side = -f.side;
    }
    const speed = kind.speed * (f.tame ? .5 : 1), where = f.x = f.side * (104 - speed * f.clock), middle = 1 - Math.abs(where) / 104;
    f.far = .62 - (.62 - kind.near) * middle;
    f.y = f.high - 7 * middle;
    f.bank = -f.side * .28;
    // The attack falls a little behind the middle.
    const left = (104 + 8) / speed - f.clock;
    f.state = !f.tame && left > 0 && left < kind.aims ? 'aim' : 'come';
    f.aim = f.state === 'aim' ? 1 - left / kind.aims : 0;
    if (!f.tame && left <= 0 && f.visits === f.passes) { attack(f); f.visits++; }
    if (f.clock * speed < 208) return;
    f.passes = f.visits;
    if (f.visits >= kind.visits) { f.gone = true; s.escaped++; return; }
    f.state = 'wait';
    f.clock = 0;
  }

  // Waves follow each other when the sky is clear again.
  function direct(dt) {
    if (s.wave >= waves.length) return;
    if (s.resume > 0) {
      s.resume -= dt;
      if (s.resume <= 0) { s.since = 0; s.sent = 0; tell(waves[s.wave].call, 3.4); }
      return;
    }
    s.since += dt;
    const { contacts } = waves[s.wave];
    while (s.sent < contacts.length && contacts[s.sent][0] <= s.since) {
      const [, kind, x, y] = contacts[s.sent++];
      spawn(kind, x, y);
    }
    // A quick player does not wait for the next contact.
    if (s.sent < contacts.length && !s.foes.some(alive) && contacts[s.sent][0] - s.since > 1.6) s.since = contacts[s.sent][0] - 1.6;
    if (s.sent < contacts.length || s.foes.some(alive)) return;
    s.wave++;
    s.resume = s.wave < waves.length ? pause : 0;
  }
  // Two thirds for everyone who is done with, the rest for the boss.
  function progress() {
    const boss = s.foes.find(f => f.kind === 'boss'), done = waves.slice(0, s.wave).reduce((n, w) => n + w.contacts.length, 0) + (s.wave < waves.length && s.resume <= 0 ? Math.max(0, s.sent - s.foes.filter(f => alive(f)).length) : 0);
    return s.result === 'win' ? 1 : clamp(.66 * Math.min(1, done / total) + (boss ? .33 * (1 - boss.hp / boss.full) : 0), 0, .99);
  }

  function step(input = { x: 0, y: 0, fire: false }) {
    if (s.result) return true;
    s.t += STEP;
    steer(STEP, input);
    for (const f of s.foes) if (f.hp > 0 && !f.gone) move(f, STEP);
    seek(STEP);
    shoot(STEP, !!input.fire);
    fly(STEP);
    for (const e of s.fx) e.life -= STEP;
    s.fx = s.fx.filter(e => e.life > 0);
    s.foes = s.foes.filter(f => f.hp > 0 && !f.gone || f.kind === 'boss');
    if (free) return false;
    direct(STEP);
    s.share = Math.max(s.share, progress());
    // Falls the base, the mission is lost. The boss has to be beaten, waiting does not win.
    if (s.base.hp <= 0 || s.t > sky.limit) s.result = 'lose';
    else if (s.wave >= waves.length) { s.result = 'win'; s.share = 1; tell(calls.won, 4); }
    return !!s.result;
  }
  return {
    s, step, spawn, locked,
    can: kind => may(kind) && (kind !== 'guided' || locked()),
    rocket: () => fire('rocket'),
    guided: () => fire('guided'),
    help(index) { if (assists[index]) s.assist = index; }
  };
}
