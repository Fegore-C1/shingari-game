// Line drawings on a grid of 24 x 24. The first list follows data/supports.js.
export const supportIcons = [
  'M4 20h16l-2-4H6zM9 16v-4h6v4M5 12V6h9l3 3v3zM15 7l5-4 2 2-5 5M8 9h1',
  'M14 2 4 14h7l-1 8 10-13h-7z',
  'M3 11h12c4 0 7 3 7 6H10l-7-6-1-4m6-1h12m-6 0v5m2 0v6m-4 0v3m6-3v3M9 20h12',
  'M8 3h8v5h5v8h-5v5H8v-5H3V8h5z',
  'M3 21h18M6 21l6.5-11 4.5 2.7L12 21M15 16l4 5M17 3.2c1.8.4 3 1.6 3.4 3.4l-3.2 2.2-2.3-2.3z'
];
// In the order of the commanders: advance in step, shields side by side, drone,
// a line that stops whoever comes close.
export const skillIcons = [
  'M4 6l5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6',
  'M3 5h5v9l-2.5 4L3 14zM9.5 5h5v9l-2.5 4-2.5-4zM16 5h5v9l-2.5 4L16 14z',
  'M9.5 10h5v4h-5zM9.5 10 6 7m8.5 3L18 7m-8.5 7L6 17m8.5-3L18 17M3 7h6M15 7h6M3 17h6M15 17h6',
  'M3 19h18M12 3v10m-4-4 4 4 4-4M5 4l2.5 4M19 4l-2.5 4M6 15.5h12'
];
export const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
