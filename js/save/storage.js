// Every name this game uses in the browser's storage, in one place. The first
// two hold the campaign and the last squad. They must keep name and format.
// Earlier versions also wrote fcRules, a choice of rules that no longer exists.
// Nobody reads it, so every saved game plays by the same rules.
export const KEYS = Object.freeze({
  progress: 'fcProgress8',
  squad: 'fcSquad',
  display: 'fcDisplay',
  offline: 'fcOffline',
  replaced: 'fcBefore',
  probe: 'fcProbe',
  course: 'fcCourse'
});

// Private windows and closed frames may refuse storage. The game then runs on
// memory and says so.
export function browserStorage() {
  try {
    localStorage.getItem(KEYS.progress);
    return localStorage;
  } catch {
    const values = new Map();
    return {
      temporary: true,
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => { values.set(key, String(value)); },
      removeItem: key => { values.delete(key); }
    };
  }
}

export function readJson(storage, key) {
  try { return JSON.parse(storage.getItem(key)); } catch { return null; }
}
export function writeText(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch { return false; }
}
