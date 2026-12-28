// What the command centre says, in the order of the missions. "before" is heard
// there, "after" stands in the report of a victory. The commanders never speak:
// all four are equal, and the calls fit whoever leads. {boss} and {sector} stand
// for names that depend on the set of rules.
export const SPEAKER = 'Einsatzzentrale';
export const calls = [{
  before: ['Die Außenposten melden Feindkontakt. Bewaffnete Trupps kommen über die Nordbrücke.', 'Der letzte Evakuierungsbus braucht noch 90 Sekunden. 12.000 Menschen müssen durch die Schleuse.'],
  after: 'Der letzte Bus ist durch. Die Truppe kann sich vom Tor lösen.'
}, {
  before: ['Vierzig Busse stehen im Neonviertel. Die Straße vor ihnen ist dicht.', 'Die Motoren laufen. Sobald der Weg frei ist, fahren sie los.'],
  after: 'Die Busse sind unterwegs. Goro und sein Trupp schließen sich der Einheit an.'
}, {
  before: ['In den Schutzräumen ist der Strom ausgefallen. Die Aufzüge stehen, unten warten Menschen.', 'Drei Relais müssen wieder anlaufen. Der Gegner rückt mit Schilden vor.'],
  after: 'Die Aufzüge fahren wieder. Sayo und ihr Trupp schließen sich der Einheit an.'
}, {
  before: ['Das Krankenhaus ist geräumt. Zwölf Wagen sind unterwegs, keiner davon ist gepanzert.', 'Der Gegner greift in dichten Gruppen an. Haltet ihn von den Wagen fern.'],
  after: 'Der Konvoi ist angekommen. Tamotsu und sein Trupp schließen sich der Einheit an.'
}, {
  before: ['Schwere Einheit am {sector}, genau auf dem letzten Weg aus der Stadt. Die Transporte sind noch nicht durch.', '{boss} ist nicht durchgehend geschützt. Wartet den richtigen Moment ab.'],
  after: 'Die Stadt ist geräumt. Nächstes Ziel ist der Pass.'
}, {
  before: ['Ein Sanitätsbus hängt oben am Frostpass. Achtzehn Patienten sind an Bord.', 'Auf dem Eis kommt er nur langsam voran. Er braucht Geleit.'],
  after: 'Der Bus ist über den Pass. Alle achtzehn Patienten sind in Sicherheit.'
}, {
  before: ['Das Rettungsschiff liegt an der Seebasis. Bei Ebbe läuft es aus.', 'Der Gegner kommt von beiden Seiten um das Becken, vor allem leichte Infanterie.'],
  after: 'Das Schiff hat abgelegt. 2.300 Menschen sind an Bord.'
}, {
  before: ['Ohne die Relais am Wolkenkai fliegen die Fähren blind.', 'Der Gegner verteidigt den Kai mit Schilden und schwerer Panzerung.'],
  after: 'Vier Lichter sind an. Die erste Fähre dreht ein.'
}, {
  before: ['Im Ahornschrein haben 5.000 Menschen die Nacht verbracht. Das Tor ist schmal.', 'Bis alle hindurch sind, darf niemand die Treppe erreichen.'],
  after: 'Der Schrein ist geräumt. Das Tor steht noch.'
}, {
  before: ['Der Reaktor versorgt alle Lager an der Küste. {boss} hält genau darauf zu.', 'Dahinter gibt es keine zweite Linie. Er muss hier gestoppt werden.'],
  after: 'Die Lager haben Licht. Zum ersten Mal seit Tagen ist der Funk still.'
}, {
  before: ['Am Bergflugplatz sitzt noch eine Sanitätsstaffel fest. Sie ist freiwillig geblieben.', 'Ein Heli steht bereit. Er kann erst landen, wenn die Flugabwehr ausgeschaltet ist.'],
  after: 'Alle sind an Bord. Die Staffel ist auf dem Rückweg.'
}, {
  before: ['Sobald der Hafen frei ist, können die Schiffe zurückkommen.', 'Zwei Funkposten und die Flagge am Kai müssen besetzt werden.'],
  after: 'Die ersten Schiffe laufen ein. Sie bringen Menschen nach Hause.'
}];
export const closing = 'Die Küste ist gesichert. Du kannst alle zwölf Einsätze wiederholen.';
