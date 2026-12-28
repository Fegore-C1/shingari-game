import { plate } from './paint.js';

// The medical squad at work. The figures come from the painted sheets, here are
// the things they bring: an open bag and three different hand movements.
export function createMedics(g, { rect }, soldiers) {
  function cross(x, y, r, color) {
    rect(x - r, y - r / 3, 2 * r, r * .67, color);
    rect(x - r / 3, y - r, r * .67, 2 * r, color);
  }
  function bag(x, y) {
    plate(g, x - 8, y - 9, 16, 10, 2.5);
    g.fillStyle = '#0a121c';
    g.fill();
    plate(g, x - 7, y - 8, 14, 8, 2);
    g.fillStyle = '#dfe7ea';
    g.fill();
    cross(x, y - 4, 2.6, '#2fbf74');
    rect(x - 7, y - 10.5, 14, 2, '#aebcc4');
  }
  // One bandages, one gives an injection, one checks with a small device.
  function hands(s, m, x, y) {
    const t = s.t * 2 * Math.PI + m.id;
    g.save();
    g.lineCap = 'round';
    if (m.side < 0) {
      const u = (s.t * 1.6) % 1;
      g.strokeStyle = '#f4f8f6';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x - 8, y + 3 * Math.sin(t));
      g.quadraticCurveTo(x, y - 6 + 8 * u, x + 8, y - 3 * Math.sin(t));
      g.stroke();
    } else if (m.side > 0) {
      const push = 3 * Math.max(0, Math.sin(t * .9));
      rect(x - 10 + push, y - 2, 10, 3.4, '#e8f0f2');
      rect(x - 8 + push, y - 1.4, 5 - push, 2.2, '#4ee08d');
      rect(x + push, y - .8, 5, 1, '#c6d3da');
    } else {
      plate(g, x - 6, y - 6, 12, 9, 2);
      g.fillStyle = '#0c1c28';
      g.fill();
      g.strokeStyle = '#5ff0a6';
      g.lineWidth = 1.3;
      g.beginPath();
      for (let i = 0; i <= 8; i++) g.lineTo(x - 5 + i * 1.25, y - 1.5 - (i === 4 ? 3.4 : i === 5 ? -2 : 0) * (.5 + .5 * Math.sin(t)));
      g.stroke();
    }
    g.restore();
  }
  function draw(s, m) {
    const p = m.patient;
    if (m.treating) bag(m.x + (p?.x < m.x ? 15 : -15), m.y + 5);
    soldiers.body(m, false);
    if (m.hp < m.maxHp) {
      rect(m.x - 9, m.y + 2, 18, 3, '#401814');
      rect(m.x - 9, m.y + 2, 18 * m.hp / m.maxHp, 3, '#59f9aa');
    }
    if (m.treating && p) hands(s, m, (m.x + p.x) / 2 + (p.thing ? 0 : 1), Math.min(m.y, p.y) - (p.thing ? 24 : 23));
  }
  // Steps of a treatment, small and green.
  function gain(f) {
    const y = f.y - (.7 - f.life) * 34;
    g.globalAlpha = Math.min(1, f.life * 4);
    g.textAlign = 'center';
    g.font = 'bold 13px Arial';
    g.lineWidth = 3;
    g.strokeStyle = '#04150dc0';
    g.strokeText('+' + f.heal, f.x, y);
    g.fillStyle = '#7dffb4';
    g.fillText('+' + f.heal, f.x, y);
    g.globalAlpha = 1;
  }
  return { draw, above(s) { for (const f of s.fx) if (f.heal) gain(f); } };
}
