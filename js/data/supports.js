// Support from outside. The index is the number in the simulation and in the
// saved squad: only append. Overdrive is always on board, two others are chosen.
// Number 3 was a helicopter before. Saved choices and uses carry over unchanged.
export const supports = [
  { name: 'Geschütz', note: 'hält eine Stelle', unlockAfter: 0 },
  { name: 'Overdrive', note: '+60 % Feuerrate', unlockAfter: null },
  { name: 'Kampfheli', note: 'gegen Schützen und Helis', unlockAfter: 2 },
  { name: 'Sanitätstrupp', short: 'Sanitäter', note: 'heilt und repariert', unlockAfter: null },
  { name: 'Mörser', note: 'gegen Stellungen, Panzer', unlockAfter: 4 }
];
export const OVERDRIVE = 1, MORTAR = 4;
// Order in the menu, the way they are unlocked.
export const choices = [3, 0, 2, 4];
export const KIT_SIZE = 2;

// Drops what is unknown, locked or twice and fills the places that are left.
export function fitKit(wanted, locked = () => false) {
  const open = choices.filter(i => !locked(i)), kit = [];
  for (const i of [...(Array.isArray(wanted) ? wanted : []), ...open]) if (kit.length < KIT_SIZE && open.includes(i) && !kit.includes(i)) kit.push(i);
  return kit;
}

// What earns another use during a mission: value reached so far and the text of
// the briefing. "earn" of a mission holds pairs of kind and amount.
export const tasks = {
  kills: { text: n => n + ' Gegner besiegen', value: s => s.kills },
  relay: { text: n => n + '. Relais starten', value: s => s.relays },
  road: { text: () => 'Hinterhalt räumen', value: s => Number(s.finale.from !== null && !s.finale.halted) },
  battery: { text: () => 'Flugabwehr 1 zerstören', value: s => s.front.batteries.filter(b => b?.hp <= 0).length },
  radio: { text: n => 'Funkposten ' + 'AB'[n - 1] + ' besetzen', value: s => s.front.captured },
  boats: { text: n => n + ' Boote vor der Landung versenken', value: s => s.fleet.early },
  barge: { text: n => n > 1 ? n + ' schwere Boote versenken' : 'Ein schweres Boot versenken', value: s => s.fleet.down.barge },
  escort: { text: n => n > 1 ? n + ' Begleitboote versenken' : 'Ein Begleitboot versenken', value: s => s.fleet.down.gunboat },
  elite: { text: () => 'Elite ausschalten', value: s => s.elites },
  tank: { text: () => 'Panzer zerstören', value: s => s.tanks },
  module: { text: () => 'Werfer oder Kanone ausschalten', value: s => s.broken },
  joint: { text: () => 'Schildgelenk ausschalten', value: s => s.broken },
  shield: { text: () => 'Schild abschießen', value: s => Number(!!s.boss.modules.shield.felled) }
};
