// Everything that belongs to one mission sits here, in one entry.
// The order is the campaign, region by region as in data/world.js, and the place in
// the saved game: append only. One that comes in between has to move what was won
// behind it, see "upgraded" in save/progress.js.
//
// Coordinates refer to the 450 x 800 playing field. Cover: [left, right, y].
// Posts: [x, y, elevation]. light: mood of the painted map, figures take it on.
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
// ward: the barrier that must not fall, see sim/gate.js, and the words for it.
// boats: landing craft instead of attackers on foot, see sim/boats.js. edge: where
//   the water ends, berths: places at the quay, waves: [second, boats].
// assets: things on the quay that must be kept, see sim/assets.js.
// flak: the mission is played at the gun of the air defence, on a screen of its own.
// atmosphere: weather layer. wash: what rotors stir up, dust unless given.

export const missions = [{
  title: 'Eiserne Schleuse', sector: 'Nordschleuse',
  brief: 'Hinter dir verlassen Menschen über die Schleuse die Stadt. Halte den Weg 90 Sekunden lang. Er ist versperrt, solange Gegner direkt vor deiner Truppe stehen. Ziehe die Truppe seitwärts, sie schießt automatisch.',
  order: 'Halte den Weg über die Schleuse 90 Sekunden lang frei.',
  goal: 'rescue', target: 90,
  map: 'art/maps/map0.webp', route: 'dam', wash: 'mist', steel: 0x627080,
  light: { key: '#ffdba0', lift: .30, cast: [-.52, .17, .36], wet: 0 },
  origin: 275, spawnY: 213, lane: 278, flankWidth: 93, waveInterval: 1.4,
  cover: [[0, 186, 387], [393, 450, 339], [198, 294, 391], [308, 354, 317]],
  posts: [[84, 232, 82], [385, 345, 49], [72, 365, 61]],
  force: { mix: { light: 6, runner: 2, scout: 1 }, size: 1.3 },
  stars: [['flow', 8], ['loss', 3]], earn: [['elite', 1]],
  finale: { kind: 'storm', lead: 14, hp: 300, text: 'Zum Schluss greift ein Sturmführer mit allen Reserven an.' }
}, {
  title: 'Weißer Pass', sector: 'Frostpass',
  brief: 'Die Bergrettung trägt achtzehn Verletzte über den Pass. Halte die Sperre in der Kurve. Die Angreifer drängen dicht an dicht heran, rechts steht ein Hochgeschütz. Der Sanitätstrupp setzt die Sperre instand.',
  order: 'Halte die Sperre, bis alle Verletzten über den Pass sind.',
  goal: 'hold', target: 65,
  ward: { name: 'Sperre', hp: 260, lost: 'Sperre gefallen', cause: 'Die Sperre am Pass ist gefallen', advice: 'Wer an der Sperre steht, schlägt auf sie ein. Räum dichte Gruppen schon vorher ab, der Colossus hilft dabei. Der Sanitätstrupp setzt sie instand.' },
  map: 'art/maps/map5.webp', route: 'pass', atmosphere: 'snow', wash: 'mist', steel: 0x526980,
  light: { key: '#cfeaff', lift: .30, cast: [-.30, .12, .26], wet: .08 },
  origin: 201, spawnY: 165, lane: 217, flankWidth: 96, waveInterval: 1.45,
  cover: [[94, 157, 386], [270, 351, 353], [126, 181, 250], [234, 284, 266]],
  barriers: [0, 3], posts: [[75, 201, 88], [366, 279, 65], [51, 374, 52]],
  strikes: { every: 10, moves: ['single'] },
  force: { mix: { light: 7, runner: 1, medic: 1 }, pack: .85, size: .55 },
  stars: [['gate', 90], ['loss', 2]], earn: [['tank', 1]], novelty: 'tank',
  finale: { kind: 'ambush', tank: true, share: .65, hold: 14, hp: 240, stop: 'die Träger warten', go: 'die Träger gehen weiter', text: 'Zum Schluss greift ein Kampfpanzer mit Geleit an. So lange müssen die Träger warten.' }
}, {
  title: 'Roter Ahorn', sector: 'Ahornschrein',
  brief: 'Hinter dir verlassen Menschen den Schrein durch das Tempeltor. Halte den Weg 75 Sekunden lang und beobachte die Steinmauern auf beiden Seiten.',
  order: 'Halte den Weg durch das Tempeltor 75 Sekunden lang frei.',
  goal: 'rescue', target: 75,
  map: 'art/maps/map8.webp', atmosphere: 'leaves', steel: 0x6a4b41,
  light: { key: '#ffe4b8', lift: .26, cast: [-.36, .14, .30], wet: 0 },
  origin: 225, spawnY: 158, lane: 223, flankWidth: 88, waveInterval: 1.4,
  cover: [[109, 196, 379], [309, 372, 307], [101, 167, 234], [261, 343, 252]],
  barriers: [], posts: [[61, 260, 74], [378, 220, 91], [59, 399, 62]],
  strikes: { every: 9, moves: ['single', 'pair'] },
  force: { mix: { light: 7, runner: 1, medic: 1 }, pack: .85, size: .48 },
  stars: [['flow', 5], ['loss', 4]], earn: [['elite', 1]],
  finale: { kind: 'storm', tank: true, lead: 15, hp: 320, text: 'Zum Schluss rollt ein Kampfpanzer mit allen Reserven auf das Tor zu.' }
}, {
  title: 'Grelle Gasse', sector: 'Neonviertel',
  brief: 'Im Neonviertel sitzen Menschen fest. Besiege 210 Gegner, um den Fluchtweg zu öffnen. Nach dem Sieg schließt sich Tamotsu deiner Einheit an.',
  order: 'Besiege 210 Gegner und öffne den Fluchtweg.',
  goal: 'clear', target: 210,
  map: 'art/maps/map1.webp', atmosphere: 'rain', wash: 'mist', steel: 0x443c60,
  light: { key: '#c9a2ff', lift: .30, cast: [-.12, .10, .30], wet: .26 },
  origin: 203, spawnY: 173, lane: 203, flankWidth: 108, waveInterval: 1.365,
  cover: [[0, 33, 275], [338, 423, 229], [123, 181, 220], [245, 328, 314]],
  posts: [[380, 216, 65], [62, 278, 74], [382, 388, 52]],
  force: { mix: { light: 6, runner: 5, scout: 3 }, size: 2.45 },
  stars: [['time', 52], ['calls', 1]], earn: [['kills', 60]],
  finale: { kind: 'captain', lead: 12, hp: 280, text: 'Ein Anführer mit Leibwache deckt den Rückzug. Er muss fallen.' }
}, {
  title: 'Stählerne Sperre', sector: 'Sperrwerk',
  brief: 'Eisen-Oni rollt auf die Sperre zu. Zerstöre ihn, bevor er durchbricht. Nach jeder Salve muss er kühlen, dann trifft jeder Schuss voll. Tippe Werfer oder Kanone an, um sie auszuschalten.',
  order: 'Zerstöre Eisen-Oni, bevor die Sperre fällt.',
  goal: 'boss', target: 7000, limit: 120, bossName: 'Eisen-Oni', look: 'oni',
  ward: { name: 'Sperre', hp: 1000, lost: 'Sperre gefallen', cause: 'Eisen-Oni ist durchgebrochen', advice: 'Schalte die Kanone aus und lass niemanden lange an der Sperre stehen. Der Sanitätstrupp setzt sie instand. Volle Feuerkraft lohnt sich, wenn die Kühlschlitze glühen.' },
  map: 'art/maps/siege.webp', atmosphere: 'rain', wash: 'mist', steel: 0x4c5162,
  light: { key: '#c9b8ff', lift: .30, cast: [-.12, .12, .32], wet: .26 },
  origin: 225, spawnY: 158, lane: 225, flankWidth: 118, waveInterval: 1.9,
  cover: [[58, 116, 366], [336, 394, 346], [74, 122, 262], [330, 376, 244]],
  barriers: [0, 1, 2, 3], posts: [[404, 236, 74], [40, 296, 78]],
  strikes: { every: 7, moves: ['single'] },
  force: { mix: { light: 4, heavy: 4, shield: 1, scout: 1 }, size: .68 },
  stars: [['gate', 75], ['kept', 85]], earn: [['module', 1]], novelty: 'oni',
  finale: { kind: 'boss', text: 'Unter Druck ruft er Geleitschutz und feuert schneller.' },
  siege: {
    style: 'roller', wide: 98, heart: 42, tall: 245, hull: 'den Rumpf',
    escort: [1.8, 2.3, 2.3],
    from: 226, to: 482, start: 6, armour: .3,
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
  title: 'Tosende Mole', sector: 'Seebasis',
  brief: 'Öffne den Weg zum Rettungsschiff. Besiege 170 Gegner, die links und rechts um das Hafenbecken vorrücken.',
  order: 'Besiege 170 Gegner rund um das Hafenbecken.',
  goal: 'clear', target: 170,
  map: 'art/maps/map6.webp', route: 'ring', atmosphere: 'spray', wash: 'mist', steel: 0x43718a,
  light: { key: '#ffffff', lift: .26, cast: [-.40, .13, .32], wet: 0 },
  origin: 225, spawnY: 152, lane: 225, flankWidth: 110, waveInterval: 1.32,
  cover: [[104, 170, 389], [295, 357, 414], [82, 127, 247], [326, 368, 267]],
  barriers: [0, 1, 2, 3], posts: [[370, 186, 72], [52, 304, 70], [383, 371, 61]],
  strikes: { every: 9, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 6, runner: 4, scout: 3 }, size: 2.25 },
  stars: [['time', 50], ['calls', 1]], earn: [['kills', 85]], novelty: 'gunship',
  vehicles: [['gunship', 13]],
  finale: { kind: 'captain', lead: 14, hp: 400, text: 'Am Schiff wartet ein Anführer mit Leibwache.' }
}, {
  title: 'Gleißende Wolken', sector: 'Wolkenkai',
  brief: 'Starte vier Relais auf dem Wolkenkai neu. Je 25 Abschüsse aktivieren ein Relais und lösen einen EMP aus.',
  order: 'Je 25 Abschüsse starten ein Relais. Vier werden gebraucht.',
  goal: 'relays', target: 100,
  map: 'art/maps/map7.webp', atmosphere: 'cloud', wash: 'mist', steel: 0x675a79,
  light: { key: '#ffc9dd', lift: .30, cast: [-.26, .15, .28], wet: .14 },
  origin: 229, spawnY: 156, lane: 232, flankWidth: 102, waveInterval: 1,
  cover: [[144, 209, 396], [271, 347, 342], [109, 175, 248], [259, 313, 238]],
  barriers: [0, 3], posts: [[364, 219, 94], [67, 315, 83], [394, 410, 62]],
  strikes: { every: 12, moves: ['single', 'pair'] },
  force: { mix: { shield: 5, heavy: 10 }, size: 3 },
  stars: [['time', 36], ['kept', 75]], earn: [['relay', 2], ['kills', 90]],
  vehicles: [['gunship', 12], ['gunship', 30]],
  finale: { kind: 'boot', hold: 10, text: 'Das letzte Relais braucht 10 Sekunden zum Hochfahren.' }
}, {
  title: 'Schwarzer Strom', sector: 'Umspannwerk',
  brief: 'Schalte je 25 Gegner aus, um eines von fünf Relais zu aktivieren. Jeder Neustart löst einen EMP aus.',
  order: 'Je 25 Abschüsse starten ein Relais. Fünf werden gebraucht.',
  goal: 'relays', target: 125,
  map: 'art/maps/map2.webp', atmosphere: 'cloud', steel: 0x465b56,
  light: { key: '#ffe9bd', lift: .24, cast: [-.34, .14, .30], wet: 0 },
  origin: 208, spawnY: 218, lane: 208, flankWidth: 76, waveInterval: 1.3299999999999998,
  cover: [[20, 116, 407], [266, 355, 449], [154, 235, 365], [235, 300, 314]],
  posts: [[78, 230, 90], [359, 284, 68], [54, 397, 55]],
  strikes: { every: 6, moves: ['pair', 'barrage'] },
  force: { mix: { shield: 7, heavy: 8, medic: 1 }, size: 2.3 },
  stars: [['loss', 1], ['calls', 1]], earn: [['relay', 2]],
  vehicles: [['gunship', 20]],
  finale: { kind: 'boot', hold: 14, text: 'Das letzte Relais braucht 14 Sekunden zum Hochfahren.' }
}, {
  title: 'Letzte Karawane', sector: 'Güterbahnhof',
  brief: 'Die Menschen aus dem Krankenhaus gehen zu Fuß durch den Güterbahnhof. Halte den Weg vor deiner Truppe frei. Steht dort ein Gegner, müssen alle warten.',
  order: 'Halte den Weg frei, bis die ganze Karawane durch ist.',
  goal: 'passage', target: 60,
  map: 'art/maps/map3.webp', steel: 0x855333,
  light: { key: '#ffc27a', lift: .32, cast: [-.24, .30, .38], wet: 0 },
  origin: 235, spawnY: 162, lane: 235, flankWidth: 105, waveInterval: 1.295,
  cover: [[0, 73, 472], [350, 409, 344], [121, 173, 318], [301, 341, 242]],
  posts: [[66, 257, 72], [376, 229, 84], [55, 394, 48]],
  strikes: { every: 8, moves: ['single'] },
  force: { mix: { light: 7, runner: 1, scout: 1 }, pack: .95, size: 1.15 },
  stars: [['flow', 12], ['kept', 70]], earn: [['road', 1]],
  finale: { kind: 'ambush', share: .6, hold: 14, hp: 260, stop: 'alle warten', go: 'es geht weiter', text: 'Nach gut der Hälfte sperrt ein Hinterhalt den Weg. Alle warten, bis er geräumt ist.' }
}, {
  title: 'Glühender Kern', sector: 'Reaktorkern',
  brief: 'Kurogane marschiert auf die Energieversorgung zu. Sein Schild deckt nur eine Seite, triff ihn von der anderen. Lädt er sein Geschütz, bricht volles Feuer den Schuss ab. Sichere beide Kontrollpulte, dann rollen zwei Panzer an.',
  order: 'Zerstöre Kurogane, bevor die Energieversorgung ausfällt.',
  goal: 'boss', target: 22100, limit: 120, bossName: 'Kurogane', look: 'kuro',
  ward: { name: 'Energie', hp: 1000, lost: 'Energie ausgefallen', cause: 'Kurogane ist durchgebrochen', advice: 'Brich seine Ladung mit vollem Feuer ab und triff ihn von der Seite, die der Schild nicht deckt. Der Sanitätstrupp setzt die Anlage instand.' },
  map: 'art/maps/core.webp', atmosphere: 'embers', steel: 0x563e3c,
  light: { key: '#ff9a4f', lift: .34, cast: [-.10, .30, .36], wet: .14 },
  origin: 225, spawnY: 164, lane: 225, flankWidth: 128, waveInterval: 1.9,
  cover: [[62, 120, 384], [330, 388, 364], [92, 140, 274], [310, 356, 258]],
  barriers: [0, 1, 2, 3], posts: [],
  strikes: { every: 7, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 6, runner: 2, heavy: 3 }, size: .94 },
  stars: [['power', 45], ['kept', 80]], earn: [['joint', 1]], novelty: 'kuro',
  finale: { kind: 'boss', gunship: true, text: 'Unter Druck ruft er einen Kampfhelikopter. Zuletzt fällt sein Schildarm, dafür wird er schneller.' },
  siege: {
    style: 'strider', wide: 92, heart: 118, tall: 262, hull: 'Kurogane',
    escort: [1.6, 2.1, 2.3],
    from: 290, to: 484, start: 7, armour: .2,
    guard: { margin: 22, turn: .8 },
    control: { at: [86, 364], hold: 3.5, reach: 52, tank: { hp: 300, power: 44, pause: 2, blast: 40 } },
    modules: {
      joint: { name: 'Gelenk', aimName: 'das Schildgelenk', hp: 900, at: [62, -200], sealed: 1 }
    },
    phases: [
      { steps: 4, pace: 1.2, stride: 7.5, react: 2.6, salvo: ['pair', 'single'], damage: 42, charge: 4.2, strain: 1550, shell: 120 },
      { steps: 4, pace: 1.1, stride: 7.5, react: 1.7, salvo: ['pair', 'barrage'], damage: 46, charge: 4, strain: 1700, shell: 135, text: 'Panzerung bricht · Schildgelenk liegt frei', enter: [4, ['heavy', 'shield']], gunship: true },
      { steps: 3, pace: .9, stride: 9.5, react: 9, salvo: ['barrage', 'single'], damage: 50, charge: 3.4, strain: 1700, shell: 150, text: 'Der Schildarm fällt · er wird schneller', enter: [5, ['runner', 'light']] }
    ]
  }
}, {
  title: 'Silberne Schwinge', sector: 'Luftstützpunkt',
  brief: 'Öffne den Weg für den Rettungsheli. Umgehe zwei Sperren, zerstöre die Flugabwehr und halte den Landeplatz bis zur Landung.',
  order: 'Brich durch und halte den Landeplatz bis zur Landung.',
  goal: 'extract', target: 1320,
  map: 'art/maps/map10.webp', steel: 0x517078,
  light: { key: '#ffd394', lift: .30, cast: [-.42, .16, .34], wet: 0 },
  origin: 224, spawnY: 165, lane: 225, flankWidth: 75, waveInterval: 1.21,
  cover: [[72,232,355],[220,378,-88],[76,154,245],[294,373,117],[273,380,-421],[83,168,-260]],
  barriers: [0,1,2,3,4,5], posts: [[100,190,58],[349,-305,68]],
  strikes: { every: 8, moves: ['half'] },
  force: { mix: { light: 4, heavy: 5, shield: 1 }, size: .7 },
  stars: [['loss', 2], ['time', 48]], earn: [['battery', 1]],
  vehicles: [['tank', 480]],
  finale: { kind: 'landing', gunship: true, text: 'Halte den Landeplatz gegen Bodentruppen und einen Kampfhelikopter.' },
  assault: {speed:37,terrain:1800,checkpoints:[
      {type:'gap', at:259, x:306, radius:54, label:'Rechts vorbei'},
      {type:'battery', at:336, post:0, label:'Flugabwehr 1'},
      {type:'gap', at:702, x:143, radius:54, label:'Links vorbei'},
      {type:'battery', at:832, post:1, label:'Flugabwehr 2'},
      {type:'landing', at:1320, x:225, radius:66, hold:8, label:'Landeplatz'}]}
}, {
  // No round on the ground: everything about it is in data/flak.js.
  title: 'Gesperrter Himmel', sector: 'Luftstützpunkt', flak: true,
  brief: 'Anfliegende Maschinen bedrohen den Stützpunkt. Halte ihn mit dem Flugabwehrgeschütz einsatzbereit, bis das schwere Angriffsflugzeug abgeschossen ist.',
  order: 'Verteidige den Stützpunkt mit dem Flugabwehrgeschütz gegen drei Angriffswellen.',
  goal: 'air', map: 'art/flak/sky.webp',
  stars: [['base', 75], ['escaped', 2]], earn: []
}, {
  title: 'Brennender Hafen', sector: 'Containerhafen',
  brief: 'Besetze Funkposten A links und B rechts für zusätzliche Unterstützung. Halte die Hafenflagge zehn Sekunden gegen den Gegenangriff.',
  order: 'Besetze zwei Funkposten. Halte dann die Hafenflagge.',
  goal: 'capture', target: 1350,
  map: 'art/maps/map11.webp', steel: 0x3e6475,
  light: { key: '#ffc987', lift: .28, cast: [-.24, .13, .30], wet: .12 },
  origin: 221, spawnY: 173, lane: 226, flankWidth: 87, waveInterval: 1.28,
  cover: [[305,389,391],[66,143,-72],[75,142,226],[296,360,262],[294,372,-277],[68,129,-482]],
  barriers: [0,1,2,3,4,5], posts: [[367,140,58],[81,-300,66],[370,-558,59]],
  strikes: { every: 8, moves: ['half'] },
  force: { mix: { light: 5, runner: 6, scout: 3 }, pack: .3, size: 1.5 },
  stars: [['loss', 9], ['time', 68]], earn: [['radio', 1], ['radio', 2]],
  vehicles: [['gunship', 440], ['gunship', 640]],
  finale: { kind: 'flag', tank: true, hp: 460, text: 'Der Hafenkommandant führt den Gegenangriff im Kampfpanzer.' },
  assault: {speed:40,terrain:1800,checkpoints:[
      {type:'radio', at:326, x:140, radius:49, hold:4, label:'Funkposten A'},
      {type:'radio', at:773, x:310, radius:49, hold:4, label:'Funkposten B'},
      {type:'flag', at:1350, x:225, radius:72, hold:10, label:'Hafenflagge'}]}
}, {
  title: 'Erster Anlauf', sector: 'Südkai',
  brief: 'Landungsboote laufen den Südkai an. Versenke sie, bevor die Rampe fällt, dann kommt niemand an Land. Tippe ein Boot an, und die Truppe feuert zuerst darauf.',
  order: 'Halte den Kai 70 Sekunden, bis die letzten Fähren ablegen.',
  goal: 'shore', target: 70,
  map: 'art/maps/quay.webp', atmosphere: 'sea', wash: 'mist', steel: 0x56666f,
  light: { key: '#ffd9a2', lift: .28, cast: [-.30, .14, .32], wet: .18 },
  origin: 225, spawnY: 150, lane: 225, flankWidth: 100, waveInterval: 9,
  cover: [[114, 168, 456], [282, 336, 456]],
  barriers: [0, 1], posts: [],
  strikes: { every: 5, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 3, runner: 4, shield: 1 } },
  boats: { edge: 395, berths: [[97], [185], [268], [354]], vest: 1.56, waves: [[1, [1]], [7, [2]], [13, [0, 3]], [20, [1]], [26, [2]], [33, [0]]], marches: [[12, -1, ['runner', 'light', 'runner', 'light']], [26, 1, ['runner', 'light', 'runner', 'light']], [40, -1, ['runner', 'runner', 'shield', 'light']], [52, 1, ['runner', 'runner', 'light', 'light']]] },
  stars: [['boats', 8], ['kept', 80]], earn: [['boats', 3]], novelty: 'craft',
  finale: { kind: 'armada', lead: 24, hp: 420, berths: [1, 2, 3], text: 'Zum Schluss laufen drei Boote zugleich ein. In einem sitzt ein Anführer.' }
}, {
  title: 'Eiserne Wasserlinie', sector: 'Hafenschleuse',
  brief: 'Zwei Aggregate halten das Schleusentor offen, eines links, eines rechts. Schwere Landungsboote laufen beide Buchten an. Wer an Land kommt, geht auf die Aggregate los. Der Sanitätstrupp setzt sie instand.',
  order: 'Schütze die Aggregate 80 Sekunden lang.',
  goal: 'works', target: 80, limit: 100,
  ward: { lost: 'Schleuse geschlossen', cause: 'Beide Aggregate sind ausgefallen', advice: 'Zieh dorthin, wo gerade jemand landet, und tippe schwere Boote früh an. Gegner an einem Aggregat hören erst auf, wenn sie fallen. Der Sanitätstrupp setzt es instand.' },
  map: 'art/maps/lock.webp', atmosphere: 'sea', wash: 'mist', steel: 0x55637a,
  light: { key: '#ffc98a', lift: .30, cast: [-.12, .14, .34], wet: .26 },
  origin: 225, spawnY: 150, lane: 225, flankWidth: 100, waveInterval: 9,
  cover: [[136, 190, 474], [260, 314, 474]],
  barriers: [0, 1], posts: [],
  strikes: { every: 8, moves: ['single', 'pair'] },
  force: { mix: { heavy: 4, shield: 3, light: 2, runner: 2, medic: 1 } },
  boats: { edge: 400, berths: [[95, 114, 428, 416], [178, 174], [272, 276], [354, 336, 428, 416]], raid: .5, vest: 1.24, waves: [[1, [0]], [6, [[3, 'barge']]], [18, [1]], [24, [[0, 'barge']]], [32, [2, 3]], [44, [1]]], marches: [[20, -1, ['heavy', 'shield']], [40, 1, ['heavy', 'shield']]] },
  assets: [{ kind: 'pump', name: 'Aggregat', x: 74, y: 512, half: 24, hp: 1150 }, { kind: 'pump', name: 'Aggregat', x: 376, y: 512, half: 24, hp: 1150 }],
  stars: [['units', 2], ['works', 75]], earn: [['barge', 1]], novelty: 'barge',
  finale: { kind: 'armada', at: 54, hp: 520, berths: [2, [0, 'barge'], [3, 'barge']], text: 'Zum Schluss kommen zwei schwere Boote zugleich, eines in jeder Bucht.' }
}, {
  title: 'Letzte Fähre', sector: 'Rettungsterminal',
  brief: 'Am Terminal warten viele auf die letzte Fähre. Halte die Rampe frei: Steht dort ein Gegner, kommt niemand an Bord. Boote landen links, Trupps laufen am Kai entlang auf die Fähre zu.',
  order: 'Halte die Rampe frei, bis alle an Bord sind.',
  goal: 'ferry', target: 66, limit: 100,
  ward: { lost: 'Fähre verloren', cause: 'Die Fähre ist manövrierunfähig', advice: 'Stell die Truppe zwischen die Boote und die Rampe. Wer an der Fähre steht, beschädigt sie und hält alle auf. Der Sanitätstrupp setzt sie instand.' },
  map: 'art/maps/terminal.webp', atmosphere: 'sea', wash: 'mist', steel: 0x6a6570,
  light: { key: '#ffc48e', lift: .32, cast: [-.34, .16, .34], wet: .2 },
  origin: 225, spawnY: 150, lane: 225, flankWidth: 100, waveInterval: 9,
  cover: [[84, 138, 452], [172, 226, 474]],
  barriers: [0, 1], posts: [],
  strikes: { every: 8, moves: ['single', 'pair', 'pincer'] },
  force: { mix: { light: 5, runner: 4, scout: 1 } },
  boats: { edge: 389, berths: [[74, 118], [146, 168], [212, 214]], raid: .5, vest: 2.46, waves: [[1, [0]], [10, [2]], [20, [1]], [30, [2]], [41, [1]]], marches: [[13, -1, ['runner', 'light', 'runner', 'light']], [26, 1, ['light', 'light', 'runner', 'light']], [38, -1, ['runner', 'runner', 'light', 'light']], [50, 1, ['runner', 'runner', 'light', 'light']]] },
  assets: [{ kind: 'ferry', name: 'Fähre', x: 306, y: 410, half: 26, hp: 1500 }],
  stars: [['time', 79], ['ferry', 70]], earn: [['boats', 2]],
  finale: { kind: 'armada', at: 54, hp: 480, berths: [0, 2], text: 'Zum Schluss laufen zwei Boote zugleich ein. In einem sitzt ein Anführer.' }
}, {
  title: 'Sturmfront', sector: 'Außenmole',
  brief: 'Begleitboote decken die Landung. Sie bleiben draußen und feuern auf eure Stellung. Versenke alle Boote und räume die Mole, bevor die Signalanlage ausfällt.',
  order: 'Versenke alle Boote. Die Signalanlage muss halten.',
  goal: 'sweep', target: 1, limit: 110,
  ward: { lost: 'Signal erloschen', cause: 'Die Signalanlage ist ausgefallen', advice: 'Die Anlage steht in der Mitte, die Boote landen links und rechts davon. Räum zuerst, was an der Anlage steht. Begleitboote feuern nur auf die Truppe.' },
  map: 'art/maps/mole.webp', atmosphere: 'storm', wash: 'mist', steel: 0x4d5a68,
  light: { key: '#d6e4f4', lift: .26, cast: [-.20, .12, .30], wet: .3 },
  origin: 225, spawnY: 150, lane: 225, flankWidth: 100, waveInterval: 9,
  cover: [[70, 124, 452], [326, 380, 452]],
  barriers: [0, 1], posts: [],
  strikes: { every: 15, moves: ['pincer'] },
  force: { mix: { heavy: 6, shield: 4, light: 2, runner: 2, medic: 1 } },
  boats: { edge: 380, berths: [[76, 132], [142, 165], [298, 280], [376, 320], [225, 225]], raid: .5, vest: 1.42, waves: [[1, [1]], [2, [[4, 'gunboat']]], [9, [2]], [16, [0, [3, 'barge']]], [24, [[1, 'barge']]], [30, [[4, 'gunboat']]], [35, [2]], [42, [3]]] },
  assets: [{ kind: 'beacon', name: 'Signalanlage', x: 225, y: 500, half: 24, hp: 1100 }],
  stars: [['escorts', 3], ['time', 75]], earn: [['escort', 1]], novelty: 'gunboat',
  finale: { kind: 'armada', at: 56, hp: 560, berths: [0, [2, 'barge'], [4, 'gunboat']], text: 'Zum Schluss deckt ein Begleitboot einen schweren Transport.' }
}, {
  title: 'Kaiken', sector: 'Tiefwasserbecken',
  brief: 'Der Landungskreuzer Kaiken hält auf den Kai zu. Seine Seiten sind gepanzert, trefft ihn von vorn. Lädt er sein Geschütz, bricht volles Feuer den Schuss ab. Später öffnet er die Rampe, und sein Schild wechselt die Seite.',
  order: 'Versenke Kaiken, bevor er die Hafenanlage zerstört.',
  goal: 'boss', target: 17500, limit: 120, bossName: 'Kaiken', look: 'kaiken',
  ward: { name: 'Hafen', lost: 'Hafenanlage zerstört', cause: 'Beide Türme der Hafenanlage sind gefallen', advice: 'Tippe Kaiken an, sobald er lädt, dann feuern alle auf ihn und der Schuss fällt aus. Wer an einem Turm steht, muss schnell weg. Der Sanitätstrupp setzt die Türme instand.' },
  map: 'art/maps/basin.webp', atmosphere: 'sea', wash: 'mist', steel: 0x55606e,
  light: { key: '#ffc890', lift: .30, cast: [-.16, .14, .34], wet: .24 },
  origin: 225, spawnY: 150, lane: 225, flankWidth: 100, waveInterval: 9,
  cover: [[70, 116, 466], [334, 380, 466]],
  barriers: [0, 1], posts: [],
  strikes: { every: 9, moves: ['single'] },
  force: { mix: { runner: 3, light: 3, shield: 1 } },
  boats: { edge: 430, berths: [[86, 78], [225, 225], [364, 372]], hatch: 1, raid: .5, vest: 1.7, waves: [[3, [0]], [11, [2]], [24, [0]]] },
  assets: [{ kind: 'tower', name: 'Turm', x: 62, y: 520, half: 12, hp: 1000 }, { kind: 'tower', name: 'Turm', x: 388, y: 520, half: 12, hp: 1000 }],
  stars: [['harbour', 45], ['time', 97]], earn: [['shield', 1]], novelty: 'kaiken',
  finale: { kind: 'boss', text: 'Zuletzt verliert er seinen Schild und wird langsamer. Zwei Begleitboote decken ihn.' },
  siege: {
    style: 'cruiser', wide: 125, heart: 146, tall: 394, hull: 'Kaiken',
    from: 282, to: 416, start: 6, armour: .2, sway: 26, ram: 95, relief: 10,
    guard: { lane: 74, margin: 14, turn: .9 },
    modules: {
      ramp: { name: 'Rampe', aimName: 'die Rampe', hp: 1500, at: [0, -74], sealed: 1 },
      shield: { name: 'Schild', aimName: 'den Schild', hp: 1400, at: [108, -212], sealed: 1, plated: true }
    },
    phases: [
      { speed: 3.4, cruise: 6, salvo: ['pair', 'single'], damage: 42, charge: 4.4, strain: 1800, shell: 250 },
      { speed: 3, cruise: 7, salvo: ['pair', 'pair'], damage: 45, charge: 4.2, strain: 2000, shell: 280, text: 'Die Rampe fällt · der Schild wechselt die Seite' },
      { speed: 2, cruise: 5, salvo: ['barrage'], damage: 49, charge: 3.8, strain: 2000, shell: 300, text: 'Schild verloren · Begleitboote kommen', boats: [[0, 'gunboat'], [2, 'gunboat']] }
    ]
  }
}];

export const kinds = { extract: 'Evakuierung', capture: 'Eroberung', rescue: 'Verteidigung', clear: 'Säuberung', passage: 'Fluchtweg', hold: 'Stellung halten', shore: 'Hafenschutz', works: 'Anlagen schützen', ferry: 'Evakuierung', sweep: 'Seegefecht', boss: 'Bosskampf', air: 'Flugabwehr', relays: 'Relais sichern' };

// The mission that is up: the first one that is still to be won.
export const unlockIndex = goals => {
  const first = goals.indexOf(0);
  return first < 0 ? missions.length - 1 : first;
};
// The last mission that is open. It can lie beyond the one that is up: a mission that
// came into the game later closes nothing a player had already reached.
export const openIndex = goals => Math.max(unlockIndex(goals), Math.min(missions.length - 1, goals.findLastIndex(Boolean) + 1));
// Later missions can be tried early, without a score.
export const practiceMap = (level, limit) => level >= 5 && level > limit;
