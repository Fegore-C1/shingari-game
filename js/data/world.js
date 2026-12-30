// The mission map: one overview and a picture of its own for each region. Both are
// separate paintings, so a region is no enlarged part of the overview.
// at: place of the region on the overview, missions: level and its place in the
// region, all from 0 to 1 with the corner at the upper left. The level is the place
// in data/missions.js. The numbers run through one region after the other, in the
// order of this list. intro: place of the introduction.
export const overview = 'art/world/overview.webp';
export const regions = [{
  id: 'mountains', name: 'Gebirge und Staudamm', short: 'Gebirge', at: [.35, .17], map: 'art/world/mountains.webp',
  missions: { 0: [.5, .572], 1: [.225, .52], 2: [.25, .84] }
}, {
  id: 'city', name: 'HafenCity', at: [.7, .53], map: 'art/world/city.webp', intro: [.18, .88],
  missions: { 3: [.63, .4], 4: [.455, .2], 5: [.775, .905], 6: [.48, .67] }
}, {
  id: 'industry', name: 'Industriebezirk', at: [.27, .49], map: 'art/world/industry.webp',
  missions: { 7: [.43, .32], 8: [.22, .425], 9: [.62, .21] }
}, {
  id: 'airbase', name: 'Luftstützpunkt', at: [.81, .68], map: 'art/world/airbase.webp',
  missions: { 10: [.32, .6], 11: [.53, .42] }
}, {
  id: 'harbour', name: 'Industriehafen', at: [.27, .75], map: 'art/world/harbour.webp',
  missions: { 12: [.74, .338], 13: [.14, .65], 14: [.405, .405], 15: [.6, .53], 16: [.893, .553], 17: [.52, .68] }
}, {
  // People live here. It has no missions and is meant to stay that way for now.
  id: 'homes', name: 'Wohnbezirk', at: [.51, .35], map: 'art/world/homes.webp', missions: {},
  quiet: { kind: 'Ziviles Schutzgebiet', text: 'Hier leben die Menschen, die ihr beschützt. Derzeit gibt es keine Einsätze.' }
}];
export const levelsOf = region => Object.keys(region.missions).map(Number);
export const regionOf = level => regions.find(region => level in region.missions);
