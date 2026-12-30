// Boats of the enemy. They never leave the water, only what they carry comes
// ashore. wide, long: size at the quay, further out they look smaller. speed:
// field units per second. dock: seconds from the first touch until the ramp is
// down, pace: seconds between two soldiers. cargo: who is aboard, first the
// one who leaves first, vest: how much more they stand than others of their kind.
// line: an escort stays out there and fires salvos for "stay" seconds.
export const boats = {
  craft: { name: 'Landungsboot', hp: 1200, speed: 47, wide: 62, long: 135, dock: 2.4, pace: .15, vest: 9, cargo: ['runner', 'shield', 'runner', 'light', 'runner', 'light', 'runner', 'light'] },
  barge: { name: 'Schweres Landungsboot', hp: 1700, speed: 38, wide: 106, long: 122, dock: 3, pace: .32, vest: 4, cargo: ['shield', 'heavy', 'heavy', 'shield', 'heavy', 'medic', 'heavy'] },
  gunboat: { name: 'Begleitboot', hp: 1900, speed: 60, wide: 58, long: 132, cargo: [], line: 286, stay: 14, salvo: { half: 45, wait: 1.6, pause: 2.8, damage: 28 } }
};
// A boat of a plan: the number of its berth, or [berth, kind].
export const order = entry => Array.isArray(entry) ? entry : [entry, 'craft'];
