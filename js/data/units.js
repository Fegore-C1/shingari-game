// Troops, commanders and deliveries. The index is the saved number: only append.
export const cargo = [
  { name: 'Ranger', kind: 0, count: 6 },
  { name: 'Titanen', kind: 1, count: 2 },
  { name: 'Sani', kind: 3, count: 1 }
];
// How many come with one flight. The start bonus sends 30 % more, whole soldiers only.
const MORE = 1.3;
export const loadOf = (kind, bonus) => Math.round(cargo[kind].count * (bonus ? MORE : 1));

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
export const arms = ['Ranger', 'Titanen', 'Colossus'];
export const troops = ['10 Ranger', '3 Titanen + 1 Ranger', '1 Colossus'];
export const presets = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1, 0], [2]];

// Ten steps for everything that can be improved. A price list has one entry for each
// step. The first steps come quickly, the last ones are for long after the campaign.
// What that means over a campaign: node tools/fortschritt.mjs
export const STEPS = 10;
const prices = {
  cr: [40, 60, 80, 110, 150, 200, 260, 340, 440, 570],
  tp: [1, 1, 2, 2, 3, 4, 5, 6, 7, 8],
  chief: [1, 1, 1, 2, 2, 3, 3, 4, 5, 6]
};

// Preserve index order for "levels" of the saved game: 0–2 troops, 3 and 4 research
// for everyone, 5–8 the commanders in the order above. percent: for each step.
export const catalog = [
  { title: 'Ranger', role: 'Infanterie · auch Nachschub', hp: 42, damage: 3, percent: 5, price: prices.cr },
  { title: 'Titan', role: 'Schwere Infanterie · Durchschuss', hp: 112, damage: 10, percent: 5, price: prices.cr },
  { title: 'Colossus', role: 'Geschütz · Flächenschaden', hp: 340, damage: 44, percent: 5, price: prices.cr },
  { title: 'Verbundpanzerung', role: 'Alle Truppen · Lebenspunkte', percent: 3, price: prices.tp, path: 'M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6Z M12 6V18' },
  { title: 'Schnelllader', role: 'Alle Truppen · Feuerrate', percent: 2.5, price: prices.tp, path: 'M14 2L4 14H11L10 22L20 9H13Z' },
  ...[['recruitment', 5], ['hp', 2], ['rate', 2], ['damage', 2]].map(([bonus, percent], i) => ({ title: officers[i].name, bonus, percent, price: prices.chief }))
];
export const chiefSlot = leader => 5 + leader;

// Steps a player usually has when a mission opens, spread evenly: troops, research,
// commander. From tools/fortschritt.mjs, 3 defeats on 10 victories.
export const usual = [[0, 0, 0], [1, 1, 0], [1, 2, 1], [2, 2, 2], [2, 2, 3], [3, 3, 3], [3, 3, 4], [3, 4, 4], [4, 4, 4], [4, 4, 5], [4, 4, 5], [4, 5, 6], [4, 5, 6], [5, 5, 6], [5, 5, 6], [5, 5, 7], [5, 5, 7], [5, 6, 7]].map(([a, b, c]) => [a, a, a, b, b, c, c, c, c]);

export const health = (kind, rank, armor) => Math.round(catalog[kind].hp * (1 + catalog[kind].percent / 100 * rank) * (1 + catalog[3].percent / 100 * armor));

export const damage = (kind, rank) => catalog[kind].damage * (1 + catalog[kind].percent / 100 * rank);

// What the improvement of a commander adds to the own bonuses, as shares.
export const growth = (leader, ranks) => {
  const slot = chiefSlot(leader), { bonus, percent } = catalog[slot];
  return { recruitment: 0, damage: 0, hp: 0, rate: 0, [bonus]: percent / 100 * (ranks[slot] ?? 0) };
};
// How fast reinforcements arrive.
export const recruitSpeed = (leader, ranks) => 1 + officers[leader].recruitment / 100 + growth(leader, ranks).recruitment;
