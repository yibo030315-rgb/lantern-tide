// Lantern Tide — rendering only. A 1280x720 stage: the living scene on the left
// (sky, pier, fisher, line, water with the fish in it) and the day's ledger always
// open on the right, so a single frame shows water, a line, a fish on the end of
// it, the counted catch and what the day is worth. Palettes follow the time of day.
import { GEAR, QUESTS, RARITY, RARITY_COL, SPOTS, TIMES } from './data.js';

export const W = 1280;
export const H = 720;
export const LEDGER_X = 968;
export const WATER_Y = 438;
export const PIER_Y = 452;
export const FISHER = { x: 218, y: PIER_Y };
export const ROD_TIP = { x: 356, y: 286 };

// Clickable chrome, shared with main.js so hit-testing matches the pixels.
export const BUTTONS = [
  { id: 'spot0', x: 24, y: 664, w: 128, h: 40, label: '1 · Pier' },
  { id: 'spot1', x: 160, y: 664, w: 128, h: 40, label: '2 · Cove' },
  { id: 'spot2', x: 296, y: 664, w: 128, h: 40, label: '3 · Reef' },
  { id: 'shop', x: 560, y: 664, w: 118, h: 40, label: '🛒 Shop (B)' },
  { id: 'log', x: 686, y: 664, w: 118, h: 40, label: '📒 Log (L)' },
  { id: 'help', x: 812, y: 664, w: 118, h: 40, label: '? Help (H)' },
];

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, col, align = 'left', weight = 600, font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = col;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// ---------------------------------------------------------------- fish shapes
export function drawFish(ctx, x, y, size, sp, dir = 1, flap = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * alpha >= 0 ? dir : dir, 1);
  ctx.globalAlpha = Math.abs(alpha);
  const L = size;                       // nose-to-tail length
  const deep = sp.shape === 2 ? 0.52 : sp.shape === 0 ? 0.42 : 0.3;
  const hgt = L * deep;
  const wag = Math.sin(flap) * L * 0.06;
  if (sp.shape === 3) {                 // eel: a sine ribbon
    ctx.strokeStyle = sp.body;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.lineWidth = hgt * (pass === 0 ? 0.42 : 0.2);
      ctx.strokeStyle = pass === 0 ? sp.body : sp.belly;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const px = L / 2 - (i / 20) * L;
        const py = Math.sin(flap * 1.4 - i * 0.55) * hgt * 0.55 * (i / 20);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#10202e';
    ctx.beginPath(); ctx.arc(L * 0.42, -hgt * 0.12, Math.max(2, L * 0.035), 0, 7); ctx.fill();
    ctx.restore();
    return;
  }
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.quadraticCurveTo(-L * 0.62, -hgt * 0.85 + wag, -L * 0.58, wag);
  ctx.quadraticCurveTo(-L * 0.62, hgt * 0.85 + wag, -L * 0.34, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.18, -hgt * 0.62, -L * 0.2, -hgt * 0.34);
  ctx.quadraticCurveTo(-L * 0.42, -hgt * 0.12, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.42, hgt * 0.12, -L * 0.2, hgt * 0.34);
  ctx.quadraticCurveTo(L * 0.18, hgt * 0.62, L * 0.5, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -hgt * 0.42);
  ctx.quadraticCurveTo(L * 0.04, -hgt * 0.72, L * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(L * 0.04, -hgt * 0.3, -L * 0.08, -hgt * 0.42);
  ctx.fill();
  ctx.globalAlpha *= 0.8;
  ctx.beginPath();
  ctx.ellipse(L * 0.06, hgt * 0.2, L * 0.085, hgt * 0.11, 0.7 + Math.sin(flap * 2) * 0.25, 0, 7);
  ctx.fill();
  ctx.globalAlpha = Math.abs(alpha);
  // markings: stripes, koi patches or speckles, by species flavour
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.18, -hgt * 0.62, -L * 0.2, -hgt * 0.34);
  ctx.quadraticCurveTo(-L * 0.42, 0, -L * 0.2, hgt * 0.34);
  ctx.quadraticCurveTo(L * 0.18, hgt * 0.62, L * 0.5, 0);
  ctx.clip();
  if (sp.id === 'perch' || sp.id === 'pike') {
    ctx.fillStyle = 'rgba(24,44,30,0.45)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.3 + i * L * 0.15, -hgt / 2, L * 0.055, hgt);
  } else if (sp.id === 'koi') {
    ctx.fillStyle = '#e0684a';
    [[0.22, -0.1, 0.16], [-0.05, 0.12, 0.2], [-0.28, -0.08, 0.13]].forEach(([px, py, r]) => {
      ctx.beginPath(); ctx.ellipse(px * L, py * hgt * 2, r * L, r * hgt, 0.4, 0, 7); ctx.fill();
    });
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 14; i++) {
      const px = (hash(i * 3 + sp.name.length) - 0.42) * L * 0.8;
      const py = (hash(i * 7 + 1) - 0.5) * hgt * 0.8;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, L * 0.018), 0, 7); ctx.fill();
    }
  }
  // gill curve
  ctx.strokeStyle = 'rgba(16,32,46,0.35)';
  ctx.lineWidth = Math.max(1.5, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, hgt * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();
  // eye + mouth
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -hgt * 0.14, Math.max(2.2, L * 0.034), 0, 7); ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(L * 0.372, -hgt * 0.14, Math.max(1.4, L * 0.02), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,46,0.55)';
  ctx.lineWidth = Math.max(1.5, L * 0.013);
  ctx.beginPath(); ctx.arc(L * 0.47, hgt * 0.06, L * 0.045, 0.4, 2.4); ctx.stroke();
  if (sp.id === 'catfish') {            // whiskers
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = Math.max(1.6, L * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, hgt * 0.08);
      ctx.quadraticCurveTo(L * 0.66, hgt * 0.08 + s * hgt * 0.3, L * 0.6, hgt * 0.08 + s * hgt * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------- the scene
function drawSky(ctx, G, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, time.sky[0]);
  grad.addColorStop(0.62, time.sky[1]);
  grad.addColorStop(1, time.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LEDGER_X, WATER_Y + 2);
  const night = time.id === 'night' || time.id === 'dusk';
  if (night) {
    for (let i = 0; i < 90; i++) {
      const x = hash(i) * LEDGER_X, y = hash(i + 200) * 300;
      ctx.globalAlpha = 0.25 + 0.65 * hash(i + 400) * (0.7 + 0.3 * Math.sin(G.t * 2 + i));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon with halo
  const sx = time.sun[0] * LEDGER_X, sy = time.sun[1] * WATER_Y + 40;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  halo.addColorStop(0, time.sunCol);
  halo.addColorStop(0.25, time.sunCol + '55');
  halo.addColorStop(1, time.sunCol + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = time.sunCol;
  ctx.beginPath(); ctx.arc(sx, sy, time.id === 'night' ? 26 : 34, 0, 7); ctx.fill();
  if (time.id === 'night') {
    ctx.fillStyle = time.sky[0];
    ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 22, 0, 7); ctx.fill();
  }
  // clouds drifting
  ctx.fillStyle = night ? 'rgba(30,44,80,0.75)' : 'rgba(255,252,246,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i + 9) * 1100 + G.t * (4 + i)) % 1120) - 80;
    const cy = 56 + hash(i + 30) * 150;
    const s = 0.7 + hash(i + 60) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(cx + 38 * s, cy + 5 * s, 44 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 40 * s, 12 * s, 0, 0, 7);
    ctx.fill();
  }
  // far headlands, two ridges
  const ridge = (base, amp, col, seed) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= LEDGER_X; x += 24) {
      const y = base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - hash(x + seed) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(LEDGER_X, WATER_Y);
    ctx.closePath(); ctx.fill();
  };
  ridge(WATER_Y - 66, 92, night ? '#16264a' : '#5d7d9c', 2.1);
  ridge(WATER_Y - 26, 58, night ? '#0e1c38' : '#3d5f7d', 5.7);
  // lighthouse on the right headland, beam at dusk/night
  const lx = 884, ly = WATER_Y - 96;
  ctx.fillStyle = night ? '#0e1c38' : '#3d5f7d';   // its rock
  ctx.beginPath();
  ctx.moveTo(lx - 52, WATER_Y + 2);
  ctx.quadraticCurveTo(lx - 30, WATER_Y - 34, lx, WATER_Y - 30);
  ctx.quadraticCurveTo(lx + 34, WATER_Y - 36, lx + 54, WATER_Y + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = night ? '#1c2c4e' : '#e8e2d4';
  ctx.fillRect(lx - 11, ly, 22, 96);
  ctx.fillStyle = '#c9503c';
  ctx.fillRect(lx - 11, ly + 22, 22, 15);
  ctx.fillRect(lx - 11, ly + 56, 22, 15);
  ctx.fillStyle = '#22314a';
  ctx.fillRect(lx - 14, ly - 12, 28, 13);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(lx, ly - 5, 6, 0, 7); ctx.fill();
  if (time.glow > 0.5) {
    const sweep = Math.sin(G.t * 0.35) * 0.5;
    ctx.save();
    ctx.translate(lx, ly - 5);
    ctx.rotate(2.75 + sweep);
    const beam = ctx.createLinearGradient(0, 0, 340, 0);
    beam.addColorStop(0, 'rgba(255,220,150,0.34)');
    beam.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(340, -34); ctx.lineTo(340, 34); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // gulls
  ctx.strokeStyle = night ? 'rgba(200,215,240,0.5)' : 'rgba(40,60,86,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = ((hash(i + 80) * 1000 + G.t * (11 + i * 2)) % 1060) - 40;
    const gy = 92 + hash(i + 90) * 120 + Math.sin(G.t * 1.6 + i * 2) * 7;
    const f = Math.sin(G.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + f);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + f);
    ctx.stroke();
  }
}

function drawWater(ctx, G, time) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, time.water[0]);
  grad.addColorStop(1, time.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, LEDGER_X, H - WATER_Y);
  // sun glitter path
  const sx = time.sun[0] * LEDGER_X;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + hash(i + 500) * (H - WATER_Y - 90);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sx + (hash(i + 600) - 0.5) * 2 * spread + Math.sin(G.t * 1.8 + i) * 5;
    ctx.globalAlpha = 0.1 + 0.3 * hash(i + 700);
    ctx.fillStyle = time.sunCol;
    rr(ctx, x - 14 - hash(i) * 20, y, 28 + hash(i) * 40, 3, 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moving wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 22 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= LEDGER_X; x += 16) {
      const yy = y + Math.sin(x * 0.03 + G.t * (1.4 + row * 0.16) + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // underwater silhouettes cruising
  for (let i = 0; i < 6; i++) {
    const speed = 9 + hash(i + 11) * 14;
    const dir = i % 2 ? 1 : -1;
    let x = (hash(i + 21) * 1100 + G.t * speed * dir) % 1120;
    if (x < -80) x += 1120;
    const y = WATER_Y + 78 + hash(i + 31) * 150 + Math.sin(G.t + i * 2) * 8;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#04101f';
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 + hash(i) * 26, 10 + hash(i) * 6, 0, 0, 7);
    ctx.moveTo(-30, 0); ctx.lineTo(-52, -13); ctx.lineTo(-52, 13); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // kelp / reeds by spot
  const spot = SPOTS[G.spot];
  ctx.lineCap = 'round';
  if (spot.id === 'cove') {
    for (let i = 0; i < 26; i++) {
      const x = 430 + hash(i + 41) * 500;
      const sway = Math.sin(G.t * 1.2 + i) * 7;
      ctx.strokeStyle = i % 3 ? 'rgba(74,130,80,0.85)' : 'rgba(110,160,92,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, H - 56);
      ctx.quadraticCurveTo(x + sway, WATER_Y + 60, x + sway * 1.7, WATER_Y - 26 - hash(i) * 42);
      ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#8a6a42'; rr(ctx, x + sway * 1.7 - 4, WATER_Y - 58 - hash(i) * 42, 8, 26, 4); ctx.fill(); }
    }
  } else {
    for (let i = 0; i < (spot.id === 'reef' ? 16 : 9); i++) {
      const x = 360 + hash(i + 51) * 570;
      const sway = Math.sin(G.t * 0.9 + i * 1.3) * 12;
      ctx.strokeStyle = 'rgba(46,120,110,0.5)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, H - 50);
      ctx.quadraticCurveTo(x + sway, H - 150, x - sway, H - 210 - hash(i) * 60);
      ctx.stroke();
    }
  }
  if (spot.id === 'reef') {             // lantern buoys marking the deep
    for (const bx of [560, 720, 868]) {
      const by = WATER_Y + 16 + Math.sin(G.t * 1.7 + bx) * 4;
      const glow = ctx.createRadialGradient(bx, by - 18, 2, bx, by - 18, 62);
      glow.addColorStop(0, 'rgba(255,196,96,0.75)');
      glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bx - 64, by - 82, 128, 128);
      ctx.fillStyle = '#a63d2e';
      ctx.beginPath(); ctx.ellipse(bx, by, 17, 9, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5a3a28'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by - 24); ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      rr(ctx, bx - 7, by - 38, 14, 16, 3); ctx.fill();
      ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // surface line
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(0, WATER_Y, LEDGER_X, 2);
}

function drawPier(ctx, G, time) {
  // posts into the water
  ctx.fillStyle = '#4a3524';
  for (const px of [36, 128, 220, 312]) ctx.fillRect(px, PIER_Y, 15, H - PIER_Y - 40);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const px of [36, 128, 220, 312]) ctx.fillRect(px, PIER_Y + 60, 15, 90);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7d5a38' : '#8a6540';
    ctx.fillRect(i * 42, PIER_Y - 13, 40, 13);
  }
  ctx.fillStyle = '#5f4228';
  ctx.fillRect(0, PIER_Y, 378, 7);
  // lantern posts with warm glow
  for (const px of [58, 366]) {
    ctx.fillStyle = '#3c2c1e';
    ctx.fillRect(px - 3, PIER_Y - 118, 7, 106);
    const ly = PIER_Y - 132;
    if (time.glow > 0.25) {
      const glow = ctx.createRadialGradient(px, ly, 2, px, ly, 86);
      glow.addColorStop(0, `rgba(255,196,96,${0.55 * time.glow})`);
      glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 88, ly - 88, 176, 176);
    }
    ctx.fillStyle = '#2c2118';
    rr(ctx, px - 13, ly - 17, 26, 34, 5); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    rr(ctx, px - 9, ly - 12, 18, 24, 4); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.ellipse(px, ly, 4.5, 8 + Math.sin(G.t * 7 + px) * 1.4, 0, 0, 7); ctx.fill();
  }
  // crate + bucket with the day's fish tails
  ctx.fillStyle = '#96683c';
  rr(ctx, 96, PIER_Y - 52, 56, 40, 3); ctx.fill();
  ctx.strokeStyle = '#6e4a28'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(96, PIER_Y - 32); ctx.lineTo(152, PIER_Y - 32); ctx.stroke();
  ctx.fillStyle = '#5d7d8c';
  ctx.beginPath();
  ctx.moveTo(258, PIER_Y - 44); ctx.lineTo(302, PIER_Y - 44);
  ctx.lineTo(296, PIER_Y - 4); ctx.lineTo(264, PIER_Y - 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fc6d8';
  ctx.beginPath(); ctx.ellipse(280, PIER_Y - 44, 22, 5, 0, 0, 7); ctx.fill();
  if (G.caught > 0) {
    ctx.fillStyle = '#e88a4a';
    for (let i = 0; i < Math.min(3, G.caught); i++) {
      const tx = 268 + i * 11, wag = Math.sin(G.t * 5 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(tx, PIER_Y - 44);
      ctx.lineTo(tx - 7 + wag, PIER_Y - 64);
      ctx.lineTo(tx + 8 + wag, PIER_Y - 62);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawFisher(ctx, G) {
  const { x, y } = FISHER;
  const fight = G.phase === 'fight';
  const lean = fight ? Math.min(0.34, G.tension * 0.3) : G.phase === 'charging' ? -G.power * 0.22 : 0.05;
  const bob = Math.sin(G.t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = '#233248';
  ctx.lineCap = 'round';
  // legs + boots
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-16, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(24, -6); ctx.stroke();
  ctx.fillStyle = '#17233a';
  rr(ctx, -30, -9, 24, 9, 4); ctx.fill();
  rr(ctx, 14, -11, 26, 9, 4); ctx.fill();
  ctx.save();
  ctx.rotate(lean);
  // coat
  const coat = ctx.createLinearGradient(0, -150, 0, -40);
  coat.addColorStop(0, '#d97b3f');
  coat.addColorStop(1, '#b45a28');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-21, -48);
  ctx.quadraticCurveTo(-26, -108, -12, -132);
  ctx.quadraticCurveTo(8, -144, 20, -130);
  ctx.quadraticCurveTo(28, -96, 22, -48);
  ctx.quadraticCurveTo(0, -40, -21, -48);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-22, -58, 45, 7);
  // head, hat, scarf
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(6, -152, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.ellipse(6, -164, 27, 8, -0.08, 0, 7); ctx.fill();
  rr(ctx, -9, -186, 31, 24, 8); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-9, -168, 31, 6);
  ctx.fillStyle = '#c9503c';
  rr(ctx, -8, -140, 30, 11, 5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -132); ctx.quadraticCurveTo(-24 + Math.sin(G.t * 3) * 4, -104, -16, -84);
  ctx.lineTo(-2, -88); ctx.quadraticCurveTo(-8, -110, 2, -130); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17233a';
  ctx.beginPath(); ctx.arc(15, -152, 2.6, 0, 7); ctx.fill();
  // arms to the rod grip
  const grip = { x: 52, y: -104 };
  ctx.strokeStyle = '#c96a34';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(14, -122); ctx.quadraticCurveTo(38, -112, grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#a8542a';
  ctx.beginPath(); ctx.moveTo(8, -112); ctx.quadraticCurveTo(30, -96, grip.x - 14, grip.y + 8); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 7, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  // rod: bends with tension / cast power; tip is where the line leaves
  const bend = fight ? G.tension * 46 : G.phase === 'charging' ? -G.power * 30 : 8 + Math.sin(G.t * 1.8) * 3;
  const gripW = { x: x + 52, y: y - 104 + bob };
  const tip = { x: ROD_TIP.x, y: ROD_TIP.y + bend * 0.55 };
  ctx.strokeStyle = '#3a2c20';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gripW.x - 26, gripW.y + 16);
  ctx.quadraticCurveTo(gripW.x + 66, gripW.y - 66 + bend * 0.2, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6e5136';
  ctx.beginPath();
  ctx.moveTo(gripW.x + 30, gripW.y - 38);
  ctx.quadraticCurveTo(gripW.x + 84, gripW.y - 78 + bend * 0.35, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(gripW.x + 4, gripW.y + 13, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5f34';
  ctx.beginPath(); ctx.arc(gripW.x + 4, gripW.y + 13, 4.5, 0, 7); ctx.fill();
  return tip;
}

function drawLineAndFish(ctx, G, tip) {
  const inWater = ['waiting', 'bite', 'fight', 'caught', 'casting'].includes(G.phase);
  if (!inWater && G.phase !== 'charging') return;
  let end = null;
  if (G.phase === 'charging') end = { x: tip.x + 6, y: tip.y + 44 + G.power * 26 };
  else if (G.phase === 'casting' || G.phase === 'waiting' || G.phase === 'bite') end = G.bobber;
  else if (G.fish) end = { x: G.fish.x + G.fish.dir * G.fish.size * 0.48, y: G.fish.y };
  if (!end) return;
  const taut = G.phase === 'fight';
  ctx.strokeStyle = taut ? 'rgba(255,246,220,0.95)' : 'rgba(240,248,255,0.75)';
  ctx.lineWidth = taut ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut || G.phase === 'casting') ctx.lineTo(end.x, end.y);
  else ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + 46, end.x, end.y);
  ctx.stroke();
  if (G.phase === 'waiting' || G.phase === 'bite' || G.phase === 'casting') {
    const b = G.bobber;
    const dip = G.phase === 'bite' ? 9 + Math.sin(G.t * 22) * 3 : Math.sin(G.t * 2.6) * 2.5;
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#22314a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 8); ctx.lineTo(b.x, b.y + dip - 20); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 22, 4, 0, 7); ctx.fill();
  }
  if ((G.phase === 'fight' || G.phase === 'caught') && G.fish) {
    const f = G.fish;
    // splash crown where the fish breaks the surface
    if (f.y < WATER_Y + 46) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * (0.12 + 0.76 * (i / 8));
        const len = 20 + hash(i + Math.floor(G.t * 9)) * 30;
        ctx.beginPath();
        ctx.moveTo(f.x, WATER_Y + 4);
        ctx.lineTo(f.x + Math.cos(a) * len, WATER_Y + 4 + Math.sin(a) * len * 0.75);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(f.x, WATER_Y + 6, f.size * 0.52, 9, 0, 0, 7); ctx.fill();
    }
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.tilt || 0);
    ctx.translate(-f.x, -f.y);
    drawFish(ctx, f.x, f.y, f.size, f.species, f.dir, G.t * (f.mood === 'run' ? 15 : 8));
    ctx.restore();
    // name plate on the fish: what is on the line, right where it fights
    const label = `${f.species.name} · ${f.kg.toFixed(2)} kg`;
    ctx.font = `700 19px ${FONT}`;
    const tw = ctx.measureText(label).width + 26;
    const px = Math.min(LEDGER_X - tw - 12, Math.max(12, f.x - tw / 2));
    const py = Math.max(96, f.y - f.size * 0.52 - 44);
    ctx.fillStyle = 'rgba(10,24,42,0.82)';
    rr(ctx, px, py, tw, 34, 17); ctx.fill();
    ctx.strokeStyle = RARITY_COL[f.species.rarity]; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, px + tw / 2, py + 18, 19, '#ffffff', 'center', 700);
  }
  // ripples + particles
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 * (1 - r.age / r.life))})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8 + r.age * 56, (8 + r.age * 56) * 0.3, 0, 0, 7); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ HUD + ledger
function drawHUD(ctx, G, time) {
  ctx.fillStyle = 'rgba(8,20,38,0.72)';
  rr(ctx, 16, 14, LEDGER_X - 32, 64, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '🏮 Lantern Tide', 34, 38, 27, '#ffe9bd', 'left', 800, SERIF);
  text(ctx, `${SPOTS[G.spot].name} · ${time.name} ${time.clock}`, 34, 64, 16.5, '#bcd4e8', 'left', 600);
  const stat = (x, label, value, col = '#ffffff') => {
    text(ctx, label, x, 32, 13.5, '#93aec6', 'center', 700);
    text(ctx, value, x, 58, 24, col, 'center', 800);
  };
  stat(512, 'DAY', String(G.day));
  stat(600, 'COINS', `◉ ${G.coins}`, '#ffd98a');
  stat(700, 'CAUGHT', `🐟 ${G.caught}`, '#a8e6b0');
  stat(806, 'CASTS LEFT', String(G.castsLeft));
  stat(904, 'BEST', G.bestKg ? `${G.bestKg.toFixed(1)} kg` : '—');
  // prompt ribbon: the one thing to do next, big enough to read at a glance
  if (G.prompt) {
    ctx.font = `800 25px ${FONT}`;
    const tw = ctx.measureText(G.prompt).width + 52;
    const x = (LEDGER_X - tw) / 2;
    ctx.fillStyle = G.phase === 'bite' ? 'rgba(190,52,36,0.92)' : 'rgba(10,28,50,0.85)';
    rr(ctx, x, 92, tw, 46, 23); ctx.fill();
    ctx.strokeStyle = G.phase === 'bite' ? '#ffd98a' : 'rgba(255,214,150,0.5)';
    ctx.lineWidth = 2.2; ctx.stroke();
    text(ctx, G.prompt, LEDGER_X / 2, 116, 25, '#ffffff', 'center', 800);
  }
  if (G.toast && G.toastAge < 3.4) {
    ctx.globalAlpha = Math.min(1, (3.4 - G.toastAge) / 0.7);
    ctx.font = `700 20px ${FONT}`;
    const tw = ctx.measureText(G.toast).width + 40;
    ctx.fillStyle = 'rgba(24,54,38,0.9)';
    rr(ctx, (LEDGER_X - tw) / 2, 148, tw, 38, 19); ctx.fill();
    text(ctx, G.toast, LEDGER_X / 2, 168, 20, '#d8f5dc', 'center', 700);
    ctx.globalAlpha = 1;
  }
  // fight meters: tension (the skill) + fish stamina + distance
  if (G.phase === 'fight' && G.fish) {
    const mx = 250, mw = 470, my = 606;
    ctx.fillStyle = 'rgba(8,20,38,0.8)';
    rr(ctx, mx - 18, my - 34, mw + 36, 92, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.stroke();
    text(ctx, G.fish.mood === 'run' ? '⚠ IT RUNS — ease off!' : G.fish.mood === 'rest' ? 'It rests — REEL NOW!' : 'TENSION — hold to reel, release to ease', mx + mw / 2, my - 14, 19, G.fish.mood === 'run' ? '#ffb59a' : '#ffe9bd', 'center', 800);
    // tension bar with safe zone
    ctx.fillStyle = '#22314a'; rr(ctx, mx, my, mw, 20, 10); ctx.fill();
    ctx.fillStyle = 'rgba(110,200,130,0.55)';
    ctx.fillRect(mx + mw * 0.32, my, mw * 0.4, 20);
    ctx.fillStyle = 'rgba(230,80,60,0.75)';
    ctx.fillRect(mx + mw * 0.86, my, mw * 0.14, 20);
    const tcol = G.tension > 0.86 ? '#ff5a44' : G.tension > 0.72 ? '#ffb04a' : '#7fd18a';
    ctx.fillStyle = tcol;
    rr(ctx, mx, my, Math.max(18, mw * Math.min(1, G.tension)), 20, 10); ctx.fill();
    text(ctx, 'LINE', mx + 8, my + 11, 13, '#0c1c30', 'left', 800);
    // stamina + distance
    ctx.fillStyle = '#22314a'; rr(ctx, mx, my + 28, mw * 0.58, 13, 7); ctx.fill();
    ctx.fillStyle = '#6ab8e8';
    rr(ctx, mx, my + 28, Math.max(12, mw * 0.58 * Math.max(0, G.fish.stamina)), 13, 7); ctx.fill();
    text(ctx, 'fish stamina', mx + 8, my + 35, 12.5, '#0c1c30', 'left', 800);
    ctx.fillStyle = '#22314a'; rr(ctx, mx + mw * 0.63, my + 28, mw * 0.37, 13, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    rr(ctx, mx + mw * 0.63, my + 28, Math.max(12, mw * 0.37 * (1 - Math.min(1, G.fish.dist / 100))), 13, 7); ctx.fill();
    text(ctx, `${Math.max(0, G.fish.dist).toFixed(0)} m to pier`, mx + mw * 0.63 + 8, my + 35, 12.5, '#0c1c30', 'left', 800);
  }
  if (G.phase === 'charging') {
    const mx = 330, mw = 320, my = 612;
    ctx.fillStyle = 'rgba(8,20,38,0.8)';
    rr(ctx, mx - 16, my - 30, mw + 32, 74, 16); ctx.fill();
    text(ctx, 'CAST POWER — release to throw!', mx + mw / 2, my - 10, 18, '#ffe9bd', 'center', 800);
    ctx.fillStyle = '#22314a'; rr(ctx, mx, my + 6, mw, 20, 10); ctx.fill();
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, '#7fd18a'); grad.addColorStop(0.65, '#ffd98a'); grad.addColorStop(1, '#ff7a5a');
    ctx.fillStyle = grad;
    rr(ctx, mx, my + 6, Math.max(18, mw * G.power), 20, 10); ctx.fill();
    // sweet spot: deeper water, rarer fish
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.strokeRect(mx + mw * 0.68, my + 3, mw * 0.2, 26);
    text(ctx, 'deep!', mx + mw * 0.78, my + 42, 14, '#ffffff', 'center', 800);
  }
  // bottom chrome: spots + shop/log/help
  for (const b of BUTTONS) {
    const active = (b.id === `spot${G.spot}`) || (b.id === G.overlay);
    const locked = b.id.startsWith('spot') && SPOTS[Number(b.id.slice(4))].unlock > G.coins && G.spot !== Number(b.id.slice(4)) && !G.unlocked[Number(b.id.slice(4))];
    ctx.fillStyle = active ? 'rgba(217,123,63,0.95)' : 'rgba(10,28,50,0.82)';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffd98a' : 'rgba(160,190,220,0.45)';
    ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, locked ? `🔒 ${b.label.split('· ')[1]} ${SPOTS[Number(b.id.slice(4))].unlock}◉` : b.label, b.x + b.w / 2, b.y + 21, 16.5, locked ? '#8aa4ba' : '#ffffff', 'center', 700);
  }
  // (controls live in the prompt ribbon and the H help panel; the bottom row
  // stays clean so spot / shop / log / help read at a glance)
}

function drawLedger(ctx, G) {
  const x = LEDGER_X;
  const grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#f7ecd2');
  grad.addColorStop(1, '#efe0bd');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x, 0, 5, H);
  // ruled lines
  ctx.strokeStyle = 'rgba(160,120,70,0.22)';
  ctx.lineWidth = 1;
  for (let y = 118; y < H - 120; y += 34) {
    ctx.beginPath(); ctx.moveTo(x + 18, y); ctx.lineTo(W - 16, y); ctx.stroke();
  }
  text(ctx, '📒 Catch Log', x + 24, 40, 29, '#4a3418', 'left', 800, SERIF);
  text(ctx, `Day ${G.day} · ${G.caught} fish counted`, x + 24, 72, 17, '#7a5c34', 'left', 600);
  // entries, newest last like a real ledger; show the latest seven
  const rows = G.log.slice(-7);
  let y = 108;
  if (!rows.length) {
    text(ctx, 'No fish yet today.', x + 24, y + 16, 18, '#8a6a42', 'left', 600, SERIF);
    text(ctx, 'The first one writes', x + 24, y + 44, 17, '#8a6a42', 'left', 600, SERIF);
    text(ctx, 'itself here…', x + 24, y + 70, 17, '#8a6a42', 'left', 600, SERIF);
  }
  for (const e of rows) {
    drawFish(ctx, x + 42, y + 17, 48, e.species, 1, 2.2);
    text(ctx, e.species.name, x + 74, y + 9, 16, '#3c2a12', 'left', 750);
    text(ctx, `${e.kg.toFixed(2)} kg · ${RARITY[e.species.rarity]}`, x + 74, y + 30, 14, '#8a6a42', 'left', 600);
    text(ctx, `${e.value}◉`, W - 30, y + 17, 18, '#9a6212', 'right', 800);
    y += 44;
  }
  // the day's worth, boxed like a total
  const ty = H - 196;
  ctx.fillStyle = '#4a3418';
  rr(ctx, x + 18, ty, W - x - 36, 84, 14); ctx.fill();
  text(ctx, "DAY'S WORTH", x + 36, ty + 24, 15, '#d8b988', 'left', 800);
  text(ctx, G.soldToday ? 'sold ✓' : 'press S to sell', W - 36, ty + 24, 14.5, '#d8b988', 'right', 700);
  text(ctx, `${G.dayWorth} coins`, x + 36, ty + 58, 31, '#ffd98a', 'left', 800, SERIF);
  // quest of the day
  const q = QUESTS[G.questIdx % QUESTS.length];
  const prog = Math.min(q.goal, G.questProg);
  text(ctx, '⭐ Harbour quest', x + 24, ty + 112, 17, '#4a3418', 'left', 800);
  text(ctx, `${prog}/${q.goal} · +${q.reward}◉`, W - 30, ty + 112, 15, '#6e4f28', 'right', 800);
  text(ctx, q.text, x + 24, ty + 138, 16, '#6e4f28', 'left', 600);
  ctx.fillStyle = 'rgba(120,90,50,0.3)';
  rr(ctx, x + 24, ty + 154, W - x - 54, 12, 6); ctx.fill();
  ctx.fillStyle = '#d97b3f';
  rr(ctx, x + 24, ty + 154, Math.max(10, (W - x - 54) * (prog / q.goal)), 12, 6); ctx.fill();
  // gear line: first word of each tier keeps it inside the ledger
  const gearLine = GEAR.map((g, i) => `${g.icon} ${g.tiers[G.gear[i]].name.split(' ')[0]}`).join('   ');
  text(ctx, gearLine, x + 24, H - 18, 14, '#7a5c34', 'left', 650);
}

function panel(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(5,14,28,0.62)';
  ctx.fillRect(0, 0, LEDGER_X, H);
  const x = 120, y = 84, w = LEDGER_X - 240, h = H - 168;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, title, x + w / 2, y + 44, 34, '#4a3418', 'center', 800, SERIF);
  if (subtitle) text(ctx, subtitle, x + w / 2, y + 80, 17, '#8a6a42', 'center', 600);
  return { x, y, w, h };
}

function drawOverlays(ctx, G) {
  if (!G.overlay) return;
  if (G.overlay === 'shop') {
    const p = panel(ctx, '🛒 Harbour Shop', `You hold ◉ ${G.coins} coins · sell the day's catch with S · B or Esc closes`);
    let y = p.y + 118;
    GEAR.forEach((g, gi) => {
      const tier = G.gear[gi];
      const next = g.tiers[tier + 1];
      const sel = G.shopSel === gi;
      ctx.fillStyle = sel ? '#f7e3bc' : '#ffffff';
      rr(ctx, p.x + 36, y, p.w - 72, 104, 16); ctx.fill();
      ctx.strokeStyle = sel ? '#d97b3f' : '#e0cda2'; ctx.lineWidth = sel ? 3.4 : 2; ctx.stroke();
      text(ctx, `${g.icon} ${g.name}`, p.x + 60, y + 30, 23, '#4a3418', 'left', 800);
      text(ctx, `now: ${g.tiers[tier].name}  ${'●'.repeat(tier + 1)}${'○'.repeat(3 - tier)}`, p.x + 60, y + 62, 17, '#7a5c34', 'left', 600);
      if (next) {
        text(ctx, `→ ${next.name}: ${next.blurb}`, p.x + 60, y + 88, 16.5, '#6e4f28', 'left', 600);
        const afford = G.coins >= next.cost;
        ctx.fillStyle = afford ? '#2e7d4f' : '#b8a888';
        rr(ctx, p.x + p.w - 196, y + 26, 136, 52, 14); ctx.fill();
        text(ctx, `Buy ${next.cost}◉`, p.x + p.w - 128, y + 53, 20, '#ffffff', 'center', 800);
      } else {
        text(ctx, '★ finest in the harbour', p.x + p.w - 60, y + 52, 19, '#9a6212', 'right', 800);
      }
      y += 118;
    });
    text(ctx, '↑ ↓ choose · Enter buy · the Reef spot itself unlocks for 380◉ (key 3)', p.x + p.w / 2, p.y + p.h - 30, 16.5, '#8a6a42', 'center', 700);
  } else if (G.overlay === 'log') {
    const p = panel(ctx, '📒 The Whole Logbook', `${G.caught} fish today · day's worth ${G.dayWorth} coins · species found ${G.found.size}/12 · L or Esc closes`);
    const rows = G.log.slice(-9).reverse();
    let y = p.y + 116;
    if (!rows.length) text(ctx, 'Nothing yet — the water is waiting.', p.x + p.w / 2, y + 40, 20, '#8a6a42', 'center', 600, SERIF);
    for (const e of rows) {
      drawFish(ctx, p.x + 92, y + 20, 74, e.species, 1, 2.2);
      text(ctx, e.species.name, p.x + 146, y + 12, 20, '#3c2a12', 'left', 750);
      text(ctx, `${e.species.note}`, p.x + 146, y + 36, 15.5, '#8a6a42', 'left', 600);
      text(ctx, `${e.kg.toFixed(2)} kg`, p.x + p.w - 150, y + 20, 19, '#4a3418', 'right', 700);
      text(ctx, `${e.value}◉`, p.x + p.w - 56, y + 20, 21, '#9a6212', 'right', 800);
      y += 50;
    }
  } else if (G.overlay === 'help') {
    const p = panel(ctx, 'How a Lantern Tide day works', 'H or Esc closes · everything plays with keyboard and mouse');
    const lines = [
      ['🎣 Cast', 'Hold SPACE or mouse — the power bar fills. Release in the white “deep!” zone for rarer fish.'],
      ['❗ Bite', 'Watch the bobber. When “!” flashes, press SPACE / click at once to hook. Too slow, it is gone.'],
      ['🐟 Fight', 'Hold to reel, release to ease. Keep tension out of the red or the line snaps.'],
      ['🌊 Runs & rests', 'When it RUNS, stop reeling. When it RESTS, reel hard. A/D or ←/→ follow its dashes.'],
      ['📍 Spots & time', 'Keys 1–3: Pier, Reedshadow Cove, Deep Lantern Reef. Every cast moves the clock;'],
      ['', 'dawn and lantern-night bring the rarest fish. 24 casts make a day.'],
      ['🛒 Money', 'Fish are counted and priced in the ledger. S sells the day, B buys rod / line / lure.'],
      ['⭐ Quest', 'One harbour quest a day pays a bonus. Better gear lands heavier, rarer fish.'],
    ];
    let y = p.y + 126;
    for (const [a, b] of lines) {
      if (a) text(ctx, a, p.x + 52, y, 19, '#4a3418', 'left', 800);
      text(ctx, b, p.x + 196, y, 17.5, '#5c4426', 'left', 600);
      y += 44;
    }
  } else if (G.overlay === 'dayend') {
    const p = panel(ctx, `🌙 Day ${G.day} is done`, 'The lanterns are lit. The ledger tells the story.');
    const lines = [
      ['Fish counted', String(G.caught)],
      ["Day's worth", `${G.dayWorth} coins${G.soldToday ? ' (sold ✓)' : ''}`],
      ['Heaviest fish', G.bestKg ? `${G.bestKg.toFixed(2)} kg` : '—'],
      ['Species found (all days)', `${G.found.size} / 12`],
      ['Coins in pocket', `◉ ${G.coins}`],
    ];
    let y = p.y + 150;
    for (const [a, b] of lines) {
      text(ctx, a, p.x + 90, y, 21, '#6e4f28', 'left', 650);
      text(ctx, b, p.x + p.w - 90, y, 23, '#4a3418', 'right', 800);
      y += 52;
    }
    ctx.fillStyle = '#d97b3f';
    rr(ctx, p.x + p.w / 2 - 170, y + 16, 340, 58, 16); ctx.fill();
    text(ctx, `▶ Start Day ${G.day + 1} (Enter)`, p.x + p.w / 2, y + 46, 22, '#ffffff', 'center', 800);
  } else if (G.overlay === 'caught' && G.lastCatch) {
    const e = G.lastCatch;
    ctx.fillStyle = 'rgba(5,14,28,0.45)';
    ctx.fillRect(0, 0, LEDGER_X, H);
    const w = 560, h = 330, x = (LEDGER_X - w) / 2, y = 150;
    ctx.fillStyle = '#fdf6e3';
    rr(ctx, x, y, w, h, 24); ctx.fill();
    ctx.strokeStyle = RARITY_COL[e.species.rarity]; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, '🎉 LANDED!', x + w / 2, y + 42, 32, '#4a3418', 'center', 800, SERIF);
    // celebratory fish, big
    const bob = Math.sin(G.t * 4) * 6;
    drawFish(ctx, x + w / 2, y + 138 + bob, 300, e.species, 1, G.t * 7);
    text(ctx, e.species.name, x + w / 2, y + 222, 29, '#3c2a12', 'center', 800);
    text(ctx, `${RARITY[e.species.rarity]} · ${e.kg.toFixed(2)} kg · worth ${e.value} coins`, x + w / 2, y + 256, 20, '#9a6212', 'center', 750);
    text(ctx, `“${e.species.note}”  —  counted in the log ✓`, x + w / 2, y + 290, 16.5, '#8a6a42', 'center', 600);
    // sparkles
    for (let i = 0; i < 22; i++) {
      const a = hash(i + 3) * Math.PI * 2;
      const r = 120 + hash(i + 8) * 130 + Math.sin(G.t * 3 + i) * 8;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(G.t * 5 + i * 2);
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(x + w / 2 + Math.cos(a) * r, y + 150 + Math.sin(a) * r * 0.55, 3.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function render(ctx, G) {
  const time = TIMES[G.timeIdx];
  drawSky(ctx, G, time);
  drawWater(ctx, G, time);
  drawPier(ctx, G, time);
  const tip = drawFisher(ctx, G);
  drawLineAndFish(ctx, G, tip);
  drawHUD(ctx, G, time);
  drawLedger(ctx, G);
  drawOverlays(ctx, G);
  if (G.flash > 0) {
    ctx.fillStyle = `rgba(255,240,210,${Math.min(0.35, G.flash)})`;
    ctx.fillRect(0, 0, LEDGER_X, H);
  }
}
