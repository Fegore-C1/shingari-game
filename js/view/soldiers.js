import { clamp } from '../core/math.js';
import { createMotion } from './motion.js';
import { plate } from './paint.js';

// Foot soldiers of both sides: stance, muzzle flash, badges and the fallen.
// Rows in the painted sheets: 0–3 own troops, 4–7 enemies.
const sheetRow = (a, red) => red
  ? a.station ? 7 : a.k === 2 || a.elite ? 6 : a.k === 1 || a.role === 'scout' ? 5 : 4
  : a.sani ? 3 : a.k === 1 ? 1 : a.look;
const size = (a, red) => red
  ? (24.5 + a.y * .036) * (a.elite ? 1.42 : a.k === 2 ? 1.17 : a.station ? 1.19 : 1)
  : a.k === 1 ? 63 : 55;

export function createSoldiers(g, { rect, line, label }, figures) {
  const pose = createMotion();
  let t = 0;
  function begin(s) {
    t = s.t;
    pose.scroll = s.front?.scroll || 0;
    figures.round(s.mission);
  }
  // Stance in the current picture. Shadows need it before the body.
  function stance(a, red) {
    const m = pose(a, t, red);
    // Glide between standing and kneeling instead of jumping.
    const dt = Math.max(0, Math.min(.1, t - (m.drawnAt ?? t)));
    m.tall = m.tall === undefined ? m.height : m.tall + (m.height - m.tall) * (1 - Math.exp(-dt * 17));
    m.drawnAt = t;
    return { id: sheetRow(a, red), m, h: size(a, red) * m.tall };
  }
  function shadow(a, red) {
    if (a.station || a.k === 2 && !red) return;
    const { id, m, h } = stance(a, red);
    const landing = a.arrival ? clamp((t - a.arrival) / .85, .2, 1) : 1;
    g.save();
    g.translate(a.x, a.y);
    figures.shadow(id, h, m.facing, m.pose, landing);
    g.restore();
  }
  // Short flame along the line of fire, right at the painted muzzle.
  function flash(a, red, { id, m, h }, facing) {
    const tip = figures.muzzle(id, h, facing, m.pose), scale = red ? .7 + a.y * .0006 : 1;
    const dx = (a.shotTargetX ?? a.x) - a.x, dy = (a.shotTargetY ?? a.y + m.direction * 200) - a.y;
    g.translate(tip.x, tip.y);
    figures.spark(0, 0, 5.5 * scale, red ? '#ff8a4a' : '#ffc46a');
    g.rotate(Math.atan2(dy, dx) - m.lean);
    g.scale(scale, scale);
    g.fillStyle = red ? '#ff7a3c' : '#ffb54a';
    g.beginPath();
    g.moveTo(-1, -2.1);
    g.lineTo(5 + m.kick * 6, 0);
    g.lineTo(-1, 2.1);
    g.fill();
    rect(0, -.8, 4, 1.6, '#fffbe6');
  }
  function body(a, red) {
    const look = stance(a, red), { id, m, h } = look;
    const facing = m.moving ? m.facing : m.flip, sign = facing ? -1 : 1;
    g.save();
    g.translate(a.x, a.y);
    g.translate(-sign * (m.kick + 1.8 * m.impact), -m.direction * (m.kick * 1.65 + m.impact * 2.3));
    g.translate(0, m.bob);
    g.rotate(m.lean);
    figures.body(id, h, facing, m.flip, m.pose, m.impact > .4 ? .3 * m.impact : 0);
    if (m.flash) flash(a, red, look, facing);
    g.restore();
    if (a.elite) title(a);
  }
  // Captains carry their rank and health above the head.
  function title(a) {
    if (!a.title) return label(a.x, a.y - 67, 'ELITE', '#ffd68a', 11);
    const w = a.title.length * 7.6 + 12, x = clamp(a.x, w / 2 + 4, 446 - w / 2), y = a.y - 82;
    plate(g, x - w / 2, y, w, 21, 4);
    g.fillStyle = '#081321ed';
    g.fill();
    label(x, y + 13, a.title, '#ffd68a', 11);
    rect(x - w / 2 + 4, y + 16.5, w - 8, 2.4, '#3a3036');
    rect(x - w / 2 + 4, y + 16.5, (w - 8) * Math.max(0, a.hp) / a.full, 2.4, '#ffbe66');
  }
  // Riot shield. Its frame loses colour as it wears down.
  function shield(a) {
    const wear = clamp(a.shield / 36, 0, 1), k = .72 + a.y / 1500;
    g.save();
    g.translate(a.x, a.y - 3);
    g.scale(k, k);
    plate(g, -13, -27, 26, 28, 5);
    g.fillStyle = '#12304ad0';
    g.fill();
    g.strokeStyle = wear > .5 ? '#9be4ff' : '#c99a86';
    g.lineWidth = 2;
    g.stroke();
    rect(-9, -22, 18, 5, '#8fdcff');
    rect(-9, -4, 18 * wear, 2, '#6fd0ff');
    g.restore();
  }
  // Badge above the head, so the soldier stays visible.
  function cross(a) {
    const top = a.y - 37 - a.y * .036;
    plate(g, a.x - 7, top, 14, 14, 3);
    g.fillStyle = '#07231ae8';
    g.fill();
    rect(a.x - 5, top + 5.6, 10, 2.8, '#79ffad');
    rect(a.x - 1.4, top + 2, 2.8, 10, '#79ffad');
  }
  function enemy(a) {
    body(a, true);
    if (a.routeBank && a.y === a.routeBank[2] - 20 && a.hold > 0) label(a.x, a.y - 35, '◆', '#ffdb93', 11);
    // Scouts keep a low profile. Leave their silhouette readable.
    if (a.low) for (const side of [-4, 4]) line(a.x + side, a.y - 33, a.x, a.y - 30, '#fdb257', 1.8);
    if (a.role === 'shield' && a.shield > 0) shield(a);
    if (a.role === 'medic') cross(a);
  }
  // Bodies stay on the ground for a moment.
  function fallen(list) {
    for (const b of list.bodies) {
      const { angle, squeeze, alpha, landing } = list.shape(b, t);
      const { id, m, h } = stance(b.u, b.red);
      g.save();
      g.translate(b.x, b.ground + pose.scroll);
      g.globalAlpha = alpha;
      if (landing) {
        g.strokeStyle = b.red ? '#ff9a7c' : '#8fe9ff';
        g.lineWidth = 1.4 * (1 - landing);
        g.beginPath();
        g.ellipse(b.side * h * .42, -1, h * (.3 + .4 * landing), h * (.1 + .13 * landing), 0, 0, 7);
        g.stroke();
      }
      g.scale(1, squeeze);
      g.rotate(angle);
      figures.body(id, h * .97, m.facing, m.facing, 'hit', Math.max(0, .3 - (t - b.t) * 2));
      g.restore();
    }
  }
  return { begin, shadow, body, enemy, fallen };
}
