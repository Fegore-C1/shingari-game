// Every name this game uses in the browser's storage, in one place. The first
// two hold the campaign and the last squad. They must keep name and format.
// Up to Testversion 9 the campaign was called fcProgress8. Its missions had another
// order, so it is left alone and nobody reads it.
export const KEYS = Object.freeze({
  progress: 'fcProgress10',
  squad: 'fcSquad',
  display: 'fcDisplay',
  offline: 'fcOffline',
  replaced: 'fcBefore',
  probe: 'fcProbe',
  course: 'fcCourse',
  flak: 'fcFlak',
  quick: 'fcQuick'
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
