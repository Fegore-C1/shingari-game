import { lessons } from '../data/course.js';
import { describe, skills } from '../data/skills.js';
import { tasks } from '../data/supports.js';
import { checkpoint, near } from '../sim/assault.js';
import { atConsole, secured } from '../sim/control.js';
import { rampBlocked } from '../sim/objectives.js';
import { shut } from '../sim/siege.js';

// Answers the two questions of an advance: what happens now, and what is the
// squad waiting for? Pure functions of the round, shared by button and banner.
const number = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const side = (s, n) => s.x < n.x ? 'rechts' : 'links';

export function march(s) {
  const f = s.front;
  if (!f) return null;
  const n = checkpoint(s);
  if (!n) return { state: 'done', label: 'Ziel', sub: 'erreicht', share: 1 };
  const metres = Math.ceil((n.at - f.distance) / 2);
  if (metres > 0) return f.moving || f.auto
    ? { state: 'moving', label: 'Halt', sub: metres + ' m', share: 0 }
    : { state: 'halted', label: 'Vor', sub: metres + ' m', share: 0 };
  // The way ahead opens only after the task. A tap decides what follows it.
  const sub = f.index === f.checkpoints.length - 1 ? 'am Ziel' : f.auto ? 'dann vor' : 'dann Halt';
  if (n.type === 'battery') {
    const gun = f.batteries[n.post];
    return { state: 'blocked', task: 'target', label: 'Ziel', sub, share: gun ? 1 - Math.max(0, gun.hp) / gun.full : 0 };
  }
  if (!near(s, n)) return { state: 'blocked', task: side(s, n) === 'rechts' ? 'right' : 'left', label: side(s, n) === 'rechts' ? 'Rechts' : 'Links', sub, share: n.hold ? n.time / n.hold : 0 };
  return { state: 'blocked', task: 'hold', label: 'Sichern', sub, share: n.hold ? n.time / n.hold : 1 };
}

// Warnings that would hit the squad where it stands now.
export function danger(s) {
  const inside = (x, half) => s.army.some(a => Math.abs(a.x - x) < half);
  const mark = s.strikes?.list.find(z => inside(z.x, z.half));
  if (mark) return (!mark.source ? 'Mörser' : mark.source.tank ? 'Panzer' : 'Salve') + ' · Markierung verlassen';
  let text = '';
  for (const f of s.foes) if (f.station && f.aim && f.hp > 0 && inside(f.aim.x, f.mg ? 70 : 25)) {
    const from = f.x < s.x ? 'links' : 'rechts';
    if (f.air) return 'Kampfheli · Markierung verlassen';
    if (f.mg) return 'Salve von ' + from + ' · Markierung verlassen';
    text = 'Scharfschütze ' + from + ' · Markierung verlassen';
  }
  return text;
}

// With a support used up, the next task that earns another use is of interest.
const errand = s => {
  const task = s.mission.earn[s.earned];
  return task && s.order.some(i => !s.kit[i]) ? 'Zwischenziel für Unterstützung: ' + tasks[task[0]].text(task[1]) : '';
};

// The two consoles, until both are secured.
function consoles(s) {
  const open = s.control.list.filter(c => !secured(s, c)), here = open.find(c => atConsole(s, c));
  if (here) return { tone: 'good', text: 'Kontrollpult sichern · noch ' + number.format(s.mission.siege.control.hold - here.time) + ' s' };
  return { tone: 'go', text: open.length > 1 ? 'Kontrollpulte links und rechts sichern · bringt zwei Panzer' : 'Nach ' + (open[0].x < 225 ? 'links' : 'rechts') + ' ziehen · zweites Kontrollpult' };
}

// Words of a lesson with the ability of the commander who is there.
export const spoken = (words, leader) => words.replace('{skill}', skills[leader].name).replace('{effect}', describe(leader));

// In the introduction there is only one line: the task of the lesson.
const PATIENCE = 8;
function lessonLine(s) {
  const { step, phase, part, since, memory } = s.course, lesson = lessons[step];
  if (phase === 'brief' || !lesson) return { tone: 'info', text: '' };
  if (phase === 'done') return { tone: 'good', text: '✓ ' + lesson.praise };
  const first = memory.missed ? lesson.missed : s.t - since > PATIENCE && lesson.help || lesson.tasks[0];
  return { tone: 'go', text: spoken(part ? lesson.tasks[part] : first, s.skill.leader) };
}

export function directive(s) {
  const alert = danger(s);
  if (alert) return { tone: 'danger', text: alert };
  if (s.course) return lessonLine(s);
  if (s.aiming) return s.aiming.valid ? { tone: 'go', text: 'Ziel antippen · dort schlägt die Granate ein' } : { tone: 'danger', text: 'Dort nicht möglich · anderes Ziel antippen' };
  if (s.t < s.until && !(s.front && s.t > 1.2 && /^Vorrücken antippen/.test(s.msg))) return { tone: 'info', text: s.msg };
  if (s.control && s.control.called === null) return consoles(s);
  if (s.boss?.screen?.both && shut(s, s.boss, s.x)) return { tone: 'wait', text: 'Seiten gepanzert · mittig vor den Bug ziehen' };
  if (s.mission.goal === 'ferry' && rampBlocked(s)) return { tone: 'wait', text: 'Rampe versperrt · ' + (s.x < s.assets[0].x - 50 ? 'nach rechts ziehen' : 'räumen') };
  if (!s.front) return { tone: 'info', text: errand(s) };
  const n = checkpoint(s), m = march(s), f = s.front;
  if (!n) return { tone: 'good', text: 'Ziel erreicht' };
  if (m.state === 'moving') return { tone: 'go', text: 'Vormarsch · ' + n.label + ' in ' + m.sub };
  if (m.state === 'halted') return { tone: 'hold', text: 'Halt · volle Feuerrate · ' + n.label + ' in ' + m.sub };
  if (n.type === 'battery') return { tone: 'wait', text: n.label + ' ausschalten · noch ' + Math.ceil(100 * (1 - m.share)) + ' %' };
  if (n.type === 'gap') return { tone: 'wait', text: 'Weg versperrt · nach ' + side(s, n) + ' ziehen' };
  if (!near(s, n)) return { tone: 'wait', text: 'Nach ' + side(s, n) + ' ziehen · ' + n.label };
  return { tone: 'good', text: n.label + ' halten · noch ' + number.format(Math.max(0, n.hold - n.time)) + ' s' };
}
