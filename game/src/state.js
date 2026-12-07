// Game state: flags, inventory, dialogue and score. One clear job: what is
// true about the game right now, and the small verbs that change it.
export const SCREENS = { TITLE: 'title', PLAY: 'play', WIN: 'win' };

export const ITEMS = {
  key:    { id: 'key',    name: 'Brass Key',         blurb: 'A small brass key, warm from the clock\u2019s hidden drawer.' },
  letter: { id: 'letter', name: 'Grandma\u2019s Letter', blurb: 'Folded twice, smelling faintly of lavender.' },
  crank:  { id: 'crank',  name: 'Music Box Crank',   blurb: 'A brass crank, small enough to fit the music box\u2019s side.' },
};

export function freshState() {
  return {
    screen: SCREENS.TITLE,
    // Story flags: the attic remembers what Mira did.
    portraitRead: false,
    clockSet: false,
    drawerOpen: false,
    letterRead: false,
    boxPlayed: false,
    // Inventory: item ids in strip order. The key is spent unlocking the drawer.
    inventory: [],
    selected: null, // id of the selected inventory item, or null
    // Dialogue: a queue of {speaker, text}; the bar shows the head.
    dialogue: [],
    dialogueShown: 0, // characters of the head line revealed by the typewriter
    hover: null, // hotspot id under the mouse, or null
    mouse: { x: -100, y: -100 },
    moves: 0,
    startedAt: 0, // performance.now() when the title was dismissed
    wonAt: 0,
    pendingWin: false, // the box is wound; the win screen waits for its line
    muted: false,
    // Cosmetic animation clocks (seconds).
    t: 0,
    notes: [], // floating music notes {x, y, vy, life}
    sparkles: [], // hotspot glints {x, y, phase}
  };
}

/** Stage of the story, 0..4, for Mira's memory and the win screen. */
export function storyStage(s) {
  if (s.boxPlayed) return 4;
  if (s.drawerOpen) return 3;
  if (s.clockSet) return 2;
  if (s.portraitRead) return 1;
  return 0;
}

export function hasItem(s, id) { return s.inventory.includes(id); }

export function addItem(s, id) {
  if (!hasItem(s, id)) s.inventory.push(id);
}

export function removeItem(s, id) {
  s.inventory = s.inventory.filter((i) => i !== id);
  if (s.selected === id) s.selected = null;
}

/** Queue a line; Mira's own lines are the ones that remember the story. */
export function say(s, speaker, text) {
  s.dialogue.push({ speaker, text });
  if (s.dialogue.length === 1) s.dialogueShown = 0;
}

/** Advance the dialogue: finish typing, or dismiss the shown line. */
export function advanceDialogue(s) {
  const line = s.dialogue[0];
  if (!line) return false;
  if (s.dialogueShown < line.text.length) {
    s.dialogueShown = line.text.length;
    return true;
  }
  s.dialogue.shift();
  s.dialogueShown = 0;
  return s.dialogue.length > 0;
}

export function elapsedMs(s, now) {
  if (!s.startedAt) return 0;
  const end = s.wonAt || now;
  return Math.max(0, end - s.startedAt);
}

export function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
