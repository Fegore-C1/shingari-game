import { lessons } from '../data/course.js';
import { MORTAR, OVERDRIVE } from '../data/supports.js';
import { checkpoint, initAssault } from './assault.js';

// Rules of the introduction. Every lesson begins on a quiet field, lends what it
// needs and ends only when the action itself has worked. Phases of a lesson:
// brief (a hint is open, nothing threatens), act, done. Nobody can fall.
const [GUN, HELI, MEDIC] = [0, 2, 3];
const PRAISE = 1.5;      // seconds a finished lesson stays on the screen
const REST = 6;          // at the latest then the field is cleared
const WAIT = 4.6;        // from the mark to the impact, in the campaign 1.7
const RETRY = 1.6;       // pause before another mark after a hit
const WOUND = .62;       // health left when the medic is needed
const DONE = -1;

const enemies = s => s.foes.filter(f => f.hp > 0).length;
const landing = s => s.army.some(a => a.arrival && s.t - a.arrival < 1);
const health = s => s.army.reduce((n, a) => n + a.hp, 0) / s.army.reduce((n, a) => n + a.maxHp, 0);

// Weak riflemen on their way from the gate, in two rows.
function crowd({ force }, n, { y = 196, kind = 'light', ...changes } = {}) {
  for (let i = 0; i < n; i++) {
    const x = 226 + (i % 4 - 1.5) * 34 + (i > 3 ? 14 : 0);
    force.muster(kind, { x, base: x, y: y - 24 * Math.floor(i / 4), routeBank: null, hp: 40, full: 40, ...changes });
  }
}
function mark(s, m) {
  const x = Math.max(62, Math.min(388, s.x));
  s.strikes.list = [{ x, half: 61, wait: WAIT, at: s.t + WAIT, aimed: true, damage: 7 }];
  m.harm = s.harm.strike;
}

// ready: what lies there while the hint is open. early: whoever acts at once has
// understood, that ends the call. start: what comes after it. watch: the part of
// the lesson that is due now, or DONE. "m" is the memory of one attempt.
const rules = {
  move: {
    ready(s, m) { m.x = s.x; m.way = 0; },
    early: (s, m) => Math.abs(s.x - m.x) > 20,
    start(s, m, tools) { crowd(tools, 5); },
    watch(s, m) {
      m.way += Math.abs(s.x - m.x);
      m.x = s.x;
      return m.way < 90 ? 0 : enemies(s) ? 1 : DONE;
    }
  },
  dodge: {
    start: mark,
    watch(s, m) {
      const [z] = s.strikes.list;
      if (z) return s.army.some(a => Math.abs(a.x - z.x) < z.half) ? 0 : 1;
      if (m.next) {
        if (s.t >= m.next) {
          m.next = 0;
          mark(s, m);
        }
        return 0;
      }
      if (s.harm.strike === m.harm) return DONE;
      m.next = s.t + RETRY;
      m.missed = true;
      return 0;
    }
  },
  supply: {
    ready(s) { s.calls = 1; s.eta = s.t - 100; },
    early: s => s.choosingCargo,
    watch(s, m, tools) {
      if (s.calls) return Number(s.choosingCargo);
      if (!m.sent) {
        m.sent = true;
        crowd(tools, 4);
      }
      return s.remaining || landing(s) || s.age < 0 ? 2 : DONE;
    }
  },
  heli: {
    // They stay behind their shields, only from above they can be hit.
    ready(s, m, { post }) {
      s.kit[HELI] = 1;
      for (const i of [0, 1]) Object.assign(post(i, false), { cd: Infinity, hp: 80, full: 80 });
    },
    early: s => s.active[HELI] > 0,
    watch(s, m) {
      if (!enemies(s)) return DONE;
      if (s.active[HELI] > 0) return 1;
      if (!s.kit[HELI]) {
        s.kit[HELI] = 1;
        m.missed = true;
      }
      return 0;
    }
  },
  mortar: {
    // Crouched behind the cover in the middle of the road.
    ready(s, m, tools) {
      s.kit[MORTAR] = 1;
      crowd(tools, 4, { y: 284, low: true, garrison: true, ranged: false });
      for (const [i, f] of s.foes.entries()) f.x = f.base = 196 + 20 * i;
    },
    early: s => !!s.aiming,
    watch(s, m) {
      if (s.shells.length) return 2;
      if (s.aiming) return 1;
      if (!s.kit[MORTAR]) {
        if (!enemies(s)) return DONE;
        s.kit[MORTAR] = 1;
        m.missed = true;
      }
      return 0;
    }
  },
  medic: {
    ready(s, m, { flash }) {
      s.kit[MEDIC] = 1;
      s.medics = null;
      for (const a of s.army) {
        a.hp = Math.min(a.hp, a.maxHp * WOUND);
        a.hit = s.t;
      }
      for (const x of [-70, 10, 80]) flash(s.x + x, 600, 46, '#ff633f');
    },
    early: s => !!s.medics,
    watch(s) {
      // Own medics do not take the lesson away.
      if (s.kit[MEDIC]) for (const a of s.army) a.hp = Math.min(a.hp, a.maxHp * WOUND);
      return s.kit[MEDIC] ? 0 : !s.medics || health(s) >= .88 ? DONE : s.medics.phase === 'come' ? 1 : 2;
    }
  },
  skill: {
    ready(s) { s.skill.left = 1; },
    early: s => !s.skill.left,
    start(s, m, tools) { crowd(tools, 4); },
    // Whatever the ability does, there is someone to try it on.
    watch(s, m, tools) {
      if (s.skill.left) return 0;
      if (!m.used) {
        m.used = s.t;
        crowd(tools, 6, { hp: 110, full: 110, y: 400 });
      }
      return enemies(s) || s.t < m.used + 2.5 ? 1 : DONE;
    }
  },
  overdrive: {
    ready(s) { s.kit[OVERDRIVE] = 1; s.cool = 0; },
    early: s => s.active[OVERDRIVE] > 0,
    watch(s, m, tools) {
      if (!m.used && s.active[OVERDRIVE] > 0) {
        m.used = s.t;
        crowd(tools, 8, { hp: 90, full: 90 });
      }
      // Until then a few keep coming, so there is something to shoot at.
      if (!m.used && enemies(s) < 3) crowd(tools, 3);
      return !m.used ? 0 : enemies(s) || s.t < m.used + 2 ? 1 : DONE;
    }
  },
  advance: {
    ready: s => initAssault(s),
    early: s => s.front.auto || s.front.distance > 0,
    start(s, m, tools) { crowd(tools, 6, { hp: 70, full: 70 }); },
    watch(s, m) {
      const f = s.front, n = checkpoint(s);
      if (!n) return DONE;
      if (f.distance >= n.at) return 3;
      if (f.auto || f.moving) m.left = true;
      else if (m.left) m.halted = true;
      return m.halted ? 2 : Number(!!m.left);
    }
  },
  gun: {
    // Everything known so far is ready once more.
    ready(s) {
      s.kit[GUN] = s.kit[MEDIC] = s.kit[OVERDRIVE] = s.skill.left = s.calls = 1;
      s.cool = 0;
    },
    early: s => s.active[GUN] > 0,
    watch(s, m, tools) {
      if (!m.used && s.active[GUN] > 0) m.used = s.t + 1.8;
      if (!m.used) return 0;
      m.waves ??= 0;
      if (m.waves < 3 && s.t >= m.used + 2.4 * m.waves) {
        m.waves++;
        crowd(tools, 4, { hp: 60, full: 60 });
        // Weak ones that want to get close, they show what the gun is for.
        crowd(tools, 2, { kind: 'runner', y: 172, hp: 26, full: 26 });
      }
      return m.waves < 3 || enemies(s) ? 1 : DONE;
    }
  }
};

// Leaves only the squad.
function quiet(s) {
  s.foes = [];
  s.bullets = [];
  s.shells = [];
  s.strikes.list = [];
  s.aiming = null;
  s.choosingCargo = false;
  s.active[GUN] = s.active[HELI] = 0;
  if (s.medics) s.medics.phase = 'leave';
  if (s.front) s.front.auto = false;
}
function begin(s, tools) {
  const c = s.course, lesson = lessons[c.step];
  s.order = lesson.kit;
  Object.assign(c, { phase: 'brief', part: 0, since: s.t, memory: {}, open: lessons.slice(0, c.step + 1).flatMap(l => l.opens) });
  rules[lesson.id].ready?.(s, c.memory, tools);
}
function next(s, tools) {
  const c = s.course;
  c.step++;
  if (c.step === lessons.length) return;
  quiet(s);
  // Time goes on, everything else can come back to this moment.
  const { t, mission, course, ...rest } = s;
  c.saved = structuredClone(rest);
  begin(s, tools);
}

export function initCourse(s, tools) {
  s.strikes.next = Infinity;
  s.front = null;
  s.kit[OVERDRIVE] = 0;
  s.course = { step: -1 };
  next(s, tools);
}
// Ends the call and starts the lesson.
export function proceed(s, tools) {
  const c = s.course;
  if (c?.phase !== 'brief') return;
  Object.assign(c, { phase: 'act', since: s.t });
  rules[lessons[c.step].id].start?.(s, c.memory, tools);
}
// The same lesson once more, with squad and supplies as they were before it.
export function repeat(s, tools) {
  const c = s.course;
  if (!c || c.step === lessons.length) return;
  Object.assign(s, structuredClone(c.saved));
  begin(s, tools);
}
export function updateCourse(s, tools) {
  const c = s.course;
  if (c.step === lessons.length) return;
  const rule = rules[lessons[c.step].id];
  if (c.phase === 'brief') {
    if (rule.early?.(s, c.memory)) proceed(s, tools);
    return;
  }
  if (c.phase === 'done') {
    const rest = s.t - c.since;
    if (rest >= REST) for (const f of s.foes) f.hp = 0;
    if (rest >= PRAISE && !s.foes.length) next(s, tools);
    return;
  }
  const part = rule.watch(s, c.memory, tools);
  if (part === c.part) return;
  c.since = s.t;
  if (part !== DONE) {
    c.part = part;
    return;
  }
  c.phase = 'done';
  // The helicopter is gone before the next lesson begins, the medics turn back.
  s.active[HELI] = Math.min(s.active[HELI], 1);
  if (s.medics) s.medics.phase = 'leave';
}

// Outside the introduction every control is open.
export const may = (s, control) => !s.course || s.course.open.includes(control);
