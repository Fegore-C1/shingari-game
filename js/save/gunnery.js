import { assists } from '../data/flak.js';
import { KEYS, readJson, writeText } from './storage.js';

// What the gunner has chosen and whether the exercise was done. Kept apart from the
// campaign, so older saved games need no change. 1 is the light help.
const known = ['skipped', 'done'];
export function createGunnery(storage) {
  const saved = readJson(storage, KEYS.flak), state = {
    assist: assists[saved?.assist] ? saved.assist : 1,
    status: known.includes(saved?.status) ? saved.status : null,
    set(name, value) {
      // Done stays done.
      if (name === 'status' && state.status === 'done') return;
      state[name] = value;
      writeText(storage, KEYS.flak, JSON.stringify({ assist: state.assist, status: state.status }));
    }
  };
  return state;
}
