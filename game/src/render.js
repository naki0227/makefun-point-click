// Rendering: everything the eye sees, painted on one canvas.
// One clear job: turn the state into a picture. No game logic lives here.
import { COLOURS as C, DIALOGUE, HOTSPOTS, INVENTORY_H, INVENTORY_Y, SLOTS, TITLE, TOP_BAR, VIEW } from './config.js';
import { ITEMS, elapsedMs, formatTime, storyStage } from './state.js';
import { hotspotLabel } from './story.js';

// Deterministic sparkle positions, so every frame (and screenshot) agrees.
const SPARKS = [
  { x: 120, y: 120, p: 0.0 }, { x: 240, y: 280, p: 1.1 },
  { x: 390, y: 140, p: 2.0 }, { x: 540, y: 130, p: 0.7 },
  { x: 660, y: 380, p: 1.6 }, { x: 1000, y: 120, p: 2.6 },
  { x: 1150, y: 470, p: 0.4 }, { x: 180, y: 480, p: 1.9 },
  { x: 800, y: 340, p: 3.0 },
];
const FLAKES = Array.from({ length: 26 }, (_, i) => ({
  x: 96 + ((i * 67) % 160), y: 108 + ((i * 53) % 200), r: 1 + (i % 3) * 0.6, s: 6 + (i % 4) * 3,
}));
const MOTES = Array.from({ length: 18 }, (_, i) => ({
  x: 200 + ((i * 173) % 900), y: 120 + ((i * 97) % 420), r: 1 + (i % 2), p: i * 0.9,
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, size, colour) {
  ctx.fillStyle = colour;
  ctx.font = `500 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, cy);
  return cy;
}

function glow(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** The attic room: walls, floor, rug, beams and lamp light. */
function drawRoom(ctx, s) {
  const wall = ctx.createLinearGradient(0, 0, 0, 648);
  wall.addColorStop(0, C.wallTop);
  wall.addColorStop(0.6, C.wallMid);
  wall.addColorStop(1, C.wallBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 44, VIEW.width, 604);
  // Roof beams.
  ctx.fillStyle = C.woodDark;
  ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(210, 44); ctx.lineTo(0, 190); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 44); ctx.lineTo(1070, 44); ctx.lineTo(1280, 190); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 44, VIEW.width, 10);
  // Floor.
  const floor = ctx.createLinearGradient(0, 560, 0, 648);
  floor.addColorStop(0, C.floorTop);
  floor.addColorStop(1, C.floorBottom);
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, VIEW.width, 88);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW.width; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x - 24, 648); ctx.stroke();
  }
  // Rug under Mira and the desk.
  ctx.fillStyle = '#7a2e2e';
  ctx.beginPath(); ctx.ellipse(900, 612, 330, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(900, 612, 300, 20, 0, 0, Math.PI * 2); ctx.stroke();
  // Warm lamp glow from the right.
  glow(ctx, 1150, 300, 420, 'rgba(255,190,90,0.55)', 0.5);
  glow(ctx, 180, 200, 300, 'rgba(140,170,255,0.35)', 0.45);
  // Dust motes drifting in the light.
  ctx.fillStyle = 'rgba(255,230,170,0.5)';
  for (const m of MOTES) {
    const y = m.y + Math.sin(s.t * 0.4 + m.p) * 8;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(s.t + m.p);
    ctx.beginPath(); ctx.arc(m.x, y, m.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWindow(ctx, s) {
  const h = HOTSPOTS.window;
  ctx.fillStyle = C.woodDark;
  rr(ctx, h.x - 8, h.y - 8, h.w + 16, h.h + 16, 90);
  ctx.fill();
  const sky = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
  sky.addColorStop(0, C.nightDeep);
  sky.addColorStop(1, C.night);
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.moveTo(h.x, h.y + h.h);
  ctx.lineTo(h.x, h.y + 60);
  ctx.quadraticCurveTo(h.x + h.w / 2, h.y - 40, h.x + h.w, h.y + 60);
  ctx.lineTo(h.x + h.w, h.y + h.h);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 22; i += 1) {
    const sx = h.x + ((i * 53) % (h.w - 10)) + 5;
    const sy = h.y + ((i * 37) % 120) + 8;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(s.t * 0.8 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon.
  ctx.fillStyle = C.moon;
  ctx.beginPath(); ctx.arc(h.x + 140, h.y + 62, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,190,210,0.5)';
  ctx.beginPath(); ctx.arc(h.x + 130, h.y + 54, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(h.x + 148, h.y + 70, 4, 0, Math.PI * 2); ctx.fill();
  // Rooftops.
  ctx.fillStyle = '#0a1220';
  ctx.beginPath(); ctx.moveTo(h.x, h.y + h.h);
  ctx.lineTo(h.x, h.y + 190); ctx.lineTo(h.x + 60, h.y + 160);
  ctx.lineTo(h.x + 120, h.y + 195); ctx.lineTo(h.x + 196, h.y + 168);
  ctx.lineTo(h.x + h.w, h.y + 200); ctx.lineTo(h.x + h.w, h.y + h.h);
  ctx.closePath(); ctx.fill();
  // Snow.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const f of FLAKES) {
    const fy = h.y + ((f.y - h.y + s.t * f.s) % (h.h - 8));
    ctx.beginPath(); ctx.arc(f.x, fy, f.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Mullions.
  ctx.strokeStyle = C.woodDark;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(h.x + h.w / 2, h.y); ctx.lineTo(h.x + h.w / 2, h.y + h.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(h.x, h.y + h.h / 2); ctx.lineTo(h.x + h.w, h.y + h.h / 2); ctx.stroke();
  // Curtain.
  ctx.fillStyle = '#8e2f28';
  ctx.beginPath(); ctx.moveTo(h.x - 8, h.y - 8); ctx.quadraticCurveTo(h.x + 26, h.y + 110, h.x - 2, h.y + h.h + 8);
  ctx.lineTo(h.x + 22, h.y + h.h + 8); ctx.quadraticCurveTo(h.x + 44, h.y + 110, h.x + 16, h.y - 8); ctx.closePath(); ctx.fill();
}

function drawPortrait(ctx, s) {
  const h = HOTSPOTS.portrait;
  ctx.fillStyle = C.gold;
  rr(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 8);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  const bg = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
  bg.addColorStop(0, '#7d94b5');
  bg.addColorStop(1, '#4a5a72');
  ctx.fillStyle = bg;
  ctx.fillRect(h.x + 4, h.y + 4, h.w - 8, h.h - 8);
  // Grandma Rose: grey bun, shawl, kind eyes.
  ctx.fillStyle = '#d9c8a8';
  ctx.beginPath(); ctx.arc(h.x + 61, h.y + 62, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.arc(h.x + 61, h.y + 40, 24, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(h.x + 61, h.y + 34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c1e10';
  ctx.beginPath(); ctx.arc(h.x + 51, h.y + 62, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(h.x + 71, h.y + 62, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(h.x + 61, h.y + 74, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#6d4a7d';
  ctx.beginPath(); ctx.moveTo(h.x + 20, h.y + h.h - 4); ctx.quadraticCurveTo(h.x + 61, h.y + 96, h.x + 102, h.y + h.h - 4);
  ctx.lineTo(h.x + 102, h.y + h.h - 4); ctx.closePath(); ctx.fill();
  // Candle glow on the frame after the portrait is read.
  if (s.portraitRead) glow(ctx, h.x + 61, h.y + 80, 90, 'rgba(255,200,100,0.5)', 0.35);
  // Little plaque.
  ctx.fillStyle = C.goldDim;
  ctx.fillRect(h.x + 36, h.y + h.h - 16, 50, 10);
}

function drawBookshelf(ctx) {
  const h = HOTSPOTS.bookshelf;
  ctx.fillStyle = C.woodDark;
  ctx.fillRect(h.x - 8, h.y - 8, h.w + 16, h.h + 16);
  const cols = ['#7a3b2e', '#2e5d4b', '#31456b', '#8a6d2f', '#5d3a5e', '#96422e', '#3e6b34'];
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const sy = h.y + 12 + shelf * 108;
    ctx.fillStyle = '#2a1a0e';
    ctx.fillRect(h.x, sy, h.w, 96);
    for (let i = 0; i < 9; i += 1) {
      const bw = 16 + ((i * 7 + shelf * 13) % 10);
      const bx = h.x + 8 + i * 21;
      const bh = 62 + ((i * 11 + shelf * 7) % 26);
      ctx.fillStyle = cols[(i + shelf * 3) % cols.length];
      ctx.fillRect(bx, sy + 92 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,235,200,0.7)';
      ctx.fillRect(bx + 2, sy + 92 - bh + 8, bw - 4, 3);
    }
    ctx.fillStyle = C.woodMid;
    ctx.fillRect(h.x, sy + 92, h.w, 8);
  }
  // A clockmaker's globe on top.
  ctx.fillStyle = '#31456b';
  ctx.beginPath(); ctx.arc(h.x + 98, h.y - 2, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(h.x + 98, h.y - 2, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(h.x + 72, h.y - 2); ctx.lineTo(h.x + 124, h.y - 2); ctx.stroke();
  // Stand: a brass foot and a small stem holding the globe.
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(h.x + 98, h.y + 24); ctx.lineTo(h.x + 98, h.y + 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(h.x + 82, h.y + 36); ctx.lineTo(h.x + 114, h.y + 36); ctx.stroke();
}

function drawClock(ctx, s) {
  const h = HOTSPOTS.clock;
  // Case.
  ctx.fillStyle = C.woodDark;
  rr(ctx, h.x, h.y, h.w, h.h, 12);
  ctx.fill();
  ctx.fillStyle = C.woodMid;
  rr(ctx, h.x + 8, h.y + 8, h.w - 16, h.h - 16, 8);
  ctx.fill();
  // Face.
  const cx = h.x + h.w / 2;
  const cy = h.y + 92;
  ctx.fillStyle = C.cream;
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = C.ink;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(a) * 44, cy - Math.cos(a) * 44, i % 3 === 0 ? 3.5 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hands: stuck at three, or six once Mira sets it.
  const hourAngle = s.clockSet ? Math.PI : Math.PI / 2;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(hourAngle) * 26, cy - Math.cos(hourAngle) * 26); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - 38); ctx.stroke();
  ctx.fillStyle = C.goldDim;
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // Pendulum window and swinging pendulum.
  ctx.fillStyle = '#1d1208';
  rr(ctx, h.x + 24, h.y + 180, h.w - 48, h.h - 200, 8);
  ctx.fill();
  const swing = Math.sin(s.t * 1.6) * 0.35;
  const px = cx + Math.sin(swing) * 60;
  const py = h.y + 300;
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, h.y + 190); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
  // Hidden drawer, sprung open once the clock is set.
  if (s.clockSet) {
    ctx.fillStyle = C.woodLight;
    rr(ctx, h.x + 18, h.y + h.h - 52, h.w - 36, 34, 4);
    ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(cx, h.y + h.h - 35, 5, 0, Math.PI * 2); ctx.fill();
    glow(ctx, cx, h.y + h.h - 35, 60, 'rgba(255,210,110,0.6)', 0.4);
  }
}

function drawDesk(ctx, s) {
  const h = HOTSPOTS.desk;
  // Desk body.
  ctx.fillStyle = C.woodDark;
  ctx.fillRect(h.x - 6, h.y, h.w + 12, 18);
  ctx.fillStyle = C.woodMid;
  ctx.fillRect(h.x, h.y + 18, h.w, h.h - 18);
  // Drawer front.
  const dy = h.y + 34;
  ctx.fillStyle = s.drawerOpen ? '#241708' : C.woodLight;
  rr(ctx, h.x + 14, dy, h.w - 28, 66, 5);
  ctx.fill();
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 2;
  rr(ctx, h.x + 14, dy, h.w - 28, 66, 5);
  ctx.stroke();
  if (!s.drawerOpen) {
    // Music-note keyhole.
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(h.x + h.w / 2, dy + 30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(h.x + h.w / 2 - 2, dy + 30, 4, 12);
    ctx.beginPath(); ctx.arc(h.x + h.w / 2 + 10, dy + 26, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    glow(ctx, h.x + h.w / 2, dy + 33, 70, 'rgba(255,210,110,0.5)', 0.4);
  }
  // Inkwell, quill and a candle on top.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath(); ctx.arc(h.x + 30, h.y - 6, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e0cc';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(h.x + 30, h.y - 10); ctx.quadraticCurveTo(h.x + 60, h.y - 34, h.x + 88, h.y - 26); ctx.stroke();
  ctx.fillStyle = C.cream;
  ctx.fillRect(h.x + h.w - 44, h.y - 26, 12, 26);
  const flick = 0.7 + 0.3 * Math.sin(s.t * 9);
  glow(ctx, h.x + h.w - 38, h.y - 32, 40 * flick, 'rgba(255,180,80,0.7)', 0.55);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.ellipse(h.x + h.w - 38, h.y - 34, 4, 7 * flick, 0, 0, Math.PI * 2); ctx.fill();
}

function drawMusicBox(ctx, s) {
  const h = HOTSPOTS.musicbox;
  // Little round table.
  ctx.fillStyle = C.woodDark;
  ctx.beginPath(); ctx.ellipse(h.x + h.w / 2, h.y + h.h - 6, h.w / 2 + 8, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.woodMid;
  ctx.fillRect(h.x + h.w / 2 - 6, h.y + h.h - 4, 12, 72);
  ctx.beginPath(); ctx.ellipse(h.x + h.w / 2, h.y + h.h + 64, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  // The box itself: lacquered, brass-trimmed.
  const bx = h.x + 34;
  const by = h.y + 18;
  ctx.fillStyle = '#5d2a3a';
  rr(ctx, bx, by, 100, 62, 6);
  ctx.fill();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 3;
  rr(ctx, bx + 3, by + 3, 94, 56, 5);
  ctx.stroke();
  // Lid: closed, or standing open on its hinge with the song escaping.
  if (s.boxPlayed) {
    ctx.save();
    ctx.translate(bx + 12, by + 6);
    ctx.rotate(-1.12);
    ctx.fillStyle = '#6d3346';
    rr(ctx, -8, -62, 18, 62, 5);
    ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2;
    rr(ctx, -8, -62, 18, 62, 5);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(bx + 50, by + 26, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d2a3a';
    ctx.beginPath(); ctx.arc(bx + 50, by + 26, 9, 0, Math.PI * 2); ctx.fill();
    for (const n of s.notes) {
      ctx.globalAlpha = Math.max(0, n.life);
      text(ctx, '\u266A', n.x, n.y, 22, C.gold, 'center');
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#6d3346';
    rr(ctx, bx, by, 100, 14, 6);
    ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(bx + 50, by + 7, 5, 0, Math.PI * 2); ctx.fill();
    // Empty crank hole on the side.
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(bx + 96, by + 40, 5, 0, Math.PI * 2); ctx.fill();
  }
}

/** Mira: red scarf, dark bun, cream dress — readable by silhouette. */
function drawMira(ctx, s) {
  const h = HOTSPOTS.mira;
  const bob = Math.sin(s.t * 1.8) * 2;
  const cx = h.x + h.w / 2;
  const feet = h.y + h.h;
  ctx.save();
  ctx.translate(0, bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, feet + 2, 42, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Dress.
  ctx.fillStyle = C.dress;
  ctx.beginPath();
  ctx.moveTo(cx - 14, feet - 148);
  ctx.quadraticCurveTo(cx - 44, feet - 60, cx - 40, feet);
  ctx.lineTo(cx + 40, feet);
  ctx.quadraticCurveTo(cx + 44, feet - 60, cx + 14, feet - 148);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.scarf;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 40, feet - 18); ctx.lineTo(cx + 40, feet - 18); ctx.stroke();
  // Arms.
  ctx.strokeStyle = C.dress;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 12, feet - 138); ctx.lineTo(cx - 26, feet - 84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 12, feet - 138); ctx.lineTo(cx + 28, feet - 92); ctx.stroke();
  // Head and bun.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(cx, feet - 168, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2417';
  ctx.beginPath(); ctx.arc(cx, feet - 174, 25, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, feet - 196, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.scarf;
  ctx.beginPath(); ctx.arc(cx, feet - 196, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  // Eyes, smile.
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(cx - 9, feet - 168, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 9, feet - 168, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, feet - 160, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // The red scarf: her silhouette anchor, fluttering.
  const flutter = Math.sin(s.t * 2.4) * 4;
  ctx.fillStyle = C.scarf;
  ctx.beginPath();
  ctx.moveTo(cx - 22, feet - 148);
  ctx.quadraticCurveTo(cx, feet - 138, cx + 22, feet - 148);
  ctx.lineTo(cx + 18, feet - 128);
  ctx.quadraticCurveTo(cx, feet - 120, cx - 18, feet - 128);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 16, feet - 140);
  ctx.quadraticCurveTo(cx + 52, feet - 132 + flutter, cx + 58, feet - 112 + flutter);
  ctx.lineTo(cx + 44, feet - 106 + flutter);
  ctx.quadraticCurveTo(cx + 30, feet - 122, cx + 12, feet - 130);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** The always-on sparkles that say "this can be touched". */
function drawSparkles(ctx, s) {
  for (const sp of SPARKS) {
    const a = 0.25 + 0.45 * Math.abs(Math.sin(s.t * 1.4 + sp.p));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y - 6); ctx.lineTo(sp.x + 2, sp.y - 2); ctx.lineTo(sp.x + 6, sp.y);
    ctx.lineTo(sp.x + 2, sp.y + 2); ctx.lineTo(sp.x, sp.y + 6); ctx.lineTo(sp.x - 2, sp.y + 2);
    ctx.lineTo(sp.x - 6, sp.y); ctx.lineTo(sp.x - 2, sp.y - 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Hover ring + cursor label: the cursor says what answers back. */
function drawHover(ctx, s) {
  if (!s.hover || s.screen !== 'play') return;
  const h = HOTSPOTS[s.hover];
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -s.t * 20;
  rr(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 14);
  ctx.stroke();
  ctx.restore();
  glow(ctx, h.x + h.w / 2, h.y + h.h / 2, 90, 'rgba(255,210,110,0.5)', 0.25);
  const label = hotspotLabel(s.hover, s);
  ctx.font = '600 15px Georgia, serif';
  const w = ctx.measureText(label).width + 24;
  let lx = Math.min(Math.max(s.mouse.x + 14, 8), VIEW.width - w - 8);
  let ly = Math.max(s.mouse.y - 34, 52);
  ctx.fillStyle = 'rgba(30,20,10,0.92)';
  rr(ctx, lx, ly, w, 26, 13);
  ctx.fill();
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 1;
  rr(ctx, lx, ly, w, 26, 13);
  ctx.stroke();
  text(ctx, label, lx + 12, ly + 18, 15, '#ffe9a8');
}

function drawTopBar(ctx, s, now) {
  ctx.fillStyle = 'rgba(24,16,8,0.85)';
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR);
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, TOP_BAR - 2, VIEW.width, 2);
  text(ctx, TITLE, 24, 29, 19, '#f7ead0', 'left', '700');
  const stage = storyStage(s);
  const stageNames = ['The quiet attic', 'Six o\u2019clock', 'The brass key', 'Grandma\u2019s letter', 'The song returns'];
  text(ctx, stageNames[stage], 640, 29, 15, '#d8b96a', 'center', '500');
  text(ctx, `Moves ${s.moves}  \u00b7  ${formatTime(elapsedMs(s, now))}`, 1256, 29, 15, '#e8dcc0', 'right', '500');
}

/** Inventory strip: wooden bar, slots, selected ring, item glyphs. */
function drawInventory(ctx, s) {
  ctx.fillStyle = '#2e1f10';
  ctx.fillRect(0, INVENTORY_Y, VIEW.width, INVENTORY_H);
  ctx.fillStyle = C.goldDim;
  ctx.fillRect(0, INVENTORY_Y, VIEW.width, 2);
  text(ctx, 'Satchel', 24, INVENTORY_Y + 46, 16, '#d8b96a', 'left', '600');
  for (let i = 0; i < SLOTS.length; i += 1) {
    const slot = SLOTS[i];
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, slot.x, slot.y, slot.s, slot.s, 8);
    ctx.fill();
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 2;
    rr(ctx, slot.x, slot.y, slot.s, slot.s, 8);
    ctx.stroke();
    const id = s.inventory[i];
    if (!id) continue;
    drawItemGlyph(ctx, id, slot.x + slot.s / 2, slot.y + slot.s / 2);
    if (s.selected === id) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 3;
      rr(ctx, slot.x - 3, slot.y - 3, slot.s + 6, slot.s + 6, 10);
      ctx.stroke();
    }
  }
  const hint = s.selected
    ? `Holding the ${ITEMS[s.selected].name} \u2014 click something to use it, or click it again to look closer.`
    : 'Click an object to pick it up, then click where it belongs.';
  text(ctx, hint, 760, INVENTORY_Y + 46, 14, '#b9a888', 'left', '500');
}

function drawItemGlyph(ctx, id, cx, cy) {
  if (id === 'key') {
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx - 8, cy, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 1, cy); ctx.lineTo(cx + 16, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 11, cy); ctx.lineTo(cx + 11, cy + 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 16, cy); ctx.lineTo(cx + 16, cy + 7); ctx.stroke();
  } else if (id === 'letter') {
    ctx.fillStyle = '#f4ead0';
    ctx.fillRect(cx - 13, cy - 16, 26, 32);
    ctx.strokeStyle = '#8a6d4a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 13, cy - 16, 26, 32);
    ctx.beginPath(); ctx.moveTo(cx - 13, cy - 16); ctx.lineTo(cx, cy - 2); ctx.lineTo(cx + 13, cy - 16); ctx.stroke();
    ctx.fillStyle = '#7a3b2e';
    ctx.beginPath(); ctx.arc(cx, cy + 8, 5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'crank') {
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 18, cy - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 18, cy - 12); ctx.lineTo(cx + 18, cy + 2); ctx.stroke();
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDialogue(ctx, s) {
  const line = s.dialogue[0];
  if (!line) return;
  const d = DIALOGUE;
  ctx.fillStyle = 'rgba(26,18,10,0.94)';
  rr(ctx, d.x, d.y, d.w, d.h, 12);
  ctx.fill();
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 2;
  rr(ctx, d.x, d.y, d.w, d.h, 12);
  ctx.stroke();
  // Speaker tag.
  ctx.fillStyle = C.scarf;
  rr(ctx, d.x + 16, d.y - 14, 150, 28, 14);
  ctx.fill();
  text(ctx, line.speaker, d.x + 91, d.y + 6, 15, '#fff', 'center', '700');
  const shown = line.text.slice(0, s.dialogueShown);
  wrapText(ctx, shown, d.x + 24, d.y + 44, d.w - 48, 26, 19, '#f7ead0');
  const done = s.dialogueShown >= line.text.length;
  if (done) {
    const bounce = Math.sin(s.t * 4) * 3;
    text(ctx, '\u25bc', d.x + d.w - 28, d.y + d.h - 12 + bounce, 14, C.gold, 'center');
  }
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(16,10,6,0.55)';
  ctx.fillRect(0, 44, VIEW.width, 604);
  text(ctx, 'A tiny point & click tale', 640, 218, 20, '#d8b96a', 'center', '500');
  text(ctx, 'Mira and the', 640, 300, 44, '#f7ead0', 'center', '700');
  text(ctx, 'Clockwork Attic', 640, 352, 44, '#f7ead0', 'center', '700');
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(440, 380); ctx.lineTo(840, 380); ctx.stroke();
  text(ctx, 'Grandma\u2019s music box has fallen silent. Tonight, on her birthday,', 640, 424, 18, '#e8dcc0', 'center', '500');
  text(ctx, 'Mira will make it sing again \u2014 if you help her find the way.', 640, 450, 18, '#e8dcc0', 'center', '500');
  const pulse = 0.65 + 0.35 * Math.sin(s.t * 2.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click anywhere to begin', 640, 516, 22, '#ffe9a8', 'center', '700');
  ctx.globalAlpha = 1;
  text(ctx, 'Mouse to look \u00b7 click to touch \u00b7 pick up objects and use them where they belong', 640, 556, 14, '#b9a888', 'center', '500');
}

function drawWin(ctx, s) {
  ctx.fillStyle = 'rgba(16,10,6,0.6)';
  ctx.fillRect(0, 44, VIEW.width, 604);
  const panel = { x: 340, y: 150, w: 600, h: 330 };
  ctx.fillStyle = 'rgba(30,20,10,0.96)';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 3;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.stroke();
  text(ctx, '\u266A  The Attic Sings Again  \u266A', 640, panel.y + 62, 30, '#ffe9a8', 'center', '700');
  wrapText(ctx, 'Mira found Grandma\u2019s last song, and the little attic is warm with it. Somewhere beyond the snow, Grandma is listening \u2014 and smiling.',
    panel.x + 48, panel.y + 116, panel.w - 96, 28, 18, '#f7ead0');
  text(ctx, `Solved in ${s.moves} moves  \u00b7  ${formatTime(s.wonAt - s.startedAt)}`, 640, panel.y + 252, 18, '#d8b96a', 'center', '600');
  const pulse = 0.65 + 0.35 * Math.sin(s.t * 2.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click to play again', 640, panel.y + 296, 18, '#ffe9a8', 'center', '700');
  ctx.globalAlpha = 1;
}

/** Paint one frame. `now` is performance.now() (or a staged value). */
export function render(ctx, s, now) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawRoom(ctx, s);
  drawWindow(ctx, s);
  drawPortrait(ctx, s);
  drawBookshelf(ctx);
  drawClock(ctx, s);
  drawDesk(ctx, s);
  drawMusicBox(ctx, s);
  drawMira(ctx, s);
  drawSparkles(ctx, s);
  drawHover(ctx, s);
  drawTopBar(ctx, s, now);
  drawInventory(ctx, s);
  drawDialogue(ctx, s);
  if (s.screen === 'title') drawTitle(ctx, s);
  if (s.screen === 'win') drawWin(ctx, s);
  const status = document.getElementById('status');
  if (status) {
    const line = s.dialogue[0];
    status.textContent = s.screen === 'title' ? `${TITLE}. Click to begin.`
      : s.screen === 'win' ? 'The attic sings again. Mira found Grandma\u2019s last song.'
      : line ? `${line.speaker}: ${line.text}` : TITLE;
  }
}
