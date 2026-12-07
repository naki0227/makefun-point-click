// Screenshot scenes: ?shot=start|play|end stages a real game state, so each
// screenshot is a render of the game's own code, the same seed every time.
// One clear job: put the world where the camera wants it.
import { SCREENS, say } from './state.js';

/**
 * Stage the named scene on a fresh state. Returns the screen to show.
 * start: the title over the quiet attic. play: mid-game, letter read, the
 * crank in hand and the music box waiting. end: the attic singing again.
 */
export function stageShot(name, s, now) {
  s.t = 6.5; // fixed light: the same frame on every run
  if (name === 'end') {
    s.screen = SCREENS.WIN;
    s.startedAt = now - 1000 * 60 * 4 - 32000; // 4:32 on the clock
    s.portraitRead = true;
    s.clockSet = true;
    s.drawerOpen = true;
    s.letterRead = true;
    s.boxPlayed = true;
    s.inventory = ['letter'];
    s.moves = 11;
    s.wonAt = s.startedAt + 1000 * 60 * 4 + 32000;
    s.notes = [
      { x: 210, y: 420, vy: -14, life: 0.9 },
      { x: 250, y: 380, vy: -12, life: 0.7 },
      { x: 170, y: 350, vy: -10, life: 0.5 },
    ];
    return;
  }
  if (name === 'play') {
    s.screen = SCREENS.PLAY;
    s.startedAt = now - 1000 * 60 * 4 - 32000; // 4:32 on the clock
    s.portraitRead = true;
    s.clockSet = true;
    s.drawerOpen = true;
    s.letterRead = true;
    s.inventory = ['letter', 'crank'];
    s.moves = 7;
    // Hover the music box, so the shot shows what answers back.
    s.hover = 'musicbox';
    s.mouse = { x: 176, y: 500 };
    say(s, 'Grandma\u2019s Letter', 'My dearest Mira \u2014 the song is yours now. Wind the box, and listen for me in the notes. \u2014 Rose');
    s.dialogueShown = s.dialogue[0].text.length;
    return;
  }
  // start (and anything else): the title over the untouched attic.
  s.screen = SCREENS.TITLE;
  s.moves = 0;
}
