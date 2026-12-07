// Sound: tiny WebAudio chimes, generated, no assets.
// One clear job: the music box and the clicks. Silent until the first gesture.
let ctx = null;

function audio(s) {
  if (s.muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(ac, freq, at, dur, gain = 0.12, type = 'sine') {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

/** Play a sound by name: blip, talk, pickup, chime, song. */
export function playSound(s, kind) {
  const ac = audio(s);
  if (!ac) return;
  const now = ac.currentTime;
  if (kind === 'blip') tone(ac, 660, now, 0.08, 0.06);
  else if (kind === 'talk') { tone(ac, 520, now, 0.1, 0.05); tone(ac, 780, now + 0.09, 0.12, 0.05); }
  else if (kind === 'pickup') { tone(ac, 880, now, 0.12, 0.08); tone(ac, 1174, now + 0.1, 0.16, 0.08); }
  else if (kind === 'chime') { tone(ac, 1046, now, 0.3, 0.07); tone(ac, 1318, now + 0.12, 0.3, 0.07); }
  else if (kind === 'song') {
    // Grandma's song: a music-box arpeggio, C major, twice through.
    const notes = [523, 659, 784, 1046, 784, 659, 880, 784, 659, 523, 587, 659];
    notes.forEach((f, i) => tone(ac, f, now + i * 0.22, 0.5, 0.07, 'triangle'));
  }
}
