import { KEYS, readJson, writeText } from './storage.js';

// Settings of this device. They leave campaign and squad alone.
export function createOptions(storage, { calm = false } = {}) {
  const saved = readJson(storage, KEYS.display) || {};
  const options = {
    calm: typeof saved.calm === 'boolean' ? saved.calm : calm,
    sound: saved.sound !== false,
    calls: saved.calls !== false,
    // Latest mission whose call was heard, so each one comes by itself only once.
    heard: Number.isInteger(saved.call) ? saved.call : -1,
    set(name, value) {
      options[name] = value;
      const { calm, sound, calls, heard } = options;
      writeText(storage, KEYS.display, JSON.stringify({ calm, sound, calls, call: heard }));
    }
  };
  return options;
}
