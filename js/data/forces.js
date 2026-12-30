import { order } from './boats.js';

// Enemies: what they are called in the briefing and which weapon works best on
// them. Weapons in the order of the troops:
// ranger, titan, colossus. No answer is ever useless, it only takes longer.
export const effect = {
  light: [1.65, .5, 1.35],
  heavy: [.7, 1.45, .75],
  shield: [.75, 1.4, .65],
  elite: [.8, 1.3, .8],
  siege: [.9, 1.15, 2.2],
  mech: [1.25, 1.1, 1.7],
  post: [1, 1.1, 1],
  tank: [.5, 1.15, 1.35],
  craft: [1, 1.1, 1.35],
  barge: [.75, 1.15, 1.7],
  gunboat: [1.1, 1.1, 1.15],
  air: [1.4, 1, .7]
};
export const kindOf = f => f.screen ? 'mech' : f.modules ? 'siege' : f.tank ? 'tank' : f.boat ? f.boat : f.air ? 'air' : f.station ? 'post' : f.elite ? 'elite' : f.k === 2 ? 'heavy' : f.role === 'shield' ? 'shield' : 'light';

// Groups of the briefing and the members of a force they sum up.
const groups = [
  ['Leichte Infanterie', ['light', 'runner']],
  ['Gepanzerte', ['heavy']],
  ['Schildträger', ['shield']],
  ['Flankierer', ['scout']],
  ['Feldsanitäter', ['medic']]
];
export const strengths = ['leichte Infanterie und Helis', 'Gepanzerte und Schilde', 'dichte Gruppen und Panzer'];
const craft = { craft: 'Landungsboote', barge: 'Schwere Landungsboote', gunboat: 'Begleitboote' };
const vehicles = { tank: 'Kampfpanzer', gunship: 'Kampfhelikopter' };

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

// Reads the force of a mission as the briefing shows it: name and 1 to 3 points.
export function intel(mission) {
  const { force, bossName, boats, vehicles: arrivals = [], finale } = mission, total = Object.values(force.mix).reduce((a, b) => a + b, 0);
  const list = groups.map(([name, members]) => {
    const share = members.reduce((a, m) => a + (force.mix[m] || 0), 0) / total;
    return { name, share, level: share >= .5 ? 3 : share >= .22 ? 2 : share >= .08 ? 1 : 0 };
  }).filter(g => g.level);
  if (force.pack) list.push({ name: 'Dichte Gruppen', share: 1, level: 3 });
  for (const [kind, name] of Object.entries(vehicles)) {
    const n = arrivals.filter(a => a[0] === kind).length + Number(!!finale[kind]);
    if (n) list.push({ name, share: 1.5, level: n });
  }
  if (boats) {
    const kinds = [...boats.waves.flatMap(w => w[1]), ...finale.berths || []].map(entry => order(entry)[1]);
    for (const [kind, name] of Object.entries(craft)) {
      const share = kinds.filter(k => k === kind).length / kinds.length;
      if (share) list.push({ name, share: 1.8 + share / 9, level: share >= .5 ? 3 : share >= .25 ? 2 : 1 });
    }
  }
  if (bossName) list.push({ name: bossName, share: 2, level: 3 });
  return list.sort((a, b) => b.share - a.share).map(({ name, level }) => ({ name, level }));
}

// The troop that suits the largest part of this force, for the advice after a
// defeat: 0 ranger, 1 titan, 2 colossus.
export function answer({ force: { mix, pack } }) {
  if (pack) return 2;
  const armour = (mix.heavy || 0) + (mix.shield || 0);
  return armour >= (mix.light || 0) + (mix.runner || 0) ? 1 : 0;
}
