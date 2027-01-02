import { fitKit } from '../data/supports.js';
import { packed, readProgress, writeProgress, starsOf } from './progress.js';
import { recordsOf } from './records.js';
import { KEYS, readJson } from './storage.js';

// The saved game as one line of text. It can be copied into a note, sent or
// kept as a file, and moves a campaign from Safari into the Home Screen app,
// which iOS gives a storage of its own.
// Codes that begin with FC1 come from a campaign with another order of missions.
const MARK = 'FC2';

function checksum(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36).padStart(7, '0');
}
const toText = value => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromText = text => JSON.parse(atob(text.replace(/-/g, '+').replace(/_/g, '/')));

function squadOf(value) {
  const { leader, mode, bonus, kit } = value || {};
  return [0, 1, 2, 3].includes(leader) && [0, 1, 2].includes(mode) && [0, 1].includes(bonus) ? { leader, mode, bonus, ...(Array.isArray(kit) && { kit: fitKit(kit) }) } : null;
}

export function encode(storage) {
  const quick = readJson(storage, KEYS.quick);
  const data = { p: packed(readProgress(storage)), s: squadOf(readJson(storage, KEYS.squad)), ...(quick && { q: recordsOf(quick) }) };
  const body = toText(data);
  return MARK + ':' + body + ':' + checksum(body);
}

// Accepts the bare code and any text around it. Notes and mail programs add
// line breaks, so white space inside the code does not matter.
export function decode(text) {
  const found = String(text).replace(/\s+/g, '').match(/FC2:([\w-]+):([0-9a-z]{7})/);
  if (!found || checksum(found[1]) !== found[2]) throw new Error('Damaged backup');
  const data = fromText(found[1]);
  // The game's own reader checks the numbers and limits every value.
  const progress = readProgress({ getItem: key => key === KEYS.progress ? JSON.stringify(data.p) : null });
  // Codes up to Testversion 15 know nothing about the quick games.
  return { progress, squad: squadOf(data.s), quick: data.q ? recordsOf(data.q) : null };
}

export function restore(storage, backup) {
  // Keep the replaced game, one step back is always possible.
  try { storage.setItem(KEYS.replaced, encode(storage)); } catch {}
  writeProgress(storage, backup.progress);
  if (backup.squad) storage.setItem(KEYS.squad, JSON.stringify(backup.squad));
  if (backup.quick) storage.setItem(KEYS.quick, JSON.stringify(backup.quick));
}
export const before = storage => {
  const code = storage.getItem(KEYS.replaced);
  return code?.startsWith(MARK) ? code : null;
};
export const outdated = text => /FC1:/.test(text);

const total = list => list.reduce((a, b) => a + b, 0);
const starsText = n => n + (n === 1 ? ' Stern' : ' Sterne');
export function summary(progress) {
  const won = progress.goals.filter(Boolean).length;
  // Each number stays on one line with its unit.
  return [won + ' von ' + progress.goals.length + ' Missionen', starsText(total(starsOf(progress))), progress.cr + ' Credits', progress.tp + ' TP']
    .map(part => part.replaceAll(' ', '\u00a0')).join(' · ');
}
