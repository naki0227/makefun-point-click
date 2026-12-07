// Boot and game loop. One clear job: start the canvas, keep time, repaint.
// ?shot=start|play|end stages a screenshot scene instead of the title.
import { VIEW } from './config.js';
import { freshState } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { playSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = freshState();
let staged = false;
if (shot) {
  stageShot(shot, state, performance.now());
  staged = true;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

attachInput(canvas, state, (kind) => playSound(state, kind), () => {});

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!staged) state.t += dt;
  // Floating music notes rise and fade while the box plays.
  if (state.boxPlayed && state.screen !== 'title') {
    if (state.notes.length < 5 && Math.random() < dt * 1.2) {
      state.notes.push({ x: 150 + Math.random() * 130, y: 440, vy: -16 - Math.random() * 10, life: 1 });
    }
    for (const n of state.notes) {
      n.y += n.vy * dt;
      n.life -= dt * 0.35;
    }
    state.notes = state.notes.filter((n) => n.life > 0);
  }
  // Typewriter: reveal the head line a little at a time.
  const line = state.dialogue[0];
  if (line && state.dialogueShown < line.text.length) {
    state.dialogueShown = Math.min(line.text.length, state.dialogueShown + dt * 55);
  }
  render(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
