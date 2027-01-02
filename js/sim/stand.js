import { boosts, siege, waves } from '../data/quick.js';
import { clamp } from '../core/math.js';
import { cargo, seats } from '../data/units.js';

// The quick game on the ground: wave after wave until nobody stands. After each one
// the round waits for a choice between three cards, see "take". Enemies grow faster
// than any squad can, so every round comes to an end.
const curve = ([a, b], n) => 1 + a * (n - 1) + b * (n - 1) ** 2;
export const waveOf = n => waves[(n - 1) % waves.length];
// The next wave that makes the ability ready again.
export const heavyAfter = n => { do n++; while (!waveOf(n).heavy); return n; };
export const gainOf = (card, s) => { const { gain } = boosts[card.boost]; return gain[Math.min(s.stand.taken[card.boost], gain.length - 1)]; };

export function initStand(s) {
  s.stand = {
    wave: 0, points: 0, fighting: false, at: siege.first,
    left: 0, next: 0, sent: 0, seen: 0, quiet: 0,
    // Cards to choose from, soldiers on their way, and how often each boost was taken.
    offer: null, due: null, taken: boosts.map(() => 0),
    // Its own random numbers: a choice never changes how the enemies aim.
    seed: s.seed % 7919 + 17
  };
  s.calls = siege.calls;
  s.strikes.next = Infinity;
}
function pick(k, n) {
  k.seed = k.seed * 16807 % 2147483647;
  return k.seed % n;
}

// Everyone a flight brings. The squad of the quick game has a limited number of
// seats, those in the air have theirs already.
const seatsOf = index => seats[cargo[index].kind];
export function loadFor(s, index) {
  if (!s.stand) return s.loads[index];
  const taken = s.army.reduce((n, a) => n + seats[a.sani ? 3 : a.k], s.remaining && s.remaining * seatsOf(s.kind));
  return Math.max(0, Math.min(s.loads[index], Math.floor((siege.seats - taken) / seatsOf(index))));
}

// One card of each sort: troops, support, a lasting improvement.
function cards(s) {
  const k = s.stand, troops = [0, 1].map(kind => ({ kind, count: loadFor(s, kind) })).filter(c => c.count);
  const useful = s.order.filter(i => s.kit[i] < siege.uses).sort((a, b) => s.kit[a] - s.kit[b]);
  const first = pick(k, boosts.length);
  return [
    troops.length ? { type: 'troops', ...troops[pick(k, troops.length)] } : { type: 'heal' },
    // With full pockets there is a second improvement instead.
    useful.length ? { type: 'support', id: useful.length > 1 && s.kit[useful[0]] === s.kit[useful[1]] ? useful[pick(k, 2)] : useful[0] } : { type: 'boost', boost: (first + 1) % boosts.length },
    { type: 'boost', boost: first }
  ];
}
export function take(s, index) {
  const k = s.stand, card = k?.offer?.[index];
  if (!card) return false;
  if (card.type === 'troops') k.due = card;
  if (card.type === 'heal') for (const a of s.army) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * siege.heal);
  if (card.type === 'support') s.kit[card.id]++;
  if (card.type === 'boost') {
    const { key } = boosts[card.boost], gain = gainOf(card, s);
    s.boost[key] = key === 'guard' ? s.boost.guard * (1 - gain) : s.boost[key] + gain;
    k.taken[card.boost]++;
  }
  k.offer = null;
  k.at = s.t + siege.rest;
  return true;
}

export function updateStand(s, { force, tell, deliver }) {
  const k = s.stand, n = k.wave;
  k.points += (s.kills - k.seen) * siege.points * n;
  k.seen = s.kills;
  if (k.due && !s.remaining) {
    deliver(k.due.kind, k.due.count);
    k.due = null;
  }
  if (!k.fighting) {
    if (s.t >= k.at) begin(s, force, tell);
  } else if (k.left) {
    if (s.t >= k.next) send(s, force);
  } else if (s.foes.length || s.strikes.list.length) k.quiet = s.t;
  // The last one has time to fall before the cards come.
  else if (s.t - k.quiet >= siege.calm) {
    k.points += siege.clear * n;
    k.fighting = false;
    s.strikes.next = Infinity;
    k.offer = cards(s);
  }
  // Whoever has just come is as tough as the wave.
  for (const f of s.foes) if (!f.raised) {
    const more = curve(siege.health, k.wave);
    f.raised = true;
    f.full *= more;
    f.hp *= more;
    if (f.shield) f.shield *= more;
  }
}
function begin(s, force, tell) {
  const k = s.stand, n = ++k.wave, wave = waveOf(n), [first, more, most] = siege.count, again = Math.ceil(n / waves.length);
  k.fighting = true;
  k.left = Math.min(most, Math.round(first + more * (n - 1)));
  k.sent = 0;
  k.next = s.t;
  s.threat = curve(siege.harm, n);
  for (let i = 0; i < again; i++) for (const kind of wave.with ?? []) {
    if (kind === 'tank') force.tank({ x: 226 + (i % 2 ? 60 : -60) * Math.min(1, again - 1) });
    else if (kind === 'gunship') force.gunship(i % 2 ? 1 : -1);
    else force.captain('STURMFÜHRER', siege.captain);
  }
  // A heavy wave is what the ability of the commander is for.
  if (wave.heavy) s.skill.left = 1;
  const [from, pause, less, least] = siege.mortar;
  if (n >= from) Object.assign(s.strikes, { every: Math.max(least, pause - less * (n - from)), next: s.t + 5 });
  tell('Welle ' + n + ' · ' + wave.name + (wave.heavy ? ' · Fähigkeit bereit' : ''), 2.6);
}
function send(s, force) {
  const k = s.stand, { kinds, group } = waveOf(k.wave), [slow, less, least] = siege.pace;
  if (s.foes.length >= siege.crowd) return;
  const count = Math.min(k.left, group ?? 1);
  if (group) force.group(count, kinds);
  else force.muster(kinds[k.sent % kinds.length]);
  k.sent += count;
  k.left -= count;
  k.next = s.t + clamp(slow - less * (k.wave - 1), least, slow) * count;
}
