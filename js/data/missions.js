// Everything that belongs to one mission sits here, in one entry.
// The order is also the save slot order of fcProgress8: only append, never sort.
//
// Coordinates refer to the 450 x 800 playing field. Cover: [left, right, y].
// Posts: [x, y, elevation]. point: place on the table of the mission map in percent.
// light: mood of the painted map, figures take it on.
//   key: colour of the main light on heads and shoulders, lift: its strength
//   cast: where a head throws its shadow, in body heights (right, down), opacity
//   wet: share of the figure mirrored by a wet street
// strikes: announced mortar fire. every: pause in seconds, moves: patterns of
//   sim/strikes.js, the first one opens twice.
// force: mix with shares, pack: chance of a dense group, size: strength of a wave.
// stars: goals of the second and third star, see data/goals.js. earn: tasks for
//   another use of a support, see data/supports.js.
// finale: last phase, see sim/finale.js. vehicles: [kind, second], during an
//   advance [kind, distance]. novelty: enemy the briefing introduces.
// siege: boss from the first second, see sim/siege.js, look: how it is painted,
//   see view/bosses.js. limit: seconds, 90 unless given.
// atmosphere: weather layer. wash: what rotors stir up, dust unless given.

export const missions = [{
  title: 'Eiserne Schleuse', sector: 'Nordschleuse',
  brief: 'Halte die Schleuse 90 Sekunden lang, bis 12.000 Menschen in Sicherheit sind. Ziehe deine Truppe seitwärts. Sie schießt automatisch.',
  order: 'Halte 90 Sekunden. 12.000 Menschen müssen durch die Schleuse.',
  goal: 'rescue', target: 90, point: [53, 82],
  map: 'art/maps/map0.webp', route: 'dam', wash: 'mist', steel: 0x627080,
  light: { key: '#ffdba0', lift: .30, cast: [-.52, .17, .36], wet: 0 },
  origin: 275, spawnY: 213, lane: 278, flankWidth: 93, waveInterval: 1.4,
  cover: [[0, 186, 387], [393, 450, 339], [198, 294, 391], [308, 354, 317]],
  posts: [[84, 232, 82], [385, 345, 49], [72, 365, 61]],
  force: { mix: { light: 6, runner: 2, scout: 1 }, size: 1.7 },
  stars: [['saved', 11000], ['loss', 3]], earn: [['elite', 1]],
  finale: { kind: 'storm', lead: 14, hp: 300, text: 'Zum Schluss greift ein Sturmführer mit allen Reserven an.' }
}, {
  title: 'Grelle Gasse', sector: 'Neonviertel',
  brief: 'Die Busse stecken fest. Besiege 130 Gegner, um den Fluchtweg zu öffnen. Nach dem Sieg schließt sich Goro deiner Einheit an.',
  order: 'Besiege 130 Gegner und öffne den Fluchtweg.',
  goal: 'clear', target: 130, point: [24, 64],
  map: 'art/maps/map1.webp', atmosphere: 'rain', wash: 'mist', steel: 0x443c60,
  light: { key: '#c9a2ff', lift: .30, cast: [-.12, .10, .30], wet: .26 },
  origin: 203, spawnY: 173, lane: 203, flankWidth: 108, waveInterval: 1.365,
  cover: [[0, 33, 275], [338, 423, 229], [123, 181, 220], [245, 328, 314]],
  posts: [[380, 216, 65], [62, 278, 74], [382, 388, 52]],
  force: { mix: { light: 6, runner: 2, scout: 2 }, size: 2.0 },
  stars: [['time', 39], ['calls', 1]], earn: [['kills', 60]],
  finale: { kind: 'captain', lead: 12, hp: 280, text: 'Ein Anführer mit Leibwache deckt den Rückzug. Er muss fallen.' }
}, {
  title: 'Schwarzer Strom', sector: 'Umspannwerk',
  brief: 'Schalte je 25 Gegner aus, um eines von drei Relais zu aktivieren. Jeder Neustart löst einen EMP aus.',
  order: 'Je 25 Abschüsse starten ein Relais. Drei werden gebraucht.',
  goal: 'relays', target: 75, point: [49, 47],
  map: 'art/maps/map2.webp', atmosphere: 'cloud', steel: 0x465b56,
  light: { key: '#ffe9bd', lift: .24, cast: [-.34, .14, .30], wet: 0 },
  origin: 208, spawnY: 218, lane: 208, flankWidth: 76, waveInterval: 1.3299999999999998,
  cover: [[20, 116, 407], [266, 355, 449], [154, 235, 365], [235, 300, 314]],
  posts: [[78, 230, 90], [359, 284, 68], [54, 397, 55]],
  strikes: { every: 9, moves: ['single'] },
  force: { mix: { light: 4, shield: 3, heavy: 4, medic: 1 }, size: 1.5 },
  stars: [['loss', 2], ['calls', 1]], earn: [['relay', 2]],
  finale: { kind: 'boot', hold: 8, text: 'Das letzte Relais braucht 8 Sekunden zum Hochfahren.' }
}, {
  title: 'Letzte Karawane', sector: 'Güterbahnhof',
  brief: 'Bring den Sanitätskonvoi durch den Güterbahnhof. Hinter ihm seid ihr in Deckung, aber jeder Schuss auf euch trifft dann ihn. Der Sanitätstrupp setzt ihn instand.',
  order: 'Bring den Konvoi durch. Nutze ihn nicht zu lange als Deckung.',
  goal: 'convoy', target: 60, point: [76, 32],
  map: 'art/maps/map3.webp', steel: 0x855333,
  light: { key: '#ffc27a', lift: .32, cast: [-.24, .30, .38], wet: 0 },
  origin: 235, spawnY: 162, lane: 235, flankWidth: 105, waveInterval: 1.295,
  cover: [[0, 73, 472], [350, 409, 344], [121, 173, 318], [301, 341, 242]],
  posts: [[66, 257, 72], [376, 229, 84], [55, 394, 48]],
  strikes: { every: 8, moves: ['single'] },
  force: { mix: { light: 7, runner: 1, scout: 1 }, pack: .95, size: .95 },
  stars: [['convoy', 75], ['loss', 3]], earn: [['road', 1]],
  finale: { kind: 'ambush', share: .6, hold: 14, hp: 260, text: 'Auf halber Strecke liegt ein Hinterhalt. Der Konvoi steht, bis er geräumt ist.' }
}, {
  title: 'Stählerne Sperre', sector: 'Sperrwerk',
  brief: 'Eisen-Oni rollt auf die Sperre zu. Zerstöre ihn, bevor er durchbricht. Nach jeder Salve muss er kühlen, dann trifft jeder Schuss voll. Tippe Werfer oder Kanone an, um sie auszuschalten.',
  order: 'Zerstöre Eisen-Oni, bevor die Sperre fällt.',
  goal: 'boss', target: 7200, limit: 120, bossName: 'Eisen-Oni', look: 'oni', point: [44, 15],
  map: 'art/maps/siege.webp', atmosphere: 'rain', wash: 'mist', steel: 0x4c5162,
  light: { key: '#c9b8ff', lift: .30, cast: [-.12, .12, .32], wet: .26 },
  origin: 225, spawnY: 158, lane: 225, flankWidth: 118, waveInterval: 1.9,
  cover: [[58, 116, 366], [336, 394, 346], [74, 122, 262], [330, 376, 244]],
  barriers: [0, 1, 2, 3], posts: [[404, 236, 74], [40, 296, 78]],
  strikes: { every: 7, moves: ['single'] },
  force: { mix: { light: 4, heavy: 4, shield: 1, scout: 1 }, size: .6 },
  stars: [['gate', 60], ['kept', 70]], earn: [['module', 1]], novelty: 'oni',
  finale: { kind: 'boss', text: 'Unter Druck ruft er Geleitschutz und feuert schneller.' },
  siege: {
    style: 'roller', wide: 98, heart: 42, tall: 245, hull: 'den Rumpf',
    ward: { name: 'Sperre', lost: 'Sperre gefallen', advice: 'Schalte die Kanone aus und lass niemanden lange an der Sperre stehen. Der Sanitätstrupp setzt sie instand. Volle Feuerkraft lohnt sich, wenn die Kühlschlitze glühen.' },
    escort: [1.8, 2.3, 2.3],
    gate: 1000, from: 226, to: 482, start: 6, armour: .3,
    modules: {
      launcher: { name: 'Werfer', aimName: 'den Werfer', hp: 1300, at: [-55, -152] },
      cannon: { name: 'Kanone', aimName: 'die Kanone', hp: 950, at: [53, -146] }
    },
    spare: { salvo: ['single'], damage: 24 },
    phases: [
      { speed: 8, roll: 5, cool: 4.6, salvo: ['single', 'single'], damage: 30, shell: 85 },
      { speed: 8, roll: 4.4, cool: 4.4, salvo: ['pair', 'single'], damage: 32, shell: 100, text: 'Eisen-Oni ruft Geleitschutz', enter: [4, ['heavy', 'shield']] },
      { speed: 9.5, roll: 3.6, cool: 4, salvo: ['barrage'], damage: 34, shell: 0, text: 'Letzte Reserven · er wird schneller', enter: [5, ['heavy', 'light']] }
    ]
  }
}, {
  title: 'Weißer Pass', sector: 'Frostpass',
  brief: 'Begleite den Sanitätsbus über den Pass. Die Angreifer drängen dicht an dicht durch die enge Kurve. Rechts steht ein Hochgeschütz. Der Sanitätstrupp setzt den Bus instand.',
  order: 'Bring den Sanitätsbus über den Pass. Schütze ihn.',
  goal: 'convoy', target: 65, point: [20, 84],
  map: 'art/maps/map5.webp', route: 'pass', atmosphere: 'snow', wash: 'mist', steel: 0x526980,
  light: { key: '#cfeaff', lift: .30, cast: [-.30, .12, .26], wet: .08 },
  origin: 201, spawnY: 165, lane: 217, flankWidth: 96, waveInterval: 1.36,
  cover: [[94, 157, 386], [270, 351, 353], [126, 181, 250], [234, 284, 266]],
  barriers: [0, 3], posts: [[75, 201, 88], [366, 279, 65], [51, 374, 52]],
  strikes: { every: 8, moves: ['single', 'pair'] },
  force: { mix: { light: 7, runner: 1, medic: 1 }, pack: 1, size: 1.15 },
  stars: [['convoy', 75], ['loss', 2]], earn: [['tank', 1]], novelty: 'tank',
  finale: { kind: 'ambush', tank: true, share: .65, hold: 14, hp: 340, text: 'Hinter der Kurve wartet ein Hinterhalt mit einem Kampfpanzer.' }
}, {
  title: 'Tosende Mole', sector: 'Seebasis',
  brief: 'Öffne den Weg zum Rettungsschiff. Besiege 170 Gegner, die links und rechts um das Hafenbecken vorrücken.',
  order: 'Besiege 170 Gegner rund um das Hafenbecken.',
  goal: 'clear', target: 170, point: [64, 70],
  map: 'art/maps/map6.webp', route: 'ring', atmosphere: 'spray', wash: 'mist', steel: 0x43718a,
  light: { key: '#ffffff', lift: .26, cast: [-.40, .13, .32], wet: 0 },
  origin: 225, spawnY: 152, lane: 225, flankWidth: 110, waveInterval: 1.32,
  cover: [[104, 170, 389], [295, 357, 414], [82, 127, 247], [326, 368, 267]],
  barriers: [0, 1, 2, 3], posts: [[370, 186, 72], [52, 304, 70], [383, 371, 61]],
  strikes: { every: 7.5, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 6, runner: 2, scout: 2 }, size: 2.05 },
  stars: [['time', 44], ['calls', 1]], earn: [['kills', 85]], novelty: 'gunship',
  vehicles: [['gunship', 13]],
  finale: { kind: 'captain', lead: 14, hp: 400, text: 'Am Schiff wartet ein Anführer mit Leibwache.' }
}, {
  title: 'Gleißende Wolken', sector: 'Wolkenkai',
  brief: 'Starte vier Relais auf dem Wolkenkai neu. Je 25 Abschüsse aktivieren ein Relais und lösen einen EMP aus.',
  order: 'Je 25 Abschüsse starten ein Relais. Vier werden gebraucht.',
  goal: 'relays', target: 100, point: [80, 44],
  map: 'art/maps/map7.webp', atmosphere: 'cloud', wash: 'mist', steel: 0x675a79,
  light: { key: '#ffc9dd', lift: .30, cast: [-.26, .15, .28], wet: .14 },
  origin: 229, spawnY: 156, lane: 232, flankWidth: 102, waveInterval: 1.28,
  cover: [[144, 209, 396], [271, 347, 342], [109, 175, 248], [259, 313, 238]],
  barriers: [0, 3], posts: [[364, 219, 94], [67, 315, 83], [394, 410, 62]],
  strikes: { every: 7.5, moves: ['single', 'pair', 'barrage'] },
  force: { mix: { light: 3, shield: 3, heavy: 5, medic: 1 }, size: 1.6 },
  stars: [['loss', 3], ['posts', 2]], earn: [['relay', 2], ['tank', 1]],
  vehicles: [['tank', 14]],
  finale: { kind: 'boot', hold: 10, text: 'Das letzte Relais braucht 10 Sekunden zum Hochfahren.' }
}, {
  title: 'Roter Ahorn', sector: 'Ahornschrein',
  brief: 'Schütze 5.000 Menschen auf ihrem Weg durch das Tempeltor. Halte den Hof 75 Sekunden und beobachte die Steinmauern auf beiden Seiten.',
  order: 'Halte den Hof 75 Sekunden. 5.000 Menschen fliehen.',
  goal: 'rescue', target: 75, population: 5000, point: [30, 34],
  map: 'art/maps/map8.webp', atmosphere: 'leaves', steel: 0x6a4b41,
  light: { key: '#ffe4b8', lift: .26, cast: [-.36, .14, .30], wet: 0 },
  origin: 225, spawnY: 158, lane: 223, flankWidth: 88, waveInterval: 1.28,
  cover: [[109, 196, 379], [309, 372, 307], [101, 167, 234], [261, 343, 252]],
  barriers: [], posts: [[61, 260, 74], [378, 220, 91], [59, 399, 62]],
  strikes: { every: 7, moves: ['single', 'pair', 'pincer', 'barrage'] },
  force: { mix: { light: 7, runner: 1, medic: 1 }, pack: 1, size: .82 },
  stars: [['saved', 4700], ['loss', 4]], earn: [['elite', 1]],
  finale: { kind: 'storm', tank: true, lead: 15, hp: 480, text: 'Zum Schluss rollt ein Kampfpanzer mit allen Reserven auf das Tor zu.' }
}, {
  title: 'Glühender Kern', sector: 'Reaktorkern',
  brief: 'Kurogane marschiert auf die Energieversorgung zu. Sein Schild deckt nur eine Seite, triff ihn von der anderen. Lädt er sein Geschütz, bricht volles Feuer den Schuss ab. Sichere beide Kontrollpulte, dann rollen zwei Panzer an.',
  order: 'Zerstöre Kurogane, bevor die Energieversorgung ausfällt.',
  goal: 'boss', target: 18500, limit: 120, bossName: 'Kurogane', look: 'kuro', point: [55, 10],
  map: 'art/maps/core.webp', atmosphere: 'embers', steel: 0x563e3c,
  light: { key: '#ff9a4f', lift: .34, cast: [-.10, .30, .36], wet: .14 },
  origin: 225, spawnY: 164, lane: 225, flankWidth: 128, waveInterval: 1.9,
  cover: [[62, 120, 384], [330, 388, 364], [92, 140, 274], [310, 356, 258]],
  barriers: [0, 1, 2, 3], posts: [],
  strikes: { every: 7, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 3, runner: 1, heavy: 4, shield: 1 }, size: .7 },
  stars: [['power', 60], ['kept', 70]], earn: [['joint', 1]], novelty: 'kuro',
  finale: { kind: 'boss', gunship: true, text: 'Unter Druck ruft er einen Kampfhelikopter. Zuletzt fällt sein Schildarm, dafür wird er schneller.' },
  siege: {
    style: 'strider', wide: 92, heart: 118, tall: 262, hull: 'Kurogane',
    ward: { name: 'Energie', lost: 'Energie ausgefallen', advice: 'Brich seine Ladung mit vollem Feuer ab und triff ihn von der Seite, die der Schild nicht deckt. Der Sanitätstrupp setzt die Anlage instand.' },
    escort: [1.6, 2.1, 2.3],
    gate: 1000, from: 290, to: 484, start: 7, armour: .2,
    guard: { margin: 22, turn: .8 },
    control: { at: [86, 364], hold: 3.5, reach: 52, tank: { hp: 300, power: 44, pause: 2, blast: 40 } },
    modules: {
      joint: { name: 'Gelenk', aimName: 'das Schildgelenk', hp: 900, at: [62, -200], sealed: 1 }
    },
    phases: [
      { steps: 4, pace: 1.2, stride: 7.5, react: 2.6, salvo: ['single', 'single'], damage: 32, charge: 4.2, strain: 900, shell: 120 },
      { steps: 4, pace: 1.1, stride: 7.5, react: 1.7, salvo: ['pair', 'single'], damage: 34, charge: 4, strain: 950, shell: 135, text: 'Panzerung bricht · Schildgelenk liegt frei', enter: [4, ['heavy', 'shield']], gunship: true },
      { steps: 3, pace: .9, stride: 9.5, react: 9, salvo: ['barrage', 'single'], damage: 36, charge: 3.4, strain: 950, shell: 150, text: 'Der Schildarm fällt · er wird schneller', enter: [5, ['runner', 'light']] }
    ]
  }
}, {
  title: 'Silberne Schwinge', sector: 'Bergflugplatz',
  brief: 'Öffne den Weg für den Rettungsheli. Umgehe zwei Sperren, zerstöre die Flugabwehr und halte den Landeplatz bis zur Landung.',
  order: 'Brich durch und halte den Landeplatz bis zur Landung.',
  goal: 'extract', target: 1320, point: [30, 70],
  map: 'art/maps/map10.webp', steel: 0x517078,
  light: { key: '#ffd394', lift: .30, cast: [-.42, .16, .34], wet: 0 },
  origin: 224, spawnY: 165, lane: 225, flankWidth: 75, waveInterval: 1.21,
  cover: [[72,232,355],[220,378,-88],[76,154,245],[294,373,117],[273,380,-421],[83,168,-260]],
  barriers: [0,1,2,3,4,5], posts: [[100,190,58],[349,-305,68]],
  strikes: { every: 9, moves: ['half'] },
  force: { mix: { light: 3, heavy: 4, shield: 2 }, size: 0.62 },
  stars: [['loss', 3], ['time', 54]], earn: [['battery', 1]],
  vehicles: [['tank', 480]],
  finale: { kind: 'landing', gunship: true, text: 'Halte den Landeplatz gegen Bodentruppen und einen Kampfhelikopter.' },
  assault: {speed:37,terrain:1800,checkpoints:[
      {type:'gap', at:259, x:306, radius:54, label:'Rechts vorbei'},
      {type:'battery', at:336, post:0, label:'Flugabwehr 1'},
      {type:'gap', at:702, x:143, radius:54, label:'Links vorbei'},
      {type:'battery', at:832, post:1, label:'Flugabwehr 2'},
      {type:'landing', at:1320, x:225, radius:66, hold:8, label:'Landeplatz'}]}
}, {
  title: 'Brennender Hafen', sector: 'Containerhafen',
  brief: 'Besetze Funkposten A links und B rechts für zusätzliche Unterstützung. Halte die Hafenflagge zehn Sekunden gegen den Gegenangriff.',
  order: 'Besetze zwei Funkposten. Halte dann die Hafenflagge.',
  goal: 'capture', target: 1350, point: [68, 28],
  map: 'art/maps/map11.webp', steel: 0x3e6475,
  light: { key: '#ffc987', lift: .28, cast: [-.24, .13, .30], wet: .12 },
  origin: 221, spawnY: 173, lane: 226, flankWidth: 87, waveInterval: 1.28,
  cover: [[305,389,391],[66,143,-72],[75,142,226],[296,360,262],[294,372,-277],[68,129,-482]],
  barriers: [0,1,2,3,4,5], posts: [[367,140,58],[81,-300,66],[370,-558,59]],
  strikes: { every: 8, moves: ['half'] },
  force: { mix: { light: 8, runner: 1, scout: 1 }, pack: 1, size: .92 },
  stars: [['loss', 4], ['posts', 3]], earn: [['radio', 1], ['radio', 2]],
  vehicles: [['gunship', 560]],
  finale: { kind: 'flag', tank: true, hp: 520, text: 'Der Hafenkommandant führt den Gegenangriff im Kampfpanzer.' },
  assault: {speed:40,terrain:1800,checkpoints:[
      {type:'radio', at:326, x:140, radius:49, hold:4, label:'Funkposten A'},
      {type:'radio', at:773, x:310, radius:49, hold:4, label:'Funkposten B'},
      {type:'flag', at:1350, x:225, radius:72, hold:10, label:'Hafenflagge'}]}
}];

export const chapters = [
  { name: 'Hafenstadt', from: 0, to: 5 },
  { name: 'Außenring', from: 5, to: 10 },
  { name: 'Angriff', from: 10, to: 12 }
];
export const chapterOf = level => chapters.find(c => level < c.to);
export const chapterStart = level => chapterOf(level).from;

export const kinds = { extract: 'Evakuierung', capture: 'Eroberung', rescue: 'Verteidigung', clear: 'Säuberung', convoy: 'Eskorte', boss: 'Bosskampf', relays: 'Relais sichern' };

export const unlockIndex = stars => {
  const first = stars.indexOf(0);
  return first < 0 ? missions.length - 1 : first;
};
// Later missions can be tried early, without a score.
export const practiceMap = (level, limit) => level >= 5 && level > limit;
