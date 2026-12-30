// The air defence mission: a gun of its own, seen from its cabin. It shares nothing
// with the rounds on the ground but the campaign around them. Every number is here,
// the rules are in sim/flak.js. Angles are degrees on a painted sky of 180 degrees,
// 0 is straight ahead. Made up for this game, nothing follows a real machine.
export const sky = Object.freeze({
  side: 90, low: -2, high: 37,          // how far the gun turns
  turn: [66, 44], ease: .14, stop: .045, // degrees per second across and up, seconds to full speed and to rest
  limit: 240                            // nobody plays longer, the base falls before
});
export const base = 100;                // state of the base

export const weapons = Object.freeze({
  // Fires while the button is held. heat: seconds until it is too hot, cool: seconds
  // back to cold, rest: pause that comes by itself.
  gun: { name: 'MG', rate: 12, damage: 4, spread: 1, heat: 4.6, cool: 3, rest: 2 },
  // Straight ahead, hits everything around the point.
  rocket: { name: 'Rakete', count: 8, damage: 95, blast: 5.5, flight: .55, pause: .4 },
  // Follows a target that was held near the sight for a moment.
  guided: { name: 'Lenkrakete', count: 3, damage: 170, reach: 13, lock: .45, flight: .8, pause: .7 }
});

// slow: speed of the sight over a target, pull: degrees per second towards it, near:
// from which distance, grace: a wider hit. Nobody loses damage or stars by help.
export const assists = Object.freeze([
  { name: 'Manuell', note: 'Du zielst ganz allein.', slow: 1, pull: 0, near: 0, grace: 0 },
  { name: 'Leicht', note: 'Das Fadenkreuz wird am Ziel ruhiger und folgt ihm ein wenig.', slow: .55, pull: 12, near: 7.5, grace: .7 },
  { name: 'Automatisch', note: 'Die Zielhilfe sucht den nächsten Gegner. Du feuerst und kannst jederzeit eingreifen.', slow: .8, pull: 58, near: 180, grace: 1.2 }
]);

// size: width in degrees right in front of the gun, tall: share of it. near: how
// close it comes, 1 is the horizon and 0 the gun. come: seconds until then. aims:
// seconds of warning before each attack, hurts: what it costs the base, visits:
// attacks before it leaves, wait: seconds between them.
export const enemies = Object.freeze({
  scout: { name: 'Aufklärungsdrohne', hp: 30, size: 19, tall: .39, near: .42, come: 4.2, aims: 2.6, hurts: 2, visits: 2, wait: 3, sway: [7, 3] },
  striker: { name: 'Angriffsdrohne', hp: 125, size: 30, tall: .4, near: .36, come: 6, aims: 3, hurts: 6, visits: 2, wait: 3.4, sway: [4, 1.6] },
  // Crosses the sky instead of staying. speed: degrees per second.
  jet: { name: 'Abfangjäger', hp: 54, size: 30, tall: .46, near: .42, speed: 25, aims: 1.7, hurts: 5, visits: 2, wait: 2.4 },
  boss: { name: 'Angriffsflugzeug', hp: 1000, size: 62, tall: .47, near: .3, come: 6.5, aims: 3.2, hurts: 7, wait: 5.2, sway: [16, 3.5] }
});
// Its three phases by the share of health that is left. stagger: damage during the
// warning that breaks off the attack, escort: seconds between two scouts.
export const phases = Object.freeze([
  { from: 1, wait: 5.2, stagger: 100, pace: 1 },
  { from: .66, wait: 4.4, stagger: 110, pace: 1.35, escort: 7.5 },
  { from: .3, wait: 3.6, stagger: 90, pace: 1.7 }
]);

// Three waves with a break in between. A contact is [second, kind, across, up]. For
// a jet "across" is the side it comes from.
export const pause = 4;
export const waves = Object.freeze([
  { call: 'Mehrere Kontakte im Anflug. Haltet die Basis einsatzbereit.', contacts: [
    [0, 'scout', -6, 15], [3, 'scout', 14, 20], [6.5, 'scout', -24, 13], [10, 'scout', 34, 17], [11.5, 'scout', 20, 25], [15, 'scout', -40, 18]
  ] },
  { call: 'Zweite Welle im Anflug.', contacts: [
    [0, 'striker', -30, 15], [3.5, 'jet', 1, 21], [8, 'scout', 40, 14], [9.5, 'scout', 52, 22], [13, 'jet', -1, 25], [16, 'striker', 26, 18], [20, 'jet', 1, 19]
  ] },
  { call: 'Dritte Welle. Ein schweres Flugzeug ist dabei.', contacts: [
    [0, 'scout', -18, 22], [1, 'scout', 8, 14], [3.5, 'jet', 1, 24], [6, 'striker', -44, 16], [13, 'boss', 0, 17]
  ] }
]);
export const calls = Object.freeze({
  won: 'Der Himmel ist frei. Der Versorgungsbetrieb kann weiterlaufen.',
  phases: ['Das Angriffsflugzeug ist da. Brecht seine Salven mit Treffern ab.', 'Es ruft Drohnen zu Hilfe.', 'Es brennt. Jetzt nicht nachlassen.'],
  broken: 'Salve abgebrochen', hit: 'Treffer auf die Basis', hot: 'MG kühlt ab', empty: 'Vorrat verbraucht', none: 'Kein Ziel erfasst'
});

// The exercise: one thing after the other, no clock, targets that never attack and
// new ammunition. ready: what has to happen, see sim/drill.js.
export const drill = Object.freeze({ title: 'Flugabwehr-Übung', sector: 'Luftstützpunkt', lessons: [
  { key: 'look', title: 'Umsehen', text: 'Schwenke mit dem Steuerkreuz weit nach links und weit nach rechts.', light: 'pad' },
  { key: 'gun', title: 'MG', text: 'Bring das Fadenkreuz auf die Drohne und halte MG gedrückt.', light: 'gun' },
  { key: 'heat', title: 'Abkühlen', text: 'Feuere weiter, bis die Anzeige voll ist. Danach kühlt das MG von selbst ab.', light: 'heat' },
  { key: 'rocket', title: 'Rakete', text: 'Einmal tippen, ein Schuss. Sie fliegt geradeaus und trifft alles rund um das Fadenkreuz.', light: 'rocket' },
  { key: 'guided', title: 'Lenkrakete', text: 'Halte das Ziel kurz in der Nähe des Fadenkreuzes, bis „erfasst“ erscheint. Dann findet sie es selbst.', light: 'guided' },
  { key: 'assist', title: 'Zielhilfe', text: 'Wie viel Hilfe möchtest du? Das lässt sich in der Formation jederzeit ändern.' },
  { key: 'wave', title: 'Abschluss', text: 'Drei leichte Ziele, alles ist erlaubt.' }
] });
