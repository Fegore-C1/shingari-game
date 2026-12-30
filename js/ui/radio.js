import { $ } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { SPEAKER, calls, closing } from '../data/radio.js';

// A call is a narrow bar below the head line. It comes in short parts, the last
// one is the order. The level after the last mission stands for the closing words.
export function createRadio() {
  const panel = $('radio'), next = $('radioNext');
  let lines = [], part = 0, timer;
  $('radioWho').textContent = SPEAKER;
  function say(n) {
    clearTimeout(timer);
    part = n;
    const more = n + 1 < lines.length;
    $('radioLine').textContent = lines[n];
    $('radioPart').textContent = lines.length > 1 ? n + 1 + ' / ' + lines.length : '';
    if (!more && document.activeElement === next) $('radioClose').focus();
    next.hidden = !more;
    if (more) timer = setTimeout(() => say(n + 1), 2200 + 42 * lines[n].length);
  }
  function close() {
    clearTimeout(timer);
    panel.hidden = true;
  }
  next.onclick = () => say(part + 1);
  $('radioClose').onclick = close;
  panel.onkeydown = event => { if (event.key === 'Escape') close(); };
  return {
    close,
    // "host" is the screen that shows it.
    open(host, level) {
      const m = missions[level];
      lines = m ? [...calls[level].before, m.order].map(line => line.replace('{boss}', m.bossName).replace('{sector}', m.sector)) : [closing];
      host.prepend(panel);
      panel.hidden = false;
      say(0);
    }
  };
}
