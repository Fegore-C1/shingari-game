// One ability per commander, in the order of the commanders in units.js. Each
// can be used once a round. Rules are in sim/skills.js, texts take their numbers
// from here. short: word on the button beside the picture of the commander. The values are measured,
// see docs/TAKTIK.md: node tools/balance.mjs 12 alert E 0 kommandanten
const percent = n => Math.round(Math.abs(n - 1) * 100) + ' %';

export const skills = [{
  name: 'Taktische Koordination', short: 'Angriff', seconds: 10,
  damage: 1.45,       // of the troops, supports stay as they are
  speed: 1.25,        // sideways and during an advance
  text: k => `+${percent(k.damage)} Schaden und +${percent(k.speed)} Tempo für ${k.seconds} Sekunden`,
  use: 'Vor einer großen Welle, oder wenn ein Boss sich öffnet.'
}, {
  name: 'Schutzformation', short: 'Schutz', seconds: 8,
  taken: .4,          // share of the damage that still arrives
  text: k => `${percent(k.taken)} weniger Schaden für ${k.seconds} Sekunden`,
  use: 'Wenn ihr einer Salve nicht mehr ausweichen könnt.'
}, {
  name: 'Aufklärungsdrohne', short: 'Drohne', seconds: 12,
  marked: 1.35,       // damage of every regular hit on a marked enemy
  delay: .4,          // until the drone is in place
  text: k => `Markierte Gegner nehmen ${k.seconds} Sekunden lang ${percent(k.marked)} mehr Schaden`,
  use: 'Je mehr Gegner im Feld stehen, desto besser. Deckung schützt sie weiter.'
}, {
  name: 'Abfangbefehl', short: 'Abfangen', seconds: 8,
  close: 1.8,         // damage of the troops to enemies right in front of them
  reach: 180,         // how far in front of the first row that is
  hold: .8,           // light enemies stop for this long, once per use
  text: k => `+${percent(k.close)} Schaden gegen nahe Gegner für ${k.seconds} Sekunden, leichte bleiben kurz stehen`,
  use: 'Wenn sie schon dicht vor euch stehen.'
}];
export const describe = leader => skills[leader].text(skills[leader]);
