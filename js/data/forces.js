import { order } from './boats.js';

// Enemies: what they are called in the briefing and which weapon works best on
// them. 1 is the usual damage. Weapons in the order of the troops: ranger, titan,
// colossus. No answer is ever useless, it only takes longer. The briefing shows these
// numbers, so a change here is a change of the rules.
export const effect = {
  light: [1.6, .4, 1.3],
  dense: [1, .45, 1.8],
  heavy: [.7, 1.6, .4],
  shield: [.7, 1.6, .4],
  elite: [.8, 1.3, 1],
  roller: [.95, 1.15, 2.7],
  strider: [.95, 1.1, 2.7],
  cruiser: [.95, 1.1, 2.7],
  post: [.95, 1, 1.5],
  tank: [.5, 1.2, 1.6],
  craft: [1.6, 1.2, 1.5],
  barge: [.7, 1.7, 1.65],
  gunboat: [1, 1.6, 1.6],
  air: [1.6, 1, .5]
};
export const kindOf = f => f.machine ?? (f.tank ? 'tank' : f.boat ? f.boat : f.air ? 'air' : f.station ? 'post' : f.elite ? 'elite' : f.k === 2 ? 'heavy' : f.role === 'shield' ? 'shield' : f.dense ? 'dense' : 'light');

// Groups of the briefing and the members of a force they sum up.
const groups = [
  ['Leichte Infanterie', ['light', 'runner'], 'light'],
  ['Gepanzerte', ['heavy'], 'heavy'],
  ['Schildträger', ['shield'], 'shield'],
  ['Flankierer', ['scout'], 'light'],
  ['Feldsanitäter', ['medic'], 'light']
];
export const strengths = ['leichte Infanterie und Helis', 'Gepanzerte und Schilde', 'Bosse, Panzer und dichte Gruppen'];
const MOSTLY = .5;
const craft = { craft: 'Landungsboote', barge: 'Schwere Landungsboote', gunboat: 'Begleitboote' };
const vehicles = { tank: ['Kampfpanzer', 'tank'], gunship: ['Kampfhelikopter', 'air'] };

// Shown before the first mission with a new kind of enemy (field "novelty").
export const novelties = {
  tank: { name: 'Kampfpanzer', text: 'Er markiert seine Schüsse am Boden. Zerstöre ihn rechtzeitig, dann fällt der Schuss aus. Mörser, Titanen und Colossus treffen ihn hart.' },
  oni: { boss: true, name: 'Eisen-Oni', text: 'Er rollt vom ersten Moment an auf die Sperre zu. Der Werfer trifft euch, die Kanone trifft die Sperre. Tippe eine Waffe an, und die Truppe schießt sie ab.' },
  kuro: { boss: true, name: 'Kurogane', text: 'Sein Schild folgt euch, aber langsam. Wechselt die Seite und trefft ihn, bevor er nachdreht. Ab der zweiten Phase liegt das Schildgelenk frei. Tippe es an, und die Truppe schießt es ab.' },
  kaiken: { boss: true, name: 'Kaiken', text: 'Anfangs trefft ihr ihn nur von vorn, danach wechselt sein Schild die Seite. Tippe die Rampe an, und er setzt niemanden mehr ab. Tippe den Schild an, und nichts deckt ihn mehr. Lädt er, sind alle Seiten offen.' },
  craft: { name: 'Landungsboot', text: 'Es bringt acht Soldaten an den Kai. Versenkst du es, bevor die Rampe fällt, kommt keiner an Land. Tippe ein Boot an, dann feuert die Truppe zuerst darauf.' },
  barge: { name: 'Schweres Landungsboot', text: 'Langsam, aber gepanzert und voller schwerer Infanterie. Titanen und der Colossus knacken es am besten. Tippe es früh an, es hält viel aus.' },
  gunboat: { name: 'Begleitboot', text: 'Es bleibt draußen und markiert eure Stellung für seine Salven. Weicht aus oder versenkt es, bevor es feuert. Es setzt niemanden ab.' },
  gunship: { name: 'Kampfhelikopter', text: 'Er folgt dir, markiert eine Fläche und feuert eine Salve. Nach kurzer Zeit dreht er ab. Ranger und dein Kampfheli holen ihn vom Himmel.' }
};

// Reads the force of a mission as the briefing shows it: name, 1 to 3 points, and the
// kind in the table above that says which weapon suits it.
export function intel(mission) {
  const { force, bossName, siege, boats, vehicles: arrivals = [], finale } = mission, total = Object.values(force.mix).reduce((a, b) => a + b, 0);
  const list = groups.map(([name, members, kind]) => {
    const share = members.reduce((a, m) => a + (force.mix[m] || 0), 0) / total;
    return { name, kind, share, level: share >= .5 ? 3 : share >= .22 ? 2 : share >= .08 ? 1 : 0 };
  }).filter(g => g.level);
  // Where nearly all of them come close together, that is what counts.
  if (force.pack) {
    const main = force.pack > MOSTLY, light = list.find(g => g.kind === 'light');
    if (main) Object.assign(light, { share: .4, level: 1 });
    list.push({ name: 'Dichte Gruppen', kind: 'dense', share: main ? 1 : .1, level: main ? 3 : 1 });
  }
  for (const [key, [name, kind]] of Object.entries(vehicles)) {
    const n = arrivals.filter(a => a[0] === key).length + Number(!!finale[key]);
    if (n) list.push({ name, kind, share: 1.5, level: Math.min(3, n) });
  }
  for (const [kind, share] of fleet(mission)) list.push({ name: craft[kind], kind, share: 1.8 + share / 9, level: share >= .5 ? 3 : share >= .25 ? 2 : 1 });
  if (bossName) list.push({ name: bossName, kind: siege.style, share: 2, level: 3 });
  return list.sort((a, b) => b.share - a.share).map(({ name, kind, level }) => ({ name, kind, level }));
}
// Shares of the kinds of boats that come.
function fleet({ boats, finale }) {
  if (!boats) return [];
  const kinds = [...boats.waves.flatMap(w => w[1]), ...finale.berths || []].map(entry => order(entry)[1]);
  return Object.keys(craft).filter(kind => kinds.includes(kind)).map(kind => [kind, kinds.filter(k => k === kind).length / kinds.length]);
}
const top = marks => marks.indexOf(Math.max(...marks));
// The best weapon against one kind, and what each of them does to it, in percent
// above or below the usual damage.
export const bane = kind => top(effect[kind]);
export const change = kind => effect[kind].map(v => Math.round(100 * (v - 1)));

// How much of the fire of each starting troop comes from which weapon.
const fire = [[1, 0, 0], [.1, .9, 0], [0, 0, 1]];
// The same for the two kinds of soldiers that can be sent for.
const sent = [[1, 0, 0], [0, 1, 0]];
// What stands in the way: soldiers by their share and toughness, vehicles, boats and
// the boss.
const WEIGHT = { heavy: 2.2, shield: 2.2 }, VEHICLE = .3, BOAT = .6, BOSS = 4;
function opposition(mission) {
  const { force: { mix, pack = 0 }, vehicles: arrivals = [], finale, siege } = mission;
  const parts = Object.entries(mix).map(([kind, n]) => [kind in WEIGHT ? kind : pack > MOSTLY ? 'dense' : 'light', n * (WEIGHT[kind] ?? 1)]);
  const total = parts.reduce((n, [, share]) => n + share, 0), list = parts.map(([kind, share]) => [kind, share / total]);
  const add = (kind, share) => list.push([kind, share]);
  for (const [kind, n] of [['tank', arrivals.filter(a => a[0] === 'tank').length + Number(!!finale.tank)], ['air', arrivals.filter(a => a[0] === 'gunship').length + Number(!!finale.gunship)]]) if (n) add(kind, VEHICLE * n);
  for (const [kind, share] of fleet(mission)) add(kind, BOAT * share);
  if (siege) add(siege.style, BOSS);
  return list;
}
// How well each starting troop suits a mission: the mean effect of its weapons on
// everything that comes.
function fitness(mission, sources = fire) {
  const list = opposition(mission), total = list.reduce((n, [, share]) => n + share, 0);
  return sources.map(arms => list.reduce((n, [kind, share]) => n + share * arms.reduce((m, part, arm) => m + part * effect[kind][arm], 0), 0) / total);
}
// The troop that suits a mission best: 0 ranger, 1 titan, 2 colossus.
export const answer = mission => top(fitness(mission));
// And the better reinforcements: 0 ranger, 1 titan.
export const relief = mission => top(fitness(mission, sent));
