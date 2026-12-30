import { catalog, STEPS, usual } from '../data/units.js';
import { KEYS, writeText } from './storage.js';

// Test mode of a private page (<html data-probe>): all missions, commanders and
// supports are open and the training can be chosen. The own levels stay as they
// are, so the campaign is not touched.
export const stages = ['none', 'usual', 'full', 'own'];

export function createProbe(storage) {
  const saved = storage.getItem(KEYS.probe);
  const probe = {
    stage: stages.includes(saved) ? saved : 'usual',
    set(stage) {
      probe.stage = stage;
      writeText(storage, KEYS.probe, stage);
    },
    ranks: (level, own) => ({ none: catalog.map(() => 0), usual: usual[level], full: catalog.map(() => STEPS), own })[probe.stage]
  };
  return probe;
}
