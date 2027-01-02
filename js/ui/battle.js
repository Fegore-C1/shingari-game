import { $, make, text } from '../core/dom.js';
import { createClock } from '../core/clock.js';
import { course, loan } from '../data/course.js';
import { missions } from '../data/missions.js';
import { pictures, portrait } from '../data/pictures.js';
import { MORTAR } from '../data/supports.js';
import { skills } from '../data/skills.js';
import { goalText } from '../data/goals.js';
import { officers } from '../data/units.js';
import { settle } from '../save/progress.js';
import { overrun } from '../sim/assets.js';
import { createBattle } from '../sim/battle.js';
import { objective } from '../sim/objectives.js';
import { mapReady, showGround } from '../view/ground.js';
import { createRenderer } from '../view/renderer.js';
import { createAim } from './aim.js';
import { arrivalPanel, breakPanel, closingPanel, createCoach } from './coach.js';
import { createCutin } from './cutin.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { reportPanel, outcome } from './report.js';
import { boast, cardsPanel, quickPause, quickReport, resultOf } from './tally.js';

// Runs one round from the approach to the report. Phases:
// idle → arrival → play ⇄ pause → over → play (again) or another screen. In the quick
// game the cards between two waves are a phase of their own: play ⇄ choice.
export function createBattleScreen({ session, go }) {
  const stage = $('stage'), overlay = $('overlay'), panel = $('panel'), banner = $('banner');
  const draw = createRenderer(), hud = createHud(send), cutin = createCutin();
  const coach = createCoach({ proceed: () => send('proceed'), pause });
  // "lent" holds troop and bonus of the introduction, null in the campaign.
  let phase = 'idle', round = null, request = 0, lent = null;
  const running = () => phase === 'play' ? round.s : null;
  const input = createInput($('field'), { round: running, send, pause });
  const aim = createAim($('field'), { round: running, send });
  const clock = createClock(() => round.step(input.axis(), input.forward()));
  const setup = () => ({ ...(session.quick ? { level: null, mission: session.mission } : { level: session.level }), ...session.squad, kit: session.kit, ranks: session.ranks });

  // The squad already stands on the map. This look at the field is a separate
  // round of one step and never becomes the real one.
  function arrive({ loan: own = null } = {}) {
    lent = own;
    if (lent) return travel();
    const m = session.mission, ground = mapReady(m.map);
    phase = 'arrival';
    showGround(stage, m);
    stage.classList.add('landing');
    const look = createBattle(setup());
    look.step();
    overlay.hidden = false;
    overlay.className = 'arriving';
    // A boss is introduced with its picture, that takes a moment longer.
    const scene = pictures[m.look], stay = scene ? 4300 : 2700;
    panel.style.setProperty('--stay', (stay - 1100) / 1000 + 's');
    panel.innerHTML = `<div class="order">${scene ? `<img src="${scene}" alt="">` : ''}<small>${m.sector} / Auftrag</small><h2>${m.title}</h2><p>${m.order.replace(m.bossName, '<span class="whole">$&</span>')}</p><p class="aims">${m.stars.map(goal => '★ ' + goalText(goal)).join('<br>') || m.brief}</p><i class="timer"></i></div>
      <div class="ready"><p>${m.assault ? '<b>Vor</b> rechts unten: vorrücken. Seitlich ziehen: lenken.' : 'Ziehen: ausweichen. Gefeuert wird automatisch.'}<br>${officers[look.s.skill.leader].name} unten antippen: <b>${skills[look.s.skill.leader].name}</b>, ${m.ability ?? 'einmal je Einsatz'}.</p><button class="go">Los</button></div>`;
    overlay.onclick = start;
    // The transport enters at 1.1 s of its flight and lands after 1.6 more.
    const begin = performance.now() - 1100;
    requestAnimationFrame(function fly(now) {
      if (phase !== 'arrival') return;
      look.s.t = Math.max(look.s.t, (now - begin) / 1000 - 1);
      draw(look.s);
      if (now - begin > stay && !document.hidden && ground.done) start();
      else requestAnimationFrame(fly);
    });
  }
  // The way to the introduction is a picture, a tap skips it.
  function travel() {
    const ground = mapReady(course.map), begin = performance.now();
    phase = 'arrival';
    showGround(stage, course);
    stage.classList.add('landing');
    panel.innerHTML = arrivalPanel();
    panel.scrollTop = 0;
    overlay.className = 'film';
    overlay.hidden = false;
    overlay.onclick = start;
    requestAnimationFrame(function ride(now) {
      if (phase !== 'arrival') return;
      if (now - begin > 3400 && !document.hidden && ground.done) start();
      else requestAnimationFrame(ride);
    });
  }
  function start() {
    round = createBattle(lent ? { ...loan, ...lent } : setup());
    // Trials and the introduction stay out of campaign progress and best scores.
    round.s.practice = !!lent || session.trial;
    stage.classList.remove('landing');
    resume();
  }
  function resume() {
    overlay.hidden = banner.hidden = true;
    overlay.className = '';
    overlay.onclick = null;
    phase = 'play';
    clock.reset();
    draw(round.s);
    hud(round.s, true);
    if (lent) coach.update(round.s);
    request = requestAnimationFrame(frame);
  }
  function frame(now) {
    if (phase !== 'play') return;
    const ended = clock.advance(now, aim.pace(round.s));
    // The mark follows the finger even between two steps of the slow motion.
    if (clock.steps || round.s.aiming) {
      draw(round.s);
      // A new task stands on the screen at once, even in slow motion.
      hud(round.s, ended || !!lent && coach.update(round.s));
    }
    if (ended) finish();
    else if (round.s.stand?.offer) choose();
    else request = requestAnimationFrame(frame);
  }
  // Three cards after each wave. Nothing moves until one is taken, and a finger that
  // was still busy on the field takes none by accident.
  const CALM = 350;
  function choose() {
    halt('choice');
    draw(round.s);
    hud(round.s, true);
    const since = performance.now();
    show(null, cardsPanel(round.s));
    overlay.className = 'choice';
    for (const button of panel.querySelectorAll('[data-card]')) button.onclick = () => {
      if (performance.now() - since > CALM && round.take(+button.dataset.card)) resume();
    };
  }
  function send(command, value) {
    const s = running();
    if (!s) return;
    if (command === 'march' && s.front) {
      s.front.auto = !s.front.auto;
      input.stopPushing();
    }
    else if (command === 'action' && value === MORTAR) aim.toggle(s);
    else if (command === 'action') round.action(value);
    else if (command === 'mortar') round.mortar(value);
    else if (command === 'mark' && value !== undefined) round.mark(value);
    else if (command === 'skill' && round.skill()) cutin(skills[s.skill.leader].name, portrait(s.skill.leader));
    else if (command === 'toggleCall') round.toggleCall();
    else if (command === 'choice') round.selectCargo(value);
    else if (command === 'proceed') round.proceed();
    hud(s, true);
    if (lent) coach.update(s);
  }

  function halt(next) {
    phase = next;
    cancelAnimationFrame(request);
    input.release();
    if (round.s.front) round.s.front.auto = false;
    aim.cancel(round.s);
  }
  function pause() {
    if (phase !== 'play') return;
    halt('pause');
    if (session.quick) return show(null, quickPause(round.s));
    if (!lent) return show(null);
    session.toCurrent();
    show(null, breakPanel({ step: round.s.course.step, level: session.level }));
  }
  function finish() {
    halt('over');
    if (lent) return graduate();
    if (session.quick) return tally();
    const { s } = round, result = settle(session.data, s);
    if (!s.practice) session.save();
    session.last = { level: s.level, result: s.result, t: s.t, kills: s.kills, loss: s.loss, leader: session.squad.leader, mode: session.squad.mode, kit: round.s.order, stars: result.stars || 0, gate: overrun(s) && outcome(s) };
    curtain(s, () => show(result));
  }
  function tally() {
    const { s } = round, result = resultOf(s), entry = session.records.enter('stand', result);
    session.last = { quick: 'stand', ...result, t: s.t, leader: session.squad.leader, mode: session.squad.mode, kit: s.order };
    curtain(s, () => show(null, quickReport(s, entry, session.temporary)));
  }
  // The introduction leaves nothing behind but the note that it was played.
  function graduate() {
    const first = session.onboarding.set('completed');
    session.last = { lesson: round.s.course.step };
    session.toCurrent();
    curtain(round.s, () => {
      show(null, closingPanel({ first, level: session.level }));
      overlay.className = 'film';
    });
  }
  // Leaving early counts as skipped, unless it was completed before.
  function leaveCourse(next) {
    if (round.s.result !== 'win') {
      session.onboarding.set('skipped');
      session.last = { lesson: round.s.course.step };
    }
    session.toCurrent();
    next();
  }
  window.addEventListener('keydown', event => {
    if (phase === 'choice' && !event.repeat) panel.querySelector(`[data-card="${event.key - 1}"]`)?.click();
  });
  // The round is over and already saved. Smoke, flags and falling soldiers finish
  // their movement for a moment, then the report opens. A tap skips it.
  function curtain(s, done) {
    banner.replaceChildren(make('b', { textContent: s.result === 'win' ? 'Auftrag erfüllt' : outcome(s) }), make('span', { textContent: objective(s) }));
    banner.dataset.result = s.result;
    // The fall of a machine and the ferry that casts off are worth a look of their
    // own before the words cover them.
    const watch = s.result !== 'win' ? 0 : s.mission.goal === 'ferry' ? 1900 : !s.boss ? 0 : s.fleet ? 1100 : s.boss.screen ? 2600 : 1500;
    banner.hidden = !!watch;
    s.bullets.length = 0;
    let from = null, last = 0, closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      banner.onclick = stage.onclick = null;
      // A slow phone may stop in the middle of the last tremor.
      stage.style.translate = '';
      if (phase === 'over') done();
    };
    banner.onclick = stage.onclick = close;
    requestAnimationFrame(function beat(now) {
      // Whoever has left for another round is not interested in the report of this one.
      if (closed || phase !== 'over') return;
      from ??= last = now;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      s.fx = s.fx.filter(f => (f.life -= dt) > 0);
      draw(s);
      if (now - from > watch) banner.hidden = false;
      if (now - from > watch + (s.result === 'win' ? 1500 : 1200)) close();
      else requestAnimationFrame(beat);
    });
  }

  const steps = {
    resume,
    again: start,
    next() {
      session.level = Math.min(session.level + 1, missions.length - 1);
      go('squad');
    },
    map: () => go('region'),
    squad: () => go('squad', { from: session.quick ? 'quick' : 'region' }),
    quick: () => go('quick'),
    share: button => boast(button, 'stand', session.records.best.stand),
    // Whoever stops keeps what was reached so far.
    finish() {
      overlay.hidden = true;
      round.s.result = 'lose';
      finish();
    },
    hub: () => lent ? leaveCourse(() => go('hub')) : go('hub'),
    campaign: () => leaveCourse(() => go('battle')),
    repeat() {
      round.repeat();
      resume();
    },
    feedback: () => go('feedback')
  };
  function show(result, html = reportPanel(round.s, result, session.temporary)) {
    panel.innerHTML = html;
    for (const button of panel.querySelectorAll('[data-step]')) button.onclick = event => {
      // The next approach would take the same tap for its own.
      event.stopPropagation();
      steps[button.dataset.step](button);
    };
    banner.hidden = true;
    overlay.hidden = false;
    panel.scrollTop = 0;
  }

  $('pause').onclick = pause;
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  return {
    section: 'battle',
    enter: arrive,
    leave() {
      phase = 'idle';
      coach.hide();
    },
    get phase() { return phase; },
    get round() { return round; }
  };
}
