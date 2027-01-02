// The quick games beside the campaign. They cost nothing and earn nothing but a
// record, so nobody can collect upgrades here. Rules: sim/rush.js and sim/stand.js.

// The gun: 60 seconds, as many as possible. Everybody has the same weapons.
export const rush = Object.freeze({
  title: 'Flugabwehr', sector: 'Luftstützpunkt', flak: true, seconds: 60,
  picture: 'art/quick/rush.webp',
  order: 'Hol in 60 Sekunden so viele vom Himmel, wie du kannst.',
  // Targets in the sky at the same time: at the beginning, at most, and how many hits
  // in a row bring one more.
  room: 3, most: 8, every: 3,
  // How much faster than in the mission they come near. gap: seconds between two
  // arrivals at the beginning and at full speed.
  haste: 2, gap: [.55, .25],
  points: Object.freeze({ scout: 100, jet: 200, striker: 300 }),
  // Each hit in a row adds a tenth, up to three times the points. extra: for each
  // further one a single rocket takes along.
  bonus: .1, limit: 3, extra: 50,
  // Rockets at the start and at most, and what earns another one.
  stock: Object.freeze({ rocket: 3, guided: 1 }), full: Object.freeze({ rocket: 4, guided: 2 }), earn: 5
});

// The squad: no end but its own. The fields are those of a mission.
export const stand = Object.freeze({
  title: 'Nachhut', sector: 'Brücke am Wohnbezirk',
  picture: 'art/quick/stand.webp',
  order: 'Haltet die Brücke, bis keiner mehr steht.',
  brief: 'Nach jeder Welle wählst du eine von drei Karten. Jede fünfte Welle ist ein schwerer Angriff, dafür ist die Fähigkeit deines Kommandanten dann wieder bereit.',
  ability: 'wieder bereit in jeder fünften Welle',
  goal: 'stand', limit: Infinity,
  map: 'art/maps/bridge.webp', atmosphere: 'rain', wash: 'mist', steel: 0x565d70,
  origin: 243, spawnY: 142, lane: 234, flankWidth: 104,
  light: { key: '#ffcf9e', lift: .28, cast: [-.16, .12, .32], wet: .22 },
  cover: [[112, 166, 378], [300, 354, 378], [146, 190, 262], [284, 328, 262]],
  barriers: [0, 1, 2, 3], posts: [],
  strikes: { every: Infinity, moves: ['single'] },
  force: { mix: { light: 4, heavy: 2, shield: 1, scout: 1 }, pack: .3 },
  // For the briefing only, they come with the waves below.
  vehicles: [['tank', Infinity], ['gunship', Infinity]],
  finale: { kind: 'none', text: 'Die Gegner wechseln von Welle zu Welle und werden immer stärker.' },
  earn: [], stars: []
});

// What comes in a wave, over and over again. Every entry is a name for the radio and
// the kinds that take turns. group: they come close together. with: what comes on top.
export const waves = Object.freeze([
  { name: 'Spähtrupp', kinds: ['light', 'light', 'runner'] },
  { name: 'Läufer', kinds: ['runner', 'light', 'scout'] },
  { name: 'Dichte Gruppen', kinds: ['light'], group: 6 },
  { name: 'Gepanzerte', kinds: ['heavy', 'shield', 'light'] },
  { name: 'Panzer', kinds: ['light', 'heavy', 'runner'], with: ['tank'], heavy: true },
  { name: 'Flanke', kinds: ['scout', 'light', 'scout'] },
  { name: 'Schildwall', kinds: ['shield', 'heavy', 'medic', 'shield'] },
  { name: 'Helikopter', kinds: ['light', 'runner', 'light'], with: ['gunship'] },
  { name: 'Sturmtrupp', kinds: ['heavy', 'runner', 'light'], group: 5 },
  { name: 'Großangriff', kinds: ['heavy', 'shield', 'light', 'runner'], with: ['captain', 'tank'], heavy: true }
]);

export const siege = Object.freeze({
  first: 3, rest: 2, calm: .8,    // seconds before the first wave, after a card, and before the cards
  count: [9, 1.5, 34],            // soldiers in the first wave, more in each further one, at most
  // Health of the enemy and damage to the squad: more with each wave, and the further
  // one gets the faster it grows. Nothing can keep pace with that for ever.
  health: [.08, .014], harm: [.035, .009],
  pace: [1.15, .03, .5],          // seconds between two arrivals, less in each wave, at least
  mortar: [4, 11, .45, 4.6],      // from this wave on, pause between two, less in each wave, at least
  captain: 480, crowd: 24,        // health of a captain, more soldiers wait until some have fallen
  seats: 20, uses: 2, calls: 1,   // room in the squad, uses of one support, flights at the start
  heal: .6,                       // what the supply card gives back to everyone
  points: 10, clear: 100          // for an enemy and for a wave, both times its number
});

// Lasting improvements. Each time the same one brings less.
export const boosts = Object.freeze([
  { key: 'rate', name: 'Feuerrate', gain: [.1, .07, .05] },
  { key: 'power', name: 'Schaden', gain: [.1, .07, .05] },
  { key: 'guard', name: 'Schutz', gain: [.08, .06, .04] }
]);

export const games = Object.freeze({ stand, rush });
