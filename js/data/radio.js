// What the command centre says, in the order of the missions. "before" is heard
// there, "after" stands in the report of a victory. The commanders never speak:
// all four are equal, and the calls fit whoever leads. {boss} and {sector} stand
// for names that depend on the set of rules.
export const SPEAKER = 'Einsatzzentrale';
export const calls = [{
  before: ['Die Außenposten melden Feindkontakt. Bewaffnete Trupps kommen über die Nordbrücke.', 'Die Evakuierung braucht noch 90 Sekunden. Der Weg aus der Stadt führt über die Schleuse.'],
  after: 'Die letzte Gruppe ist durch. Nächstes Ziel ist der Pass.'
}, {
  before: ['Die Bergrettung ist am Frostpass zu Fuß unterwegs. Sie trägt achtzehn Verletzte.', 'Auf dem Eis kommt sie nur langsam voran. In der Kurve steht eine Sperre, haltet sie.'],
  after: 'Alle achtzehn Verletzten sind über den Pass. Goro und sein Trupp schließen sich der Einheit an.'
}, {
  before: ['Im Ahornschrein haben viele Menschen die Nacht verbracht. Das Tor ist schmal.', 'Bis alle hindurch sind, darf niemand die Treppe erreichen.'],
  after: 'Der Schrein ist geräumt, das Tor steht noch. Sayo und ihr Trupp schließen sich der Einheit an.'
}, {
  before: ['Viertausend Menschen sitzen im Neonviertel fest. Die Straße hinaus ist dicht.', 'Sie warten in den Hauseingängen. Sobald der Weg frei ist, laufen sie los.'],
  after: 'Das Neonviertel ist geräumt. Tamotsu und sein Trupp schließen sich der Einheit an.'
}, {
  before: ['Schwere Einheit am {sector}, genau auf dem letzten Weg aus der Stadt.', '{boss} ist nicht durchgehend geschützt. Wartet den richtigen Moment ab.'],
  after: 'Der Weg aus der Stadt ist wieder frei. Nächstes Ziel ist die Seebasis.'
}, {
  before: ['Das Rettungsschiff liegt an der Seebasis. Bei Ebbe läuft es aus.', 'Der Gegner kommt von beiden Seiten um das Becken, vor allem leichte Infanterie.'],
  after: 'Das Schiff hat abgelegt. 2.300 Menschen sind an Bord.'
}, {
  before: ['Ohne die Relais am Wolkenkai fliegen die Fähren blind.', 'Der Gegner verteidigt den Kai mit Schilden und schwerer Panzerung.'],
  after: 'Vier Lichter sind an. Die erste Fähre dreht ein.'
}, {
  before: ['In den Schutzräumen ist der Strom ausgefallen. Die Aufzüge stehen, unten warten Menschen.', 'Fünf Relais müssen wieder anlaufen. Der Gegner rückt mit Schilden vor.'],
  after: 'Die Aufzüge fahren wieder. In den Schutzräumen brennt Licht.'
}, {
  before: ['Das Krankenhaus ist geräumt. Patienten und Pfleger gehen zu Fuß durch den Güterbahnhof.', 'Zwischen Halle und Gleisen gibt es nur einen Weg. Haltet ihn frei.'],
  after: 'Die Karawane ist durch. Hinter ihnen liegt der Güterbahnhof still.'
}, {
  before: ['Der Reaktor versorgt alle Lager an der Küste. {boss} hält genau darauf zu.', 'Dahinter gibt es keine zweite Linie. Er muss hier gestoppt werden.'],
  after: 'Die Lager haben Licht. Zum ersten Mal seit Tagen ist der Funk still.'
}, {
  before: ['Am Luftstützpunkt sitzt noch eine Sanitätsstaffel fest. Sie ist freiwillig geblieben.', 'Ein Heli steht bereit. Er kann erst landen, wenn die Flugabwehr ausgeschaltet ist.'],
  after: 'Alle sind an Bord. Die Staffel ist auf dem Rückweg.'
}, {
  before: ['Die Zufahrt zum Stützpunkt ist gesichert. Jetzt kommen sie aus der Luft.', 'Die Luftaufklärung meldet mehrere Kontakte. Haltet die Basis einsatzbereit.'],
  after: 'Der Himmel ist frei. Der Versorgungsbetrieb kann weiterlaufen.'
}, {
  before: ['Sobald der Hafen frei ist, können die Schiffe zurückkommen.', 'Zwei Funkposten und die Flagge am Kai müssen besetzt werden.'],
  after: 'Die ersten Schiffe laufen ein. Sie bringen Menschen nach Hause.'
}, {
  before: ['Die ersten Boote drehen in den Südkai ein. Haltet die Anlegestellen frei.', 'Am Nordende des Kais legen die letzten Fähren ab. Sie brauchen noch gut eine Minute.'],
  after: 'Die Fähren sind draußen. Vom Südkai aus ist kein Boot mehr zu sehen.'
}, {
  before: ['Zwei Zufahrten. Die Schleuse muss offen bleiben, sonst sitzen die Fähren fest.', 'Links und rechts am Kai steht je ein Aggregat. Eines allein hält das Tor zur Not noch offen.'],
  after: 'Beide Zufahrten sind frei, das Tor läuft. Die Fähren können durch.'
}, {
  before: ['Die Fähre ist noch am Terminal. Sobald die Rampe frei ist, bringen wir die Menschen raus.', 'Der Gegner kommt übers Wasser und am Kai entlang. Lasst niemanden an die Rampe.'],
  after: 'Leinen los. Alle sind an Bord, die Fähre läuft aus.'
}, {
  before: ['Die Mole hält vorerst. Die Landungsboote haben jetzt Begleitschutz. Lasst sie nicht durch.', 'Ohne die Signalanlage finden die Fähren im Sturm nicht herein. Sie steht mitten auf der Mole.'],
  after: 'Die Bucht ist leer, das Signal brennt. Draußen dreht die erste Fähre bei.'
}, {
  before: ['Ein schwerer Landungskreuzer ist in der Bucht.', 'Wenn er den Kai erreicht, können die letzten Fähren nicht auslaufen.'],
  after: 'Kaiken ist gesunken. Die letzten Fähren laufen aus, das Wasser ist frei.'
}];
export const closing = 'Die Küste ist gesichert. Du kannst alle Einsätze wiederholen.';
