import { bossShape, createBosses } from './bosses.js';
import { cannon, platform, bus } from './vehicles.js';
import { plate } from './paint.js';

// Things with a fixed place: high posts, the convoy and the boss.
export function createStructures(g, { rect, label }, figures, soldiers) {
  const paintBoss = createBosses(g);
  // Steel shield on the deck. Whoever leans out beside it can be hit.
  function parapet(x, y, side, open) {
    const left = x - side * 5 - 17;
    rect(left - 1, y - 23, 36, 27, '#0a121e');
    rect(left, y - 22, 34, 24, '#3a4a5c');
    rect(left, y - 22, 34, 3, '#93a7b8');
    rect(left + 2, y - 16, 30, 4, '#0c1624');
    rect(left + 3, y - 3, 28, 2, open ? '#ff5a45' : '#6fd9e8');
  }
  function post(s, w) {
    const { x, y } = w, u = s.foes.find(a => a.deck === w);
    platform(g, x, y);
    if (!u) return;
    if (u.mg) cannon(g, 'mg', u, s.t);
    else {
      g.save();
      g.translate(0, 3);
      soldiers.body(u, true);
      g.restore();
      parapet(x, y, w.side, u.peek > .62);
    }
    const color = u.mg ? '#ffbb58' : '#ff7167', top = y - (u.mg ? 66 : 74), wide = u.mg ? 74 : 60;
    plate(g, x - wide / 2, top, wide, 19, 4);
    g.fillStyle = '#081321ed';
    g.fill();
    label(x, top + 12.5, u.mg ? 'GESCHÜTZ' : 'SNIPER', color, 11);
    rect(x - wide / 2 + 4, top + 15, wide - 8, 2.4, '#3a3036');
    rect(x - wide / 2 + 4, top + 15, (wide - 8) * u.hp / u.full, 2.4, color);
  }
  function convoy(s) {
    const c = s.convoy, x = s.wagon;
    bus(g, x, s.t);
    const share = c.hp / c.full, color = share > .5 ? '#6fe9c8' : share > .25 ? '#ffbe66' : '#ff6a55';
    // The bar flares up with every hit.
    rect(x - 34, 499, 68, 9, s.t - c.hit < .15 ? '#fff1e2' : '#0a121e');
    rect(x - 32, 501, 64, 5, '#2b3440');
    rect(x - 32, 501, 64 * share, 5, color);
    if (c.halted) label(x, 492, 'STEHT', '#ffd68a', 12);
  }
  function goal(s) {
    if (s.mission.goal === 'convoy') convoy(s);
    if (s.boss && !bossShape(s)) boss(s);
  }
  function boss(s) {
    const b = s.boss, shape = bossShape(s);
    if (shape) paintBoss(s, shape);
    // Only until its pictures have arrived.
    else cannon(g, 'boss', b, s.t);
    if (b.hp <= 0) return;
    // On its way from the horizon the label stays below the instruments. Kurogane
    // is too tall for that, so it stands at his feet until there is room.
    const y = shape ? shape.top - 32 : b.y - 99;
    status(s, b, !b.screen ? Math.max(112, y) : y < 128 ? b.foot + 16 : y);
  }
  const names = { stun: 'STEHT STILL', charge: 'LÄDT · VOLLES FEUER' };
  function stateOf(b) {
    if (names[b.mode]) return [names[b.mode], '#ff603c'];
    if (b.screen) return b.screen.broken ? ['OHNE SCHILD', '#ff603c'] : ['SCHILD', '#68dcff'];
    return b.armored ? ['GEPANZERT', '#68dcff'] : ['KÜHLT AB', '#ff603c'];
  }
  // Shield or not, and the health with marks where the boss changes.
  function status(s, b, y) {
    const [words, color] = stateOf(b), left = b.x - 70;
    rect(left, y, 140, 26, '#10151f');
    // While he charges the plate fills up with the damage that breaks the shot.
    if (b.mode === 'charge') rect(left, y, 140 * Math.min(1, b.strain / b.need), 26, '#8a3a12');
    label(b.x, y + 17, words, color === '#ff603c' && b.mode === 'charge' ? '#ffd9b0' : color, b.mode === 'charge' ? 11.5 : 14);
    rect(left, y + 26, 140 * b.hp / b.full, 4, color);
    for (const share of [.3, .7]) rect(left + 140 * share, y + 25, 1.5, 6, '#fff1e2');
  }
  return { post, goal, boss };
}
