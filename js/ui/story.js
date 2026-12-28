import { $, text } from '../core/dom.js';
import { scenes } from '../data/story.js';
import { createSound } from './sound.js';

// Plays one quiet scene. A tap shows the next line at once, "Überspringen" ends
// the scene. The clock follows the pictures, so it stands still in the background.
export function createStory({ session, options, go }) {
  const picture = $('storyPicture'), caption = $('storyLine'), sound = createSound(options);
  let scene = null, clock = 0, line = -1, then = {}, request = 0;

  function speaker() {
    $('storySound').setAttribute('aria-pressed', String(sound.audible));
    text($('storySound'), sound.audible ? 'Ton aus' : 'Ton an');
  }
  function say(n) {
    line = n;
    const { who, words, radio } = scene.lines[n];
    caption.hidden = true;
    void caption.offsetWidth;   // starts the animation again
    caption.dataset.who = who;
    text($('storyWho'), who);
    text($('storyWords'), words);
    caption.hidden = false;
    if (radio) sound.blip('call');
  }
  function end() {
    if (!scene) return;
    session.onboarding.see();
    go('hub', then);
  }
  function tick(last) {
    request = requestAnimationFrame(now => {
      if (!scene) return;
      clock += Math.min(.1, (now - last) / 1000);
      const next = scene.lines[line + 1];
      if (next && clock >= next.at) say(line + 1);
      else if (line >= 0 && clock >= scene.lines[line].until) caption.hidden = true;
      if (clock >= scene.seconds) return end();
      tick(now);
    });
  }
  // On to the next line, or out of the scene.
  function forward() {
    if (!scene) return;
    const next = scene.lines[line + 1];
    if (!next) return end();
    clock = next.at;
    say(line + 1);
  }
  $('story').onclick = event => { if (!event.target.closest('button')) forward(); };
  $('storySkip').onclick = end;
  $('storySound').onclick = () => {
    // The first press only wakes a sound the browser held back.
    const on = !sound.audible || !options.sound;
    options.set('sound', on);
    if (on) sound.start('harbour', clock);
    else sound.stop();
    speaker();
  };
  window.addEventListener('keydown', event => {
    if (!scene || event.repeat) return;
    if (event.key === 'Escape') end();
    else if (event.key === 'Enter' || event.key === ' ') {
      if (event.target.closest?.('button')) return;
      event.preventDefault();
      forward();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!scene) return;
    if (document.hidden) sound.stop();
    else sound.start('harbour', clock);
  });

  return {
    section: 'story',
    title: '',
    // Before the first tap, so picture and sound are there when it comes.
    prepare(name = 'opening') {
      new Image().src = scenes[name].picture;
      sound.prepare();
    },
    // "first" goes on to the offer of the introduction.
    enter({ name = 'opening', first = false, intro = false } = {}) {
      scene = scenes[name];
      then = { first, intro };
      [clock, line] = [0, -1];
      caption.hidden = true;
      picture.src = scene.picture;
      for (const [i, axis] of ['x', 'y', 'z'].entries()) {
        picture.style.setProperty('--' + axis + 0, scene.from[i]);
        picture.style.setProperty('--' + axis + 1, scene.to[i]);
      }
      picture.style.setProperty('--length', scene.seconds + 's');
      picture.classList.remove('moving');
      void picture.offsetWidth;
      picture.classList.add('moving');
      sound.start('harbour', 0);
      speaker();
      tick(performance.now());
    },
    leave() {
      scene = null;
      cancelAnimationFrame(request);
      sound.stop();
    }
  };
}
