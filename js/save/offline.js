import { KEYS, writeText } from './storage.js';

// Keeps the whole game on the device with the help of sw.js. Reports its phase:
// impossible, off, loading, ready, failed, update.
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

export function createOffline(storage, { busy, changed }) {
  const possible = window.isSecureContext && 'serviceWorker' in navigator && window === window.top;
  const state = { phase: possible ? 'off' : 'impossible', share: 0, installed: installed() };
  let registration = null, reload = false, late = false;

  function set(phase, share = state.share) {
    Object.assign(state, { phase, share });
    changed(state);
  }
  function watch(worker) {
    if (!worker) return;
    const first = !registration.active;
    if (first) set('loading');
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && !first) set('update');
      if (worker.state === 'activated') set('ready', 1);
      if (worker.state === 'redundant' && state.phase === 'loading') set('failed');
    });
  }
  async function start() {
    try {
      registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    } catch {
      // Without a connection the installed version keeps working.
      registration = await navigator.serviceWorker.getRegistration();
      return set(registration?.active ? 'ready' : 'failed');
    }
    registration.addEventListener('updatefound', () => watch(registration.installing));
    if (registration.installing) watch(registration.installing);
    else if (registration.waiting) {
      // Loaded during an earlier visit. Switch before a round begins.
      if (busy()) set('update');
      else update();
    } else set('ready', 1);
    navigator.storage?.persist?.().catch(() => {});
  }
  function update() {
    reload = true;
    registration.waiting?.postMessage('update');
  }
  function store() {
    writeText(storage, KEYS.offline, '1');
    set('loading');
    start();
  }
  // Call after every change of screen.
  function settle() {
    if (late && !busy()) location.reload();
  }
  async function remove() {
    storage.removeItem(KEYS.offline);
    await (await navigator.serviceWorker.getRegistration())?.unregister();
    // The prefix is the one of sw.js. It keeps the first name of the game.
    const prefix = 'first-contact ' + new URL('./', location.href).href + ' ';
    for (const name of await caches.keys()) if (name.startsWith(prefix)) await caches.delete(name);
    set('off', 0);
  }

  if (possible) {
    navigator.serviceWorker.addEventListener('message', ({ data }) => {
      if (data?.type !== 'progress') return;
      state.share = data.done / data.total;
      if (state.phase === 'loading') changed(state);
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reload) return;
      reload = false;
      // Browsers may switch with a delay. A running round is never cut off.
      if (busy()) late = true;
      else location.reload();
    });
    // Only the app on the Home Screen stores the game unasked. A visit in the
    // browser stays small.
    if (state.installed || storage.getItem(KEYS.offline)) start();
    let asked = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !registration || Date.now() - asked < 3600000) return;
      asked = Date.now();
      registration.update().catch(() => {});
    });
  }
  return { state, update, store, remove, settle };
}
