import { officers } from './units.js';

// Painted pictures. In every face the eyes lie at 47 % of the height. A new
// portrait should get a new file name, so no browser shows an older one.
const nameOf = leader => officers[leader].name.toLowerCase();
export const portrait = leader => `art/portrait-${nameOf(leader)}.webp`;
export const face = leader => `art/face-${nameOf(leader)}.webp`;

// Pictures for special moments. As long as an entry is empty the game shows its
// own drawing or leaves the picture out. docs/BILDER.md describes size and style.
export const pictures = {
  tank: null,
  gunship: null,
  craft: null,
  barge: null,
  gunboat: null,
  oni: 'art/boss-oni.webp',
  kuro: 'art/boss-kuro.webp',
  kaiken: 'art/boss-kaiken.webp',
  // In the report after the last mission of a region, by the id in world.js.
  regions: {}
};
