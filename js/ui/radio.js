import { $ } from '../core/dom.js';
import { SPEAKER, calls, closing } from '../data/radio.js';

// Calls appear in a panel above the start button. The last line is the order.
export function createRadio(session, heard) {
  const panel = $('radio'), line = $('radioLine');
  let lines = [], part = 0, timer;
  $('radioWho').textContent = SPEAKER;
  function say(n) {
    clearTimeout(timer);
    part = n;
    const more = n + 1 < lines.length;
    line.textContent = lines[n].replace('{boss}', session.mission.bossName).replace('{sector}', session.mission.sector);
    $('radioNext').textContent = more ? 'Weiter' : 'Nochmal';
    $('radioNext').hidden = lines.length === 1;
    if (more) timer = setTimeout(() => say(n + 1), 4300);
  }
  function close() {
    clearTimeout(timer);
    panel.hidden = true;
  }
  $('radioNext').onclick = () => say(part + 1 < lines.length ? part + 1 : 0);
  $('radioClose').onclick = close;
  return {
    close,
    open() {
      heard();
      lines = session.finished ? [closing] : [...calls[session.level].before, session.mission.brief];
      panel.hidden = false;
      say(0);
    }
  };
}
