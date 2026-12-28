// The introduction, called "Mission 00": a short action, explained over the radio.
// It stands beside the campaign. It has no number in missions.js, no stars and
// no score. The fields of "course" are those of a mission. What finishes a
// lesson is decided in sim/course.js under the same id.
export const course = {
  title: 'Einsatzbereitschaft',
  sector: 'Südlicher Kontrollpunkt',
  order: 'Sichere den Zugang, bis die Versorgungstransporte durch sind.',
  closing: 'Der Zugang ist gesichert',
  goal: 'course',
  limit: Infinity,
  map: 'art/maps/checkpoint.webp',
  point: [82, 74],   // on the mission table, before mission 01
  origin: 226, spawnY: 150, lane: 226, flankWidth: 96, waveInterval: 9,
  cover: [[188, 266, 306], [74, 128, 262], [326, 380, 262]],
  barriers: [0, 1, 2], posts: [[60, 236, 74], [390, 236, 74]],
  steel: 0x565d70,
  light: { key: '#ffcf9e', lift: .28, cast: [-.16, .12, .32], wet: .22 },
  strikes: { every: Infinity, moves: ['single'] },
  force: { mix: { light: 1 } },
  finale: { kind: 'none' },
  earn: [],
  // The road ends at the gate, so the squad advances within the picture.
  assault: { speed: 25, terrain: 800, checkpoints: [{ type: 'flag', at: 172, x: 225, radius: 130, hold: 2, label: 'Kontrollpunkt' }] }
};

// Settings of the round. The squad of the campaign stays as it is.
export const loan = Object.freeze({ course: true, level: null, leader: 0, kit: [3, 0], seed: 2027 });

// words: what the command centre says. more: small print below it. picture:
// drawing beside it. {skill} and {effect} stand for the chosen commander.
// tasks: line at the top while the lesson runs, one for each part. focus: what
// lights up during that part. help: replaces the first task after a while.
// missed: said after an attempt that did not work. opens: controls that can be
// used from here on. kit: the two supports on board. about: text of the picture
// in the training hall.
export const lessons = [{
  id: 'move', title: 'Bewegen', opens: [], kit: [3, 0],
  words: 'Zieh deine Formation nach links oder rechts. Deine Truppe feuert selbstständig.',
  more: 'Pause ist oben rechts. Dort kannst du jeden Schritt wiederholen.',
  tasks: ['Zieh die Truppe nach links oder rechts', 'Gut · deine Truppe feuert von selbst'], focus: ['field'],
  help: 'Finger aufs Feld legen und seitlich ziehen', praise: 'Die Straße ist frei'
}, {
  id: 'dodge', title: 'Ausweichen', opens: [], kit: [3, 0],
  words: 'Achtung, markierter Einschlag. Bring deine Truppe aus dem Bereich.',
  more: 'Die Fläche schließt sich von außen. Erst wenn sie zu ist, schlägt es ein.',
  tasks: ['Raus aus der roten Fläche', 'Gut · bleib draußen'], focus: ['field'],
  missed: 'Erwischt. Gleich kommt noch einer, zieh früher los', praise: 'Sauber ausgewichen'
}, {
  id: 'supply', title: 'Nachschub', opens: ['supply'], kit: [3, 0], picture: 'art/learn-supply.webp',
  words: 'Ruf Nachschub. Wähle, welche Einheiten du brauchst.',
  more: 'Zwei Flüge hast du in jedem Einsatz, dazwischen liegen 18 Sekunden.',
  tasks: ['Nachschub antippen', 'Ranger, Titanen oder Sani wählen', 'Der Transportheli kommt zu dir'], focus: ['supply', 'choice'],
  help: 'Tippe unten auf „Nachschub“', praise: 'Die Verstärkung ist da',
  about: 'Der Transportheli bringt 6 Ranger, 2 Titanen oder 1 Sani. Zwei Flüge je Einsatz, dazwischen 18 Sekunden.'
}, {
  id: 'heli', title: 'Kampfheli', opens: [2], kit: [2, 4], picture: 'art/learn-heli.webp',
  words: 'Unterstützung ist eingetroffen. Nutze sie gegen die Stellung.',
  more: 'Hinter ihren Schilden erreicht ihr die Schützen nicht. Der Kampfheli schon.',
  tasks: ['Kampfheli antippen', 'Er greift die Stellung von selbst an'], focus: ['heli'],
  help: 'Tippe unten auf „Kampfheli“', missed: 'Noch einmal, die Stellung steht noch', praise: 'Stellung ausgeschaltet',
  about: 'Greift 12 Sekunden lang von selbst an. Er trifft auch Schützen hinter ihren Schilden und andere Helikopter.'
}, {
  id: 'mortar', title: 'Mörser', opens: [4], kit: [2, 4], picture: 'art/learn-mortar.webp',
  words: 'Markiere den Zielbereich für die Unterstützung.',
  more: 'Beim Zielen läuft alles langsamer. Noch ein Tipp auf den Knopf bricht ab.',
  tasks: ['Mörser antippen', 'Tippe auf die Gruppe hinter der Deckung', 'Granate unterwegs'], focus: ['mortar'],
  help: 'Tippe unten auf „Mörser“, dann auf die Gruppe', missed: 'Daneben. Noch einmal, ziel auf die Gruppe', praise: 'Volltreffer',
  about: 'Knopf antippen, dann das Ziel. Oder vom Knopf aufs Feld ziehen und loslassen. Gut gegen Gruppen, Stellungen und Panzer.'
}, {
  id: 'medic', title: 'Sanitätstrupp', opens: [3], kit: [3, 0], picture: 'art/learn-medics.webp',
  words: 'Deine Truppe hat Schaden genommen. Ruf den Sanitätstrupp.',
  more: 'Der Balken unter jedem Soldaten zeigt seine Lebenspunkte, oben steht der Wert für alle.',
  tasks: ['Sanitäter antippen', 'Der Trupp kommt zu Fuß von hinten', 'Er versorgt zuerst die am schwersten Verletzten'], focus: ['medic'],
  help: 'Tippe unten auf „Sanitäter“', praise: 'Truppe versorgt',
  about: 'Drei Sanitäter kommen zu Fuß, folgen der Truppe 15 Sekunden lang und versorgen zuerst die am schwersten Verletzten. Konvoi und Sperre setzen sie auch instand. Sie können selbst getroffen werden, Gefallene holen sie nicht zurück.'
}, {
  id: 'skill', title: 'Kommandant', opens: ['skill'], kit: [3, 0],
  words: 'Jeder Kommandant hat eine eigene Fähigkeit, einmal je Einsatz. Setz deine ein.',
  more: '{skill}: {effect}.',
  tasks: ['Tippe unten auf das Bild deines Kommandanten', '{effect}'], focus: ['skill'],
  praise: 'Gut eingesetzt'
}, {
  id: 'overdrive', title: 'Overdrive', opens: [1], kit: [3, 0],
  words: 'Overdrive lässt alle acht Sekunden lang schneller feuern.',
  more: 'Er ist immer dabei und lädt sich in 45 Sekunden wieder auf.',
  tasks: ['Overdrive antippen', '+60 % Feuerrate · räum die Straße'], focus: ['overdrive'],
  help: 'Tippe unten auf „Overdrive“', praise: 'Die Straße ist frei'
}, {
  id: 'advance', title: 'Vorrücken', opens: ['march'], kit: [3, 0],
  words: 'Der Weg ist fast frei. Rücke zum Kontrollpunkt vor und halte dort.',
  more: 'Im Stand feuert die Truppe schneller als in Bewegung.',
  tasks: ['„Vor“ antippen', '„Halt“ hält an, im Stand feuert ihr schneller', 'Mit „Vor“ weiter zum Kontrollpunkt', 'Kontrollpunkt halten'], focus: ['march', 'march', 'march'],
  help: 'Tippe rechts unten auf „Vor“', praise: 'Kontrollpunkt gesichert'
}, {
  id: 'gun', title: 'Letzte Gruppe', opens: [0], kit: [3, 0], picture: 'art/learn-gun.webp',
  words: 'Noch eine letzte Gruppe. Das Geschütz verschafft uns Unterstützung.',
  more: 'Es steht 16 Sekunden dort, wo du es rufst.',
  tasks: ['Geschütz antippen', 'Letzte Gruppe · nutze alles, was bereit ist'], focus: ['gun'],
  help: 'Tippe unten auf „Geschütz“', praise: 'Der Zugang ist frei',
  drawing: 'Geschütz', about: 'Steht 16 Sekunden dort, wo du es rufst, und feuert von selbst. Stark gegen alles, was nah herankommt.'
}];

// The picture of the choice of troops belongs to the briefing.
export const pictures = {
  troops: 'art/learn-squad.webp',
  arrival: 'art/course-arrival.webp',
  corridor: 'art/course-corridor.webp'
};
