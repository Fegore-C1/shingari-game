import { $, make, text, twoDigits } from '../core/dom.js';
import { missions } from '../data/missions.js';
import { counted, missionRecord, record } from '../save/record.js';
import { createBackupPanel } from './backup.js';

// Settings, offline storage, the numbers of the campaign and the saved game.
export function createCenter({ session, options, storage, offline }) {
  const backup = createBackupPanel(storage);
  function show() {
    $('optCalm').checked = options.calm;
    $('optSound').checked = options.sound;
    $('optCalls').checked = options.calls;
    document.body.classList.toggle('calm', options.calm);
  }
  function statistics() {
    const { data } = session, { rounds, won, lost, time } = record(data), list = $('recordMissions');
    for (const [id, value] of Object.entries({ Rounds: rounds, Won: won, Lost: lost, Time: time })) text($('record' + id), String(value));
    list.replaceChildren(...counted(data).map(i => make('li', {}, make('b', { textContent: twoDigits(i + 1) + ' ' + missions[i].title }), missionRecord(data, i))));
    list.parentElement.hidden = !rounds;
  }
  $('optCalls').onchange = event => { options.set('calls', event.target.checked); show(); };
  $('optSound').onchange = event => { options.set('sound', event.target.checked); show(); };
  $('optCalm').onchange = event => { options.set('calm', event.target.checked); show(); };
  $('offlineGo').onclick = () => offline().state.phase === 'update' ? offline().update() : offline().store();
  $('offlineRemove').onclick = () => offline().remove();
  show();
  return { section: 'center', title: 'Einstellungen', enter() { show(); statistics(); backup.refresh(); } };
}

const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

// Shows the state of the offline storage here and beside the console.
export function showOffline({ phase, share, installed }) {
  const percent = Math.floor(100 * share) + ' %';
  const spot = $('spotCenter'), news = { loading: 'Offline ' + percent, update: 'Neue Fassung' }[phase] || '';
  text($('centerNews'), news);
  spot.classList.toggle('news', phase === 'update');
  spot.dataset.phase = phase;
  text($('offlineText'), {
    impossible: 'An dieser Adresse geht das nicht. Offline spielen braucht eine eigene Seite mit HTTPS. Deinen Spielstand kannst du hier trotzdem sichern und dort einspielen.',
    off: apple ? 'Lege das Spiel als App auf den Home-Bildschirm. Dort speichert es sich vollständig und läuft ohne Internet.' : 'Speichert das ganze Spiel auf diesem Gerät, rund 15 MB.',
    loading: 'Das Spiel wird gespeichert: ' + percent + '. Du kannst schon spielen.',
    ready: 'Offline bereit. Das Spiel startet jetzt auch ohne Internet.',
    failed: 'Die Verbindung ist abgebrochen. Was schon da ist, bleibt gespeichert.',
    update: 'Eine neue Fassung ist geladen. Dein Spielstand bleibt erhalten.'
  }[phase]);
  $('offlineBar').hidden = phase !== 'loading';
  $('offlineBar').style.setProperty('--share', percent.replace(' ', ''));
  $('offlineGo').hidden = !(phase === 'failed' || phase === 'update' || phase === 'off' && !apple);
  text($('offlineGo'), { failed: 'Weiter laden', update: 'Jetzt aktualisieren', off: 'Für offline speichern' }[phase] || '');
  $('offlineSteps').hidden = installed || !apple || phase === 'impossible';
  $('offlineRemove').hidden = installed || !['ready', 'update', 'failed'].includes(phase);
}
