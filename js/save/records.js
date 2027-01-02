import { KEYS, readJson, writeText } from './storage.js';

// The best round of each quick game, and how many were played. Kept apart from the
// campaign: nothing here gives credits, stars or statistics.
const fields = { stand: ['points', 'wave', 'kills', 'rounds'], rush: ['points', 'kills', 'streak', 'assist', 'rounds'] };
export const recordsOf = value => Object.fromEntries(Object.entries(fields).map(([game, names]) =>
  [game, Object.fromEntries(names.map(name => [name, Number.isSafeInteger(value?.[game]?.[name]) && value[game][name] >= 0 ? value[game][name] : 0]))]));

export function createRecords(storage) {
  const best = recordsOf(readJson(storage, KEYS.quick));
  return {
    best,
    // Answers what stood there before and whether it was beaten.
    enter(game, round) {
      const { points: before, rounds } = best[game], fresh = round.points > before;
      best[game] = { ...(fresh ? round : best[game]), rounds: rounds + 1 };
      writeText(storage, KEYS.quick, JSON.stringify(best));
      return { before, fresh };
    }
  };
}
