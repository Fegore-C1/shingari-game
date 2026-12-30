import { clamp } from '../core/math.js';
import { standing } from './assets.js';

// The medical squad. Three medics walk up from behind,
// follow the squad, treat whoever needs it most and leave in order. They can be
// hurt, but they are guests: they do not fire, take no seat, count as no loss
// and cannot hold a position on their own. The fallen stay fallen.
export const MEDICS = Object.freeze({
  stay: 15,          // seconds from their arrival at the formation
  hp: 2,             // health compared with a ranger of the same training
  walk: 118, run: 330,
  beat: .5,          // one step of a treatment
  heal: 5,           // health per step, grows with the training of the patient
  repair: .018,      // share of the barrier per step, one medic at a time
  urgent: .2,        // and how much sooner he goes there than to a soldier
  well: .985         // nobody is treated above this share
});
const START = 868, GONE = 850, REAR = 38, LOWEST = 752;
const sides = [-1, 1, 0];

export function callMedics(s, health) {
  s.medics = {
    phase: 'come', until: null,
    list: sides.map((side, i) => ({
      guest: true, medic: true, sani: true, k: 0, look: 0, id: 900 + i, side,
      phase: 1.3 + 2.1 * i, stride: .94 + .09 * i, settling: .05 + .06 * i,
      x: clamp(s.x + 48 * side, 40, 410), y: START + 13 * i,
      hp: health * MEDICS.hp, maxHp: health * MEDICS.hp,
      patient: null, treating: false, beat: MEDICS.beat, given: 0
    }))
  };
}

// Barrier and things on the quay are looked after like a patient, the worst first.
function structure(s) {
  const { gate } = s, a = s.assets && standing(s).sort((a, b) => a.hp / a.full - b.hp / b.full)[0];
  if (a) return { thing: a, share: a.hp / a.full, x: a.x, y: a.y + 16 };
  return gate?.hp > 0 ? { thing: gate, share: gate.hp / gate.full, x: clamp(s.x, 70, 380), y: 540 } : null;
}
const share = p => p.thing ? p.thing.hp / p.thing.full : p.hp / p.maxHp;
const open = (s, p) => p && share(p) < MEDICS.well && (p.thing ? p.thing.hp > 0 : p.hp > 0 && s.army.includes(p));

// The weakest first. Two medics share a patient only when nobody else is hurt
// or when he is as big as a gun.
function choose(s, m, list) {
  const taken = p => list.filter(o => o !== m && (p.thing ? o.patient?.thing === p.thing : o.patient === p)).length;
  const place = structure(s), wounded = s.army.filter(a => share(a) < MEDICS.well && !(a.arrival && s.t - a.arrival < .85));
  const free = [...wounded.filter(a => !taken(a) || a.k === 2), ...(place && place.share < MEDICS.well && !taken(place) ? [place] : [])];
  const from = free.length ? free : wounded;
  const need = p => share(p) - (p.thing ? MEDICS.urgent : 0);
  return from.sort((a, b) => need(a) - need(b) || Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] || null;
}
function beside(s, m, p) {
  if (p.thing) return p;
  if (p.k === 2) return { x: p.x + 38 * m.side, y: p.y + (m.side ? 12 : 26) };
  return { x: p.x + 15 * (m.side || 1), y: p.y + 7 };
}
function go(m, goal, speed, dt) {
  const dx = goal.x - m.x, dy = goal.y - m.y, d = Math.hypot(dx, dy), step = speed * dt;
  if (d <= step) [m.x, m.y] = [goal.x, goal.y];
  else {
    m.x += dx / d * step;
    m.y += dy / d * step;
  }
  return Math.max(0, d - step);
}
function treat(s, m, p, growth) {
  if (p.thing) p.thing.hp = Math.min(p.thing.full, p.thing.hp + p.thing.full * MEDICS.repair);
  else {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + MEDICS.heal * growth);
    m.given += p.hp - before;
  }
  // Every second step shows what it brought.
  m.odd = !m.odd;
  if (m.odd || p.thing) return;
  if (m.given >= 1) s.fx.push({ x: p.x, y: p.y - 46, heal: Math.round(m.given), life: .7 });
  m.given = 0;
}

// growth: how much more health the troops have than without any training.
export function updateMedics(s, dt, growth) {
  const team = s.medics, { list } = team;
  if (!list.length) {
    s.medics = null;
    return;
  }
  const last = Math.max(...s.army.map(a => a.y), 0) || LOWEST - REAR, rear = Math.min(LOWEST, last + REAR);
  const slot = m => ({ x: clamp(s.x + 50 * m.side, 30, 420), y: rear + (m.side ? 0 : 9) });
  if (team.phase === 'work' && s.t >= team.until) team.phase = 'leave';
  for (const m of list) {
    m.treating = false;
    if (team.phase === 'leave') {
      m.patient = null;
      go(m, { x: m.x, y: GONE + 40 }, MEDICS.walk, dt);
      continue;
    }
    if (team.phase === 'come') {
      // They hurry sideways, but walk up in step.
      const goal = slot(m);
      m.x += clamp(goal.x - m.x, -MEDICS.run * .6 * dt, MEDICS.run * .6 * dt);
      m.y += clamp(goal.y - m.y, -MEDICS.walk * dt, MEDICS.walk * dt);
      m.there = Math.abs(goal.y - m.y) < 4;
      continue;
    }
    m.beat -= dt;
    if (!open(s, m.patient) || m.beat <= 0 && !m.near) m.patient = choose(s, m, list);
    // Places move along with the squad.
    if (m.patient?.thing) m.patient = structure(s);
    const p = m.patient;
    m.near = go(m, p ? beside(s, m, p) : slot(m), MEDICS.run, dt) < 9;
    m.treating = !!p && m.near;
    if (m.beat > 0) continue;
    m.beat = MEDICS.beat;
    if (!m.treating) continue;
    treat(s, m, p, growth);
    // Someone else may need help much more by now.
    const next = choose(s, m, list);
    if (next && share(next) < share(p) - .3) m.patient = next;
  }
  if (team.phase === 'come' && list.every(m => m.there)) {
    team.phase = 'work';
    team.until = s.t + MEDICS.stay;
  }
  if (team.phase === 'leave') team.list = list.filter(m => m.y < GONE);
}
