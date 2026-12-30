import { $, make, text } from '../core/dom.js';
import { encode, decode, restore, before, outdated, summary } from '../save/backup.js';
import { readProgress } from '../save/progress.js';

// Copy, share and restore the saved game.
export function createBackupPanel(storage) {
  const said = $('saveSaid'), code = $('saveCode'), input = $('loadCode'), found = $('loadFound');
  // Where copying is refused the marked text can still be copied by hand.
  function reveal(value, message) {
    code.value = value;
    code.hidden = false;
    code.focus();
    code.select();
    text(said, message);
  }
  async function copy() {
    const value = encode(storage);
    try {
      await navigator.clipboard.writeText(value);
      text(said, 'Kopiert. Füge den Code zum Beispiel in eine Notiz ein.');
    } catch { reveal(value, 'Bitte den markierten Code selbst kopieren.'); }
  }
  async function share() {
    const value = encode(storage), now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const name = 'Shingari-Spielstand-' + day + '.txt';
    const file = new File(['Shingari Spielstand vom ' + now.toLocaleDateString('de-DE') + '\n' + summary(readProgress(storage)) + '\n\n' + value + '\n'], name, { type: 'text/plain' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return text(said, 'Weitergegeben: ' + name);
      }
      if (window !== window.top) throw new Error('Downloads are blocked in a frame');
      const link = make('a', { href: URL.createObjectURL(file), download: name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      text(said, 'Gesichert als ' + name);
    } catch (error) {
      if (error.name !== 'AbortError') reveal(value, 'Datei nicht möglich. Bitte den markierten Code kopieren.');
    }
  }
  function offer(value) {
    found.replaceChildren();
    found.hidden = !value.trim();
    if (found.hidden) return;
    let backup;
    try { backup = decode(value); }
    catch { return found.append(make('p', { textContent: outdated(value) ? 'Dieser Code stammt aus einer früheren Fassung. Dort hatten die Missionen eine andere Reihenfolge.' : 'Der Code ist unvollständig oder beschädigt. Kopiere ihn noch einmal komplett.' })); }
    const replace = make('button', { className: 'go', id: 'loadGo', textContent: 'Spielstand ersetzen' });
    replace.onclick = () => {
      try {
        restore(storage, backup);
        location.reload();
      } catch { found.replaceChildren(make('p', { textContent: 'Speichern nicht möglich. Dein Stand ist unverändert.' })); }
    };
    found.append(make('p', {}, make('b', { textContent: 'Jetzt ' }), $('saveNow').textContent),
      make('p', {}, make('b', { textContent: 'Danach ' }), summary(backup.progress)), replace);
  }
  $('saveCopy').onclick = copy;
  $('saveShare').onclick = share;
  input.oninput = () => offer(input.value);
  $('loadFile').onchange = async event => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) offer(file.size < 100000 ? await file.text() : '?');
  };
  $('loadUndo').onclick = () => {
    input.value = before(storage);
    offer(input.value);
    found.scrollIntoView({ block: 'nearest' });
  };
  return {
    refresh() {
      const usable = !storage.temporary;
      let state = 'Dein Browser speichert hier keinen Spielstand.';
      try { if (usable) state = summary(readProgress(storage)); } catch { state = 'Der gespeicherte Stand ist beschädigt.'; }
      text($('saveNow'), state);
      $('saveCopy').disabled = $('saveShare').disabled = !usable;
      $('loadUndo').hidden = !before(storage);
      code.hidden = found.hidden = true;
      text(said, '');
      input.value = '';
    }
  };
}
