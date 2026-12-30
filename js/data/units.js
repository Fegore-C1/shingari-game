// Troops, commanders and deliveries. The index is the saved number: only append.
export const cargo = [{
  label: '6 Ranger',
  kind: 0,
  count: 6
}, {
  label: '2 Titanen',
  kind: 1,
  count: 2
}, {
  label: '1 Sani',
  kind: 3,
  count: 1
}];

export const officers = [{
  name: 'Ren',
  unlockAfter: null,
  recruitment: 20,
  damage: 5,
  hp: 0,
  rate: 0
}, {
  name: 'Goro',
  unlockAfter: 1,
  recruitment: 0,
  damage: 0,
  hp: 25,
  rate: 5
}, {
  name: 'Sayo',
  unlockAfter: 2,
  recruitment: 10,
  damage: 0,
  hp: 0,
  rate: 15
}, {
  name: 'Tamotsu',
  unlockAfter: 3,
  recruitment: 0,
  damage: 15,
  hp: 10,
  rate: 0
}];

// Seats in the transport: ranger, titan, colossus, medic.
export const seats = [1, 3, 10, 2];
export const presets = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0], [2]];

// Preserve index order for "levels" of the saved game (0–2 troops, 3–5 research).
export const catalog = [
  { title: 'Ranger', role: 'Infanterie · auch Nachschub', hp: 36, damage: 3 },
  { title: 'Titan', role: 'Schwere Infanterie · Durchschuss', hp: 133, damage: 10 },
  { title: 'Colossus', role: 'Geschütz · Flächenschaden', hp: 400, damage: 44 },
  { title: 'Verbundpanzerung', role: 'Alle Truppen · Lebenspunkte', percent: 6, path: 'M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6Z M12 6V18' },
  { title: 'Schnelllader', role: 'Alle Truppen · Feuerrate', percent: 5, path: 'M14 2L4 14H11L10 22L20 9H13Z' },
  { title: 'Ren', role: 'Kommandant · Rekrutierungstempo', percent: 10, path: 'M2 5L12 10L22 5M2 11L12 16L22 11M7 17L12 20L17 17' }
];

// Training a player usually has when a mission opens: troops from the credits
// and research from the tech points of the victories so far.
export const usual = [[0, 0], [0, 0], [1, 0], [1, 1], [2, 1], [2, 1], [2, 1], [2, 2], [3, 2], [3, 2], [3, 2], [4, 2], [4, 3], [4, 3], [4, 4], [4, 4], [5, 4]].map(([a, b]) => [a, a, a, b, b, b]);

export const health = (kind, rank, armor) => Math.round(catalog[kind].hp * (1 + .1 * rank) * (1 + catalog[3].percent / 100 * armor));

export const damage = (kind, rank) => catalog[kind].damage * (1 + .1 * rank);
