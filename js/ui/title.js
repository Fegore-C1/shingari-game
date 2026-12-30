import { $ } from '../core/dom.js';

// The first picture covers the page until the command centre can be shown. It stays long
// enough to be seen, a tap skips the rest. Before the opening scene it waits for
// the tap ("wait"), because browsers allow sound only after one.
export function closeTitle(calm, done, wait = false) {
  const title = $('title');
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', close);
    const gone = () => { title.remove(); };
    if (calm || !title.animate) gone();
    else title.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' }).onfinish = gone;
    done();
  }
  const ready = picture => picture.decode ? picture.decode().catch(() => {}) : Promise.resolve();
  const seen = ready($('poster')).then(() => new Promise(resolve => setTimeout(resolve, 1500)));
  const patience = new Promise(resolve => setTimeout(resolve, 6000));
  title.classList.toggle('waiting', wait);
  if (wait) window.addEventListener('keydown', close);
  else Promise.race([Promise.all([ready($('scenery')), seen]), patience]).then(close);
  title.onclick = close;
}
