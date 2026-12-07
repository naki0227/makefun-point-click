// Shared constants: canvas size, palette, hotspot geometry and pacing.
// One clear job: every number the game agrees on lives here.
export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = 44;
export const INVENTORY_Y = 648;
export const INVENTORY_H = 72;
export const DIALOGUE = { x: 90, y: 508, w: 1100, h: 128 };

export const COLOURS = {
  wallTop: '#8a6844', wallMid: '#6e4f30', wallBottom: '#54391f',
  floorTop: '#7c5a36', floorBottom: '#4c3018',
  woodDark: '#3d2716', woodMid: '#5d3f22', woodLight: '#8a6238',
  gold: '#e8b64c', goldDim: '#b98a2e', cream: '#f7ead0',
  ink: '#2c1e10', night: '#16233d', nightDeep: '#0d1526',
  moon: '#f4ead0', scarf: '#c0392b', dress: '#efe3c8',
};

export const HOTSPOTS = {
  window:    { x: 78,  y: 92,  w: 196, h: 232, label: 'Look out of the window' },
  portrait:  { x: 330, y: 108, w: 122, h: 168, label: 'Look at Grandma\u2019s portrait' },
  bookshelf: { x: 500, y: 96,  w: 196, h: 336, label: 'Look at the bookshelf' },
  clock:     { x: 932, y: 82,  w: 138, h: 482, label: 'Look at the grandfather clock' },
  desk:      { x: 1082, y: 420, w: 172, h: 182, label: 'Open the desk drawer' },
  musicbox:  { x: 92,  y: 448, w: 168, h: 128, label: 'Look at the music box' },
  mira:      { x: 748, y: 300, w: 118, h: 302, label: 'Talk to Mira' },
};

// Inventory slots (scene coordinates).
export const SLOTS = [
  { x: 472, y: 656, s: 56 }, { x: 540, y: 656, s: 56 },
  { x: 608, y: 656, s: 56 }, { x: 676, y: 656, s: 56 },
];

export const TYPEWRITER_MS = 18; // ms per character
export const TITLE = 'Mira and the Clockwork Attic';
