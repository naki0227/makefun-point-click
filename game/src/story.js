// Story: every line the game can say, and what each click does.
// One clear job: the puzzle chain and the dialogue that carries it.
// The chain is story-first, not combine-everything: portrait -> clock (six
// o'clock) -> key -> drawer -> letter + crank -> music box -> the song.
import { addItem, hasItem, removeItem, say } from './state.js';

export const INTRO = 'Grandma\u2019s music box hasn\u2019t played since she left. Tonight, on her birthday, I\u2019ll make it sing again.';

const MIRA_TALK = [
  'I miss her. But tonight the attic will sing again \u2014 I just know it.',
  'Six o\u2019clock\u2026 Grandma always wound the clock at six. Maybe the clock remembers.',
  'A brass key! The desk drawer has a little music-note keyhole\u2026',
  'Grandma\u2019s letter\u2026 and the crank! I can almost hear the song already.',
  'Can you hear it? That\u2019s her song. Thank you, Grandma.',
];

const LINES = {
  portrait: 'Grandma Rose, painted the summer the attic was built. \u201cWhen the clock strikes six, the attic sings,\u201d she used to say.',
  portraitAgain: 'Her eyes seem to follow the clock. Six o\u2019clock. She is telling me something.',
  clockStuck: 'The hands are stuck at three. Grandma would know what to do \u2014 she always knew.',
  clockSet: 'Six o\u2019clock \u2014 the clock chimes, and a tiny drawer springs open. A brass key!',
  clockAgain: 'Six o\u2019clock, right where Grandma left it. The pendulum keeps its slow, happy time.',
  drawerLocked: 'Locked. The keyhole is shaped like a little music note.',
  drawerOpen: 'The key turns! Inside: Grandma\u2019s letter, and the crank that winds the music box.',
  drawerEmpty: 'The drawer stands open, empty now. It smells of lavender and old paper.',
  letter: 'Mira reads: \u201cMy dearest Mira \u2014 the song is yours now. Wind the box, and listen for me in the notes. \u2014 Rose\u201d',
  crank: 'A brass crank, small enough to fit the music box\u2019s side.',
  key: 'A small brass key, warm from the clock\u2019s hidden drawer.',
  boxLocked: 'The music box. Its crank is missing \u2014 without it, the lid won\u2019t budge.',
  boxPlayed: 'The lid lifts, and Grandma\u2019s song fills the attic, note by golden note.',
  bookshelf: 'Grandma\u2019s books, every spine worn soft. \u201cThe Clockmaker\u2019s Daughter\u201d \u2014 she read it to me a hundred times.',
  bookshelfAfter: 'The books seem warmer now, somehow. As if they\u2019re listening too.',
  window: 'Snow is falling over the rooftops. Somewhere out there, Grandma is listening.',
  windowAfter: 'The snow sparkles \u2014 even the moon seems to be humming along.',
  wrongItem: 'That doesn\u2019t fit here. Grandma always said: use the right key for the right lock.',
  useKeyOnClock: 'The keyhole is in the drawer, not the clock. The clock only wants the right time.',
};

/** What the hover label says for a hotspot, given the state. */
export function hotspotLabel(id, s) {
  if (id === 'clock') return s.clockSet ? 'Listen to the clock' : 'Turn the clock\u2019s hands';
  if (id === 'desk') return s.drawerOpen ? 'Look in the drawer' : 'Open the desk drawer';
  if (id === 'musicbox') return s.boxPlayed ? 'Listen to the music box' : 'Wind the music box';
  if (id === 'mira') return 'Talk to Mira';
  if (id === 'portrait') return 'Look at Grandma\u2019s portrait';
  if (id === 'bookshelf') return 'Look at the bookshelf';
  if (id === 'window') return 'Look out of the window';
  return '';
}

/** Mira's remembered line for her current stage. */
export function miraLine(s) {
  if (s.boxPlayed) return MIRA_TALK[4];
  if (s.drawerOpen) return MIRA_TALK[3];
  if (s.clockSet) return MIRA_TALK[2];
  if (s.portraitRead) return MIRA_TALK[1];
  return MIRA_TALK[0];
}

/**
 * Handle a click on a hotspot. `used` is the selected inventory item id, or
 * null. Returns 'chime' | 'pickup' | 'song' | 'talk' | null for the sound.
 */
export function interact(id, s, used) {
  s.moves += 1;
  if (id === 'mira') {
    say(s, 'Mira', miraLine(s));
    return 'talk';
  }
  if (id === 'portrait') {
    if (!s.portraitRead) {
      s.portraitRead = true;
      say(s, 'Mira', LINES.portrait);
    } else {
      say(s, 'Mira', LINES.portraitAgain);
    }
    return 'talk';
  }
  if (id === 'clock') {
    if (used === 'key') { say(s, 'Mira', LINES.useKeyOnClock); return 'talk'; }
    if (s.clockSet) { say(s, 'Mira', LINES.clockAgain); return 'talk'; }
    if (!s.portraitRead) { say(s, 'Mira', LINES.clockStuck); return 'talk'; }
    s.clockSet = true;
    addItem(s, 'key');
    say(s, 'Mira', LINES.clockSet);
    return 'pickup';
  }
  if (id === 'desk') {
    if (s.drawerOpen) { say(s, 'Mira', LINES.drawerEmpty); return 'talk'; }
    if (used === 'key') {
      s.drawerOpen = true;
      removeItem(s, 'key');
      addItem(s, 'letter');
      addItem(s, 'crank');
      say(s, 'Mira', LINES.drawerOpen);
      return 'pickup';
    }
    say(s, 'Mira', LINES.drawerLocked);
    return 'talk';
  }
  if (id === 'musicbox') {
    if (s.boxPlayed) { say(s, 'Mira', LINES.boxPlayed); return 'song'; }
    if (used === 'crank') {
      s.boxPlayed = true;
      removeItem(s, 'crank');
      say(s, 'Mira', LINES.boxPlayed);
      return 'song';
    }
    if (used) { say(s, 'Mira', LINES.wrongItem); return 'talk'; }
    say(s, 'Mira', LINES.boxLocked);
    return 'talk';
  }
  if (id === 'bookshelf') {
    say(s, 'Mira', s.letterRead ? LINES.bookshelfAfter : LINES.bookshelf);
    return 'talk';
  }
  if (id === 'window') {
    say(s, 'Mira', s.boxPlayed ? LINES.windowAfter : LINES.window);
    return 'talk';
  }
  return null;
}

/** Inspect an inventory item: reading the letter changes what Mira says. */
export function inspectItem(id, s) {
  s.moves += 1;
  if (id === 'letter') {
    s.letterRead = true;
    say(s, 'Grandma\u2019s Letter', LINES.letter);
    return 'talk';
  }
  if (id === 'crank') { say(s, 'Mira', LINES.crank); return 'talk'; }
  if (id === 'key') { say(s, 'Mira', LINES.key); return 'talk'; }
  return null;
}
