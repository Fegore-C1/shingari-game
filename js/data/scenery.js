// What moves in the paintings of the menus. All places are shares of the painting,
// from 0 to 1 with the corner at the upper left, so they fit at every size. The
// paintings already show rain, wet ground and lights. These layers only wake them up.
//   rain:   how dense, 1 is a downpour. panes: only behind these windows
//   fog:    from and to which height it drifts, steam: where it rises
//   water:  an area with glints, wet: an area with falling drops, tint: their colour
//   lamps:  [across, down, radius, colour], a fifth entry makes it a slow warning light
// pan: which part of the width is shown first and last. ratio: width by height.
const WARM = '#ffbe73', RED = '#ff5648', CYAN = '#8fe6ee';

export const hub = {
  rain: .55, slant: -.1,
  panes: [
    [[.145, .062], [.409, .036], [.34, .33], [.082, .325]],
    [[.447, .032], [.76, .003], [.72, .25], [.61, .25], [.595, .34], [.55, .385], [.36, .385]],
    [[.797, 0], [1, 0], [1, .38], [.86, .38], [.745, .33]]
  ],
  lamps: [[.07, .138, .075, WARM]]
};

// A mission with a place of its own, by its field "flak". Everything else shows its region.
export const battery = {
  picture: 'art/places/flak.webp', ratio: 1199 / 1312, pan: [.2, .8],
  rain: .35, wet: [[.4, .82], [1, .8], [1, 1], [.3, 1]], tint: '#ffdcae',
  lamps: [[.38, .385, .035, WARM], [.41, .625, .05, WARM], [.94, .33, .05, WARM], [.745, .432, .03, WARM], [.06, .85, .04, WARM]]
};

// One for each region, by the id in world.js. The mission does not matter.
export const places = {
  mountains: {
    picture: 'art/places/mountains.webp', ratio: 1774 / 441, pan: [.38, .58],
    fog: [.12, .52],
    water: [[.36, .85], [.56, .83], [.57, .97], [.34, .99]], tint: '#bfeef0',
    lamps: [[.934, .6, .05, WARM], [.87, .52, .04, WARM], [.642, .855, .07, WARM], [.434, .66, .05, WARM]]
  },
  industry: {
    picture: 'art/places/industry.webp', ratio: 1024 / 510, pan: [.24, .72],
    rain: .3, steam: [[.69, .13], [.88, .04]],
    wet: [[.3, .8], [.75, .8], [.95, 1], [.1, 1]], tint: '#ffdcae',
    lamps: [[.634, .155, .03, RED, 1], [.728, .142, .03, RED, 1], [.893, .036, .03, RED, 1], [.254, .178, .03, RED, 1], [.2586, .543, .07, WARM], [.069, .459, .06, WARM], [.387, .653, .04, WARM]]
  },
  city: {
    picture: 'art/places/city.webp', ratio: 2, pan: [.22, .6],
    rain: .35,
    water: [[.66, .68], [1, .68], [1, .88], [.84, .84], [.66, .72]], tint: '#ffdcae',
    wet: [[.2, .72], [.5, .72], [.56, 1], [.1, 1]],
    lamps: [[.046, .383, .08, WARM], [.593, .723, .05, WARM], [.375, .427, .05, WARM], [.516, .325, .04, WARM], [.94, .223, .03, RED, 1]]
  },
  harbour: {
    picture: 'art/places/harbour.webp', ratio: 1024 / 513, pan: [.3, .84],
    rain: .4,
    water: [[.43, .93], [.68, .72], [1, .7], [1, 1], [.46, 1]], tint: '#cfe3ea',
    wet: [[.05, .72], [.5, .72], [.2, .88], [0, .9]],
    lamps: [[.044, .12, .1, WARM], [.388, .404, .06, WARM], [.574, .526, .05, WARM], [.747, .425, .03, RED, 1]]
  },
  airbase: {
    picture: 'art/places/airbase.webp', ratio: 1774 / 443, pan: [.5, .86],
    rain: .3, panes: [[[0, 0], [.41, 0], [.25, .3], [.25, .72], [0, .8]]],
    wet: [[.03, .82], [.95, .8], [1, 1], [0, 1]], tint: '#ffdcae',
    lamps: [[.457, .107, .06, WARM], [.563, .08, .06, WARM], [.69, .19, .06, WARM], [.24, .31, .03, RED, 1]]
  },
  homes: {
    picture: 'art/places/homes.webp', ratio: 1.5, pan: [.12, .8],
    rain: .3,
    water: [[.56, .62], [1, .56], [1, .66], [.9, .78], [.62, .66]], tint: CYAN,
    wet: [[.17, .72], [.29, .72], [.38, 1], [.08, 1]],
    lamps: [[.101, .403, .07, WARM], [.37, .507, .05, WARM], [.534, .643, .04, WARM], [.645, .614, .04, WARM]]
  }
};
