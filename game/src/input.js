// Input: mouse and keyboard. One clear job: turn pointer events into game
// actions, and keep the hover state the cursor label reads.
import { HOTSPOTS, SLOTS, VIEW } from './config.js';
import { advanceDialogue, SCREENS, say } from './state.js';
import { inspectItem, interact, INTRO } from './story.js';

function toScene(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * VIEW.width,
    y: ((e.clientY - r.top) / r.height) * VIEW.height,
  };
}

function hitHotspot(p) {
  for (const [id, h] of Object.entries(HOTSPOTS)) {
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return id;
  }
  return null;
}

function hitSlot(p, s) {
  for (let i = 0; i < SLOTS.length; i += 1) {
    const slot = SLOTS[i];
    if (p.x >= slot.x && p.x <= slot.x + slot.s && p.y >= slot.y && p.y <= slot.y + slot.s) {
      return s.inventory[i] ?? null;
    }
  }
  return undefined; // not a slot at all
}

/**
 * Wire the canvas. `onSound(kind)` plays a chime; `onWin()` runs when the
 * music box is wound. Returns a function that also advances the clock.
 */
export function attachInput(canvas, s, onSound, onWin) {
  const move = (e) => {
    const p = toScene(canvas, e);
    s.mouse = p;
    s.hover = s.screen === 'play' ? hitHotspot(p) : null;
    canvas.style.cursor = s.hover || hitSlot(p, s) !== undefined ? 'pointer' : 'default';
  };
  canvas.addEventListener('mousemove', move);

  canvas.addEventListener('click', (e) => {
    const p = toScene(canvas, e);
    if (s.screen === 'title') {
      s.screen = SCREENS.PLAY;
      s.startedAt = performance.now();
      say(s, 'Mira', INTRO);
      onSound('talk');
      return;
    }
    if (s.screen === 'win') {
      resetToTitle(s);
      return;
    }
    // A dialogue line is showing: the click belongs to it first.
    if (s.dialogue.length > 0) {
      advanceDialogue(s);
      if (s.dialogue.length === 0 && s.pendingWin) {
        s.pendingWin = false;
        s.screen = SCREENS.WIN;
        s.wonAt = performance.now();
        onWin();
      } else {
        onSound('blip');
      }
      return;
    }
    const slotItem = hitSlot(p, s);
    if (slotItem !== undefined) {
      if (slotItem === null) { s.selected = null; return; }
      if (s.selected === slotItem) {
        // Clicking a held item again looks at it closely.
        s.selected = null;
        onSound(inspectItem(slotItem, s));
      } else {
        s.selected = slotItem;
        onSound('blip');
      }
      return;
    }
    const id = hitHotspot(p);
    if (!id) { s.selected = null; return; }
    const used = s.selected;
    s.selected = null;
    const kind = interact(id, s, used);
    onSound(kind);
    if (s.boxPlayed && s.screen === 'play') s.pendingWin = true;
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') s.selected = null;
    if ((e.key === 'r' || e.key === 'R') && s.screen !== 'title') resetToTitle(s);
    if (e.key === 'm' || e.key === 'M') s.muted = !s.muted;
  });
}

function resetToTitle(s) {
  Object.assign(s, {
    screen: SCREENS.TITLE,
    portraitRead: false, clockSet: false, drawerOpen: false,
    letterRead: false, boxPlayed: false, pendingWin: false,
    inventory: [], selected: null, dialogue: [], dialogueShown: 0,
    hover: null, moves: 0, startedAt: 0, wonAt: 0, notes: [],
  });
}
