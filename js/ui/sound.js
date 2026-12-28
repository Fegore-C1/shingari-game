import { sounds } from '../data/story.js';

// The only sounds of the game so far, for the quiet scenes. Browsers allow them
// after the first touch, before that "start" does nothing. No sound, no error.
const LOUD = .8, FADE = 1.2;

export function createSound(options) {
  let ctx = null, file = null, decoded = null, bed = null;
  const load = () => file ??= fetch(sounds.file).then(answer => answer.arrayBuffer());
  const allowed = () => options.sound && (navigator.userActivation?.hasBeenActive ?? true);

  async function play(name, offset = 0) {
    if (!allowed()) return null;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume();
      const buffer = await (decoded ??= load().then(data => ctx.decodeAudioData(data)));
      const [start, length] = sounds[name], source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = LOUD;
      source.connect(gain).connect(ctx.destination);
      source.start(0, start + offset, Math.max(0, length - offset));
      return { source, gain };
    } catch { return null; }
  }
  return {
    // Fetches the file early, so the first tone is not late.
    prepare() { load().catch(() => {}); },
    get audible() { return allowed(); },
    async start(name, offset) {
      const own = bed = {};
      const sound = await play(name, offset);
      // Stopped while the file was still on its way.
      if (bed !== own) sound?.source.stop();
      else if (sound) Object.assign(own, sound);
    },
    blip(name) { play(name); },
    stop() {
      const { source, gain } = bed || {};
      bed = null;
      if (!source) return;
      gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4);
      source.stop(ctx.currentTime + FADE);
    }
  };
}
