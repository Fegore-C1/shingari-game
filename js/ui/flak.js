import { $, make, text, twoDigits } from '../core/dom.js';
import { createClock } from '../core/clock.js';
import { assists, drill, waves, weapons } from '../data/flak.js';
import { goalText } from '../data/goals.js';
import { missions } from '../data/missions.js';
import { settle } from '../save/progress.js';
import { createDrill } from '../sim/drill.js';
import { createFlak } from '../sim/flak.js';
import { createFlakView, loadFlak } from '../view/flak.js';
import { createAtmosphere } from './atmosphere.js';
import { createPad } from './flakpad.js';
import { flakIcons, icon } from './icons.js';
import { reportPanel } from './report.js';

// The screen of the air defence: cabin, controls, start, pause and report. Rules are
// in sim/flak.js, the picture in view/flak.js.
const { lessons } = drill;
const praise = 'Gut gemacht';

export function createFlakScreen({ session, options, go }) {
  const section = $('flak'), cabin = $('cabin'), window_ = $('flakSky'), overlay = $('flakOverlay'), panel = $('flakPanel'), note = $('flakNote'), banner = $('flakBanner');
  const view = createFlakView(window_, $('flakScreens')), weather = createAtmosphere($('flakRain'), options);
  let phase = 'idle', round = null, request = 0, exercise = false, shown = null, wish = {};
  const running = () => phase === 'play';
  const pad = createPad({ pad: $('flakPad'), gun: $('flakGun'), running, send });
  const clock = createClock(() => round.step(pad.input));

  // The cabin keeps its proportions. Tall screens show more of it from the side, so
  // the sky stays wide, and the controls take the room below.
  function layout() {
    const w = section.clientWidth, h = section.clientHeight, head = $('flakHead').offsetHeight, foot = $('flakControls').offsetHeight;
    if (!w || !h) return;
    // The screens of the cabin end at 70 % of its height. What is left between them and
    // the controls makes the window larger first and then moves everything down.
    const room = h - head * .72 - foot - 14, side = h > w;
    const width = side ? Math.min(w * 1.4, Math.max(w * 1.24, room / .7 * .75)) : Math.max(w * .8, Math.min(w * 1.1, h * 1.5));
    const top = head * .72 + (side ? Math.max(0, room - width * 4 / 3 * .7) * .45 : -width * .1), box = { left: (w - width) / 2, top, width, height: width * 4 / 3 };
    Object.assign(cabin.style, { left: box.left + 'px', top: top + 'px', width: width + 'px' });
    section.style.setProperty('--floor', Math.min(h - foot * .6, top + box.height * (side ? .69 : .8)) + 'px');
    const sky = { left: Math.max(0, box.left), top: top + box.height * .1, width: Math.min(w, width), height: Math.min(box.height * .46, h - top - box.height * .1 - (side ? 0 : foot * .45)) };
    Object.assign($('flakWindow').style, { left: sky.left + 'px', top: sky.top + 'px', width: sky.width + 'px', height: sky.height + 'px' });
    view.measure(box, sky, devicePixelRatio || 1);
    if (round) paint(true);
  }
  new ResizeObserver(layout).observe(section);

  function paint(force = false) {
    const { s } = round;
    view.draw(s, { still: force || options.calm, held: s.held / weapons.guided.lock, force });
    // The guns push the cabin back a little.
    cabin.style.translate = s.firing && !options.calm ? `0 ${s.muzzle % 2 ? 1 : 0}px` : '';
  }
  function instruments() {
    const { s } = round, { lesson } = s, base = Math.ceil(100 * s.base.hp / s.base.full);
    text($('flakWave'), lesson ? `${Math.min(lessons.length, lesson.step + 1)} / ${lessons.length}` : `Welle ${Math.min(waves.length, s.wave + 1)} / ${waves.length}`);
    text($('flakBase'), lesson ? 'Übung' : base + ' %');
    $('flakState').style.setProperty('--share', (lesson ? 100 * lesson.step / lessons.length : base) + '%');
    $('flakState').dataset.tone = lesson || base > 50 ? '' : base > 25 ? 'low' : 'bad';
    $('flakHeat').style.setProperty('--share', 100 * Math.min(1, s.heat) + '%');
    $('flakHeat').dataset.tone = s.resting ? 'rest' : s.heat > .75 ? 'hot' : '';
    text($('flakHeat').firstElementChild, s.resting ? 'kühlt ab' : 'MG');
    $('flakGun').dataset.state = s.resting ? 'cooling' : 'ready';
    text($('flakGun').lastElementChild, s.resting ? 'kühlt ab' : 'halten');
    for (const kind of ['rocket', 'guided']) {
      const button = $(kind === 'rocket' ? 'flakRocket' : 'flakGuided'), left = s.ammo[kind];
      button.dataset.state = !left ? 'empty' : round.can(kind) ? 'ready' : 'waiting';
      button.disabled = !left;
      text(button.lastElementChild, !left ? 'leer' : kind === 'guided' && !round.locked() ? 'kein Ziel' : left + ' / ' + weapons[kind].count);
    }
    const words = lesson ? lesson.done ? praise : '' : s.t < s.until ? s.msg : '';
    text(note, words);
    note.dataset.tone = lesson ? 'good' : s.tone;
    if (lesson) teach(s);
  }

  const lights = { pad: 'flakPad', gun: 'flakGun', heat: 'flakGun', rocket: 'flakRocket', guided: 'flakGuided' };
  function shine(name) {
    for (const id of new Set(Object.values(lights))) $(id).toggleAttribute('data-focus', lights[name] === id);
  }
  // One card says what to do, the control it is about lights up.
  function teach(s) {
    const { step, done } = s.lesson, lesson = lessons[step], key = step + (done ? '+' : '');
    if (shown === key || !lesson) return;
    shown = key;
    shine(done ? null : lesson.light);
    $('flakLesson').hidden = !!done;
    text($('flakStep'), `Übung ${step + 1} / ${lessons.length} · ${lesson.title}`);
    text($('flakWords'), lesson.text);
    const choice = $('flakAssist');
    choice.hidden = lesson.key !== 'assist';
    if (!choice.hidden) choice.replaceChildren(...assists.map(({ name }, i) => {
      const button = make('button', { textContent: name, onclick() {
        session.flak.set('assist', i);
        round.choose(i);
      } });
      button.setAttribute('aria-pressed', String(i === s.assist));
      return button;
    }));
  }

  function frame(now) {
    if (phase !== 'play') return;
    const ended = clock.advance(now);
    if (clock.steps) { paint(); instruments(); }
    if (ended) finish();
    else request = requestAnimationFrame(frame);
  }
  function resume() {
    overlay.hidden = banner.hidden = true;
    overlay.className = '';
    phase = 'play';
    shown = null;
    clock.reset();
    paint(true);
    instruments();
    request = requestAnimationFrame(frame);
  }
  function halt(next) {
    phase = next;
    cancelAnimationFrame(request);
    pad.release();
    cabin.style.translate = '';
  }
  function pause() {
    if (phase !== 'play') return;
    halt('pause');
    show(exercise ? breakPanel() : reportPanel(round.s, null));
  }
  function send(command) {
    if (!running()) return;
    if (command === 'pause') return pause();
    round[command]();
    instruments();
  }
  $('flakPause').onclick = pause;
  for (const [id, key] of [['flakGun', 'gun'], ['flakRocket', 'rocket'], ['flakGuided', 'guided']]) $(id).firstElementChild.outerHTML = icon(flakIcons[key]);
  // The finger acts when it touches down. A click only counts from the keyboard.
  for (const [id, kind] of [['flakRocket', 'rocket'], ['flakGuided', 'guided']]) {
    $(id).onpointerdown = event => { event.preventDefault(); send(kind); };
    $(id).onclick = event => { if (!event.detail) send(kind); };
    $(id).oncontextmenu = event => event.preventDefault();
  }

  function begin(training = false) {
    exercise = training;
    const { assist } = session.flak;
    round = training ? createDrill({ assist }) : createFlak({ mission: session.mission, level: session.level, assist, seed: 1 + Math.floor(Math.random() * 1e6) });
    round.s.practice = training || session.trial;
    section.classList.toggle('exercise', training);
    $('flakLesson').hidden = !training;
    shine(null);
    resume();
  }
  // The order stands over the quiet cabin. New players may practise first.
  function arrive() {
    const m = session.mission, fresh = !session.flak.status;
    phase = 'arrival';
    exercise = false;
    round = createFlak({ mission: m, level: session.level, assist: session.flak.assist });
    section.classList.remove('exercise');
    $('flakLesson').hidden = true;
    paint(true);
    instruments();
    overlay.className = 'orders';
    show(`<small>${m.sector} / Auftrag</small><h2>${m.title}</h2><p>${m.order}</p>
      <p class="aims">${m.stars.map(goal => '★ ' + goalText(goal)).join('<br>')}</p>
      <p class="fine">Links zielen, rechts feuern. Zielhilfe: ${assists[session.flak.assist].name}</p>
      <button class="go" data-step="start">Los</button>
      ${fresh ? '<button data-step="practise">Erst üben · 2 Minuten</button>' : ''}`);
  }
  const breakPanel = () => `<small>${drill.sector}</small><h2>Pause</h2><p>${lessons[Math.min(lessons.length - 1, round.s.lesson.step)].text}</p>
    <button class="go" data-step="resume">Weiter</button><div class="pair"><button data-step="practise">Neu beginnen</button><button data-step="quit">Beenden</button></div>`;
  const closing = () => `<small>${drill.title}</small><h2>Übung geschafft</h2><p>Du kennst jetzt alle Waffen. In der Mission gibt es ${weapons.rocket.count} Raketen und ${weapons.guided.count} Lenkraketen, Nachschub kommt keiner.</p>
    ${playable() ? `<button class="go" data-step="mission">Mission ${twoDigits(gunnery + 1)} starten</button>` : ''}
    <div class="pair"><button data-step="practise">Noch einmal</button><button data-step="quit">${playable() ? 'Zentrale' : 'Fertig'}</button></div>`;
  const gunnery = missions.findIndex(m => m.flak), playable = () => gunnery <= session.limit;

  function finish() {
    halt('over');
    const { s } = round;
    if (exercise) {
      session.flak.set('status', 'done');
      return curtain('Übung geschafft', '', () => show(closing()));
    }
    const result = settle(session.data, s);
    if (!s.practice) session.save();
    session.last = { level: s.level, result: s.result, t: s.t, kills: s.kills, flak: { assist: s.assist, base: Math.ceil(100 * s.base.hp / s.base.full), escaped: s.escaped }, stars: result.stars || 0 };
    curtain(s.result === 'win' ? 'Auftrag erfüllt' : 'Basis gefallen', s.result === 'win' ? s.msg : '', () => show(reportPanel(s, result, session.temporary)));
  }
  // Explosions and the falling machine finish first. A tap skips it.
  function curtain(title, words, done) {
    const { s } = round, watch = s.fall && s.result === 'win' ? 1700 : 300;
    banner.replaceChildren(make('b', { textContent: title }), make('span', { textContent: words }));
    banner.dataset.result = s.result;
    $('flakLesson').hidden = true;
    text(note, '');
    let from = null, last = 0, closed = false;
    const close = () => {
      if (closed || phase !== 'over') return;
      closed = true;
      section.onclick = null;
      done();
    };
    section.onclick = close;
    requestAnimationFrame(function beat(now) {
      if (closed || phase !== 'over') return;
      from ??= last = now;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      for (const e of s.fx) e.life -= dt;
      s.fx = s.fx.filter(e => e.life > 0);
      paint();
      if (now - from > watch) banner.hidden = false;
      if (now - from > watch + 1500) close();
      else requestAnimationFrame(beat);
    });
  }

  function leave() {
    halt('idle');
    weather.stop();
    shine(null);
    section.onclick = null;
  }
  const started = () => { if (!session.flak.status) session.flak.set('status', 'skipped'); };
  const steps = {
    start() { started(); begin(); },
    again: () => begin(),
    resume,
    practise: () => begin(true),
    mission() { session.level = gunnery; begin(); },
    quit() { started(); go(exercise ? 'hub' : 'region'); },
    next() { session.level = Math.min(session.level + 1, missions.length - 1); go('squad'); },
    map: () => go('region'),
    squad: () => go('squad'),
    hub: () => go('hub'),
    retry: () => go('flak', wish),
    feedback: () => go('feedback')
  };
  function show(html) {
    panel.innerHTML = html;
    for (const button of panel.querySelectorAll('[data-step]')) button.onclick = event => {
      event.stopPropagation();
      steps[button.dataset.step]();
    };
    banner.hidden = true;
    overlay.hidden = false;
    panel.scrollTop = 0;
  }
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  return {
    section: 'flak',
    title: '',
    enter({ training = false } = {}) {
      wish = { training };
      overlay.hidden = true;
      weather.play({ rain: .6, slant: -.05 });
      layout();
      loadFlak().then(() => {
        if (document.body.dataset.screen !== 'flak') return;
        layout();
        if (training) begin(true);
        else arrive();
      }, () => {
        overlay.className = 'orders';
        show('<h2>Bilder fehlen</h2><p>Prüfe die Verbindung und versuche es noch einmal.</p><button class="go" data-step="retry">Noch einmal</button><button data-step="hub">Zentrale</button>');
      });
    },
    leave,
    get phase() { return phase; },
    get round() { return round; }
  };
}
