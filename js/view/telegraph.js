import { bossShape } from './bosses.js';
import { plate } from './paint.js';
// One visual language for every announced attack: a marked area on the ground
// that fills up until the shot, a thin line to the source and one label above
// the squad. The ground part is drawn below the soldiers.
const kinds = {
  sniper: { half: 17, wait: 1.5, color: '#ff4b45', text: 'SCHARFSCHÜTZE' },
  salvo: { half: 62, wait: 1.35, color: '#ffae3b', text: 'SALVE' },
  mortar: { color: '#ff4b2e', text: 'MÖRSER' },
  tank: { color: '#ff4b2e', text: 'PANZER' },
  siege: { color: '#ff4b2e', text: 'SALVE' }
};
// Area hits count exact places, bullets need a little room.
const margin = z => z.kind === 'sniper' || z.kind === 'salvo' ? 8 : 0;
const hue = (color, alpha) => color + Math.round(alpha * 255).toString(16).padStart(2, '0');

// Pure list of current threats. "left" counts down from 1 to 0.
export function threats(s) {
  const list = [], rise = s.front?.rise || 0;
  for (const f of s.foes) if (f.station && f.aim && f.hp > 0) {
    const kind = f.mg ? 'salvo' : 'sniper';
    const firing = f.mg && s.t - (f.shotAt ?? -9) < .2;
    list.push({ kind, x: f.aim.x, half: kinds[kind].half, top: 556 - rise, bottom: 694 - rise,
      from: { x: f.x, y: f.y - (f.air ? 6 : f.mg ? 14 : 24) }, left: firing ? 0 : Math.min(1, f.timer / kinds[kind].wait), firing });
  }
  const shape = bossShape(s);
  for (const z of s.strikes?.list || []) list.push({ kind: !z.source ? 'mortar' : z.source.tank ? 'tank' : 'siege', x: z.x, half: z.half, top: 552 - rise, bottom: 696 - rise,
    from: !z.source ? null : shape?.muzzle[z.source.key ?? 'cannon'] || { x: z.source.x, y: z.source.y + 14 }, left: Math.max(0, Math.min(1, (z.at - s.t) / z.wait)), rest: z.at - s.t, firing: false });
  for (const z of list) z.inside = s.army.filter(a => Math.abs(a.x - z.x) < z.half + margin(z)).length;
  return list;
}

export function createTelegraph(g) {
  let list = [];
  // The street narrows towards the horizon. Follow it with a slight taper.
  function area(z, inset = 0) {
    const h = z.half - inset, k = .955;
    g.beginPath();
    g.moveTo(z.x - h * k, z.top + inset);
    g.lineTo(z.x + h * k, z.top + inset);
    g.lineTo(z.x + h, z.bottom - inset);
    g.lineTo(z.x - h, z.bottom - inset);
    g.closePath();
  }
  function ground(s) {
    list = threats(s);
    for (const z of list) {
      const { color } = kinds[z.kind], urgent = z.left < .34;
      const pulse = urgent ? .5 + .5 * Math.sin(s.t * 34) : 0;
      g.save();
      area(z);
      g.fillStyle = hue(color, .17 + .1 * pulse);
      g.fill();
      g.clip();
      // The danger closes in from both edges and meets in the middle at impact.
      const grown = z.half * (1 - z.left);
      g.fillStyle = hue(color, .25);
      g.fillRect(z.x - z.half, z.top, grown, z.bottom - z.top);
      g.fillRect(z.x + z.half - grown, z.top, grown, z.bottom - z.top);
      if (z.half > 30) {
        g.strokeStyle = hue(color, .32);
        g.lineWidth = 5;
        g.beginPath();
        for (let x = z.x - z.half - 150; x < z.x + z.half; x += 21) {
          g.moveTo(x, z.bottom);
          g.lineTo(x + 138, z.top);
        }
        g.stroke();
      }
      g.restore();
      // Corners instead of a closed box keep the boots visible.
      const reach = Math.min(20, z.half * .7), k = .955;
      g.strokeStyle = '#0a0f1ac0';
      g.lineWidth = 5;
      for (let pass = 0; pass < 2; pass++) {
        g.beginPath();
        for (const side of [-1, 1]) {
          const a = z.x + side * z.half * k, b = z.x + side * z.half;
          g.moveTo(a - side * reach, z.top); g.lineTo(a, z.top); g.lineTo(a + side * .6, z.top + 18);
          g.moveTo(b - side * .6, z.bottom - 18); g.lineTo(b, z.bottom); g.lineTo(b - side * reach, z.bottom);
        }
        g.stroke();
        g.strokeStyle = urgent && pulse > .6 ? '#fff2e4' : color;
        g.lineWidth = 2.4;
      }
      // Ring under everyone who would be hit.
      if (z.inside) {
        g.strokeStyle = hue(color, .95);
        g.lineWidth = 1.7;
        g.beginPath();
        for (const a of s.army) if (Math.abs(a.x - z.x) < z.half + margin(z)) {
          const r = a.k === 2 ? 30 : a.k === 1 ? 17 : 13;
          g.moveTo(a.x + r, a.y - 2);
          g.ellipse(a.x, a.y - 2, r, r * .36, 0, 0, 7);
        }
        g.stroke();
      }
    }
  }
  // The shell itself, visible for the last third of a second.
  function shell(z) {
    const u = z.rest / .34;
    if (u > 1) return;
    const x = z.x + 46 * u, y = (z.top + z.bottom) / 2 - 430 * u;
    g.lineCap = 'round';
    for (const [c, w, l] of [['#ff7a3c66', 9, 120], ['#ffd9a8', 3.4, 74], ['#1a2230', 6, 13]]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l * .106, y - l);
      g.stroke();
    }
    g.lineCap = 'butt';
  }
  function above(s) {
    for (const z of list) {
      if (!z.from) {
        shell(z);
        continue;
      }
      const { color, text } = kinds[z.kind], { x: X, y: Y } = z.from;
      const y = z.top + 24;
      // A dark core keeps the line visible on snow and concrete.
      if (!z.firing) for (const [c, w] of [['#0a0f1a90', 3.4], [color, 1.5]]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.setLineDash(z.kind === 'sniper' ? [] : [9, 7]);
        g.lineDashOffset = -s.t * 60;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(z.x, y);
        g.stroke();
      }
      g.setLineDash([]);
      if (z.kind === 'sniper') {
        const r = 3 + 9 * z.left;
        g.strokeStyle = color;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(z.x, y, r, 0, 7);
        g.stroke();
        g.fillStyle = '#fff1e2';
        g.fillRect(z.x - 1.3, y - 1.3, 2.6, 2.6);
      }
    }
    // One label per area, moved apart when two areas touch.
    let previous = -999;
    for (const z of [...list].sort((a, b) => a.x - b.x)) {
      // Several mortar marks belong together. Only those on the squad are named.
      if (z.kind === 'mortar' && !z.inside) continue;
      const { color, text } = kinds[z.kind], w = z.kind === 'sniper' ? 128 : 96, lift = z.kind === 'sniper' ? 26 : 0;
      let x = Math.max(w / 2 + 5, Math.min(445 - w / 2, z.x));
      if (!lift && x - previous < w + 4) x = previous + w + 4;
      if (!lift) previous = x;
      const y = z.top - 71 - lift;
      g.fillStyle = '#070f1bf2';
      plate(g, x - w / 2, y, w, 22, 5);
      g.fill();
      g.strokeStyle = hue(color, z.inside ? 1 : .55);
      g.lineWidth = z.inside ? 1.6 : 1;
      g.stroke();
      g.fillStyle = z.inside ? '#fff4e8' : '#cbd3dc';
      g.font = 'bold 12px Arial';
      g.textAlign = 'center';
      g.fillText(text, x, y + 14);
      g.fillStyle = color;
      g.fillRect(x - w / 2 + 4, y + 18, (w - 8) * z.left, 2.2);
    }
  }
  return { ground, above };
}
