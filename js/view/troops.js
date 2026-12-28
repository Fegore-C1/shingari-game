import { sheets } from './art.js';

// Each pose has a distinct silhouette. Coordinates use the 1254 px source
// grid, independent of the atlas resolution delivered to the browser.
const poses = {
  run: [[45,29,230,582],[301,26,310,583],[641,29,253,581],[967,36,237,576],
        [30,657,240,580],[342,655,209,582],[587,648,319,590],[941,656,310,583]],
  pass: [[59,24,206,572],[321,19,288,577],[645,27,238,573],[983,29,216,571],
         [30,648,234,586],[346,645,202,590],[601,637,297,593],[955,649,283,587]],
  kneel: [[31,123,258,471],[311,124,305,468],[639,129,281,468],[972,128,265,466],
          [26,700,260,482],[339,696,238,488],[596,688,328,496],[942,699,305,486]],
  hit: [[22,54,267,529],[291,26,334,557],[603,72,320,493],[967,69,273,516],
        [12,677,289,546],[327,693,250,527],[576,678,354,553],[930,692,318,543]]
};
const frames = [[10, 9, 287, 600], [305, 9, 318, 600], [635, 9, 288, 600], [942, 9, 303, 600], [10, 630, 287, 614], [303, 630, 291, 614], [598, 630, 321, 614], [927, 630, 324, 614]];

// Position of a figure in the loaded sheet. "final" is false while the pose is
// still on its way and the basic stance takes its place.
export function cutout(id, pose) {
  const img = sheets[pose] || sheets.squad;
  const scale = img.naturalWidth / 1254;
  const [x, y, w, h] = (img === sheets.squad ? frames[id] : poses[pose][id]).map(n => n * scale);
  return { img, x, y, w, h, final: img !== sheets.squad || pose === 'idle' };
}

// One soldier in the basic stance, standing at the origin. For the menus.
export function fighter(c, id, height, flip = false) {
  const { img, x, y, w, h } = cutout(id, 'idle'),
    width = w * height / h;
  c.save();
  if (flip) c.scale(-1, 1);
  c.drawImage(img, x, y, w, h, -width / 2, -height, width, height);
  c.restore();
}
