import { KEYS, readJson, writeText } from './storage.js';

// Settings of this device. They leave campaign and squad alone.
export function createOptions(storage, { calm = false } = {}) {
  const saved = readJson(storage, KEYS.display) || {};
  const options = {
    labels: saved.labels !== false,
    calm: typeof saved.calm === 'boolean' ? saved.calm : calm,
    sound: saved.sound !== false,
    set(name, value) {
      options[name] = value;
      writeText(storage, KEYS.display, JSON.stringify({ labels: options.labels, calm: options.calm, sound: options.sound }));
    }
  };
  return options;
}
