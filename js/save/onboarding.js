import { KEYS, readJson, writeText } from './storage.js';

// Remembers whether the opening scene was seen and the introduction played or
// skipped. Kept apart from the campaign, so older saved games need no change.
// "completed" stays for good.
const known = ['skipped', 'completed'];

export function createOnboarding(storage, data) {
  const saved = readJson(storage, KEYS.course);
  const write = () => writeText(storage, KEYS.course, JSON.stringify({ version: 1, status: state.status, seen: state.seen }));
  const state = {
    status: known.includes(saved?.status) ? saved.status : 'notStarted',
    seen: saved?.seen === true,
    // Offered once, and never to someone who has already won a mission.
    get offered() { return state.status === 'notStarted' && !data.stars.some(Boolean); },
    // A new player sees the opening scene once.
    get fresh() { return state.offered && !state.seen; },
    see() {
      state.seen = true;
      write();
    },
    // Tells whether this was the first time.
    set(status) {
      if (state.status === 'completed') return false;
      state.status = status;
      write();
      return true;
    }
  };
  return state;
}
