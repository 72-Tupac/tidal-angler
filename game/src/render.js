// Painting Tidal Lake: dawn mist, dusk gold, rippled reflections, a bent rod,
// and a HUD that always shows the clock, the tide, the catch and what the
// day is worth. Everything is canvas paths and gradients — no images.

import { W, H, WATER_Y, DOCK_X, ANGLER, phaseOf, tideOf, surfaceY, todayWorth, rodTip, hourOf } from './world.js';
import { BAITS, RODS, LINES } from './species.js';

// ---------- palette by hour ----------
const KEYS = [
  { h: 6,    sky: ['#2e4468', '#7d6a8a', '#e8a37c'], sun: '#ffd9a0', water: ['#3d5a72', '#16283a'], hill: ['#4a5570', '#2f3d55'], mist: 0.34 },
  { h: 8,    sky: ['#5d8fb8', '#a8c4d4', '#f2d8ae'], sun: '#fff0c4', water: ['#4d7d96', '#1d3a4e'], hill: ['#6d87a0', '#42586e'], mist: 0.18 },
  { h: 12,   sky: ['#4f97c9', '#9fd0e8', '#e6f2e4'], sun: '#fff7d6', water: ['#3f86a3', '#17425c'], hill: ['#7ba3b5', '#4d7186'], mist: 0.05 },
  { h: 16,   sky: ['#5d84b5', '#c9b18e', '#f4c98b'], sun: '#ffe3a1', water: ['#48748c', '#1a3648'], hill: ['#6d7d94', '#3e5068'], mist: 0.1 },
  { h: 18.6, sky: ['#3c3a63', '#a85f6d', '#f49a52'], sun: '#ffb347', water: ['#4a5a78', '#1c2c42'], hill: ['#524a6e', '#322e4e'], mist: 0.16 },
  { h: 20,   sky: ['#141c38', '#2c3358', '#5d4a63'], sun: '#f4ead2', water: ['#2c3e5c', '#101c2e'], hill: ['#2c3350', '#1a2138'], mist: 0.22 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t, alpha = 1) {
  const A = hexRgb(a), B = hexRgb(b);
  const [r, g, bl] = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgba(${r},${g},${bl},${alpha})`;
}
function palette(g) {
  const h = Math.max(6, Math.min(20, hourOf(g)));
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)));
  return {
    sky: a.sky.map((c, j) => mix(c, b.sky[j], t)),
    sun: mix(a.sun, b.sun, t),
    sunSoft: mix(a.sun, b.sun, t, 0.33),
    water: a.water.map((c, j) => mix(c, b.water[j], t)),
    hill: a.hill.map((c, j) => mix(c, b.hill[j], t)),
    mist: a.mist + (b.mist - a.mist) * t,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(16,34,44,${alpha})`;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

// ---------- fish portrait ----------
export function drawFish(ctx, x, y, len, angle, species, t = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  if (Math.cos(angle) < 0) { ctx.rotate(angle - Math.PI); ctx.scale(-1, 1); }
  else ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  const L = len, Hh = len * (species.pattern === 'glow' ? 0.16 : 0.34);
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;

  if (species.pattern === 'glow') {
    // Moonlight eel: a ribbon of light with a fin fringe.
    ctx.shadowColor = '#7ff2dd';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = -L / 2 + (i / 24) * L;
      const py = Math.sin(i * 0.55 + t * 6) * Hh * 0.9 * (1 - i / 30);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.lineWidth = Hh * 1.15;
    ctx.lineCap = 'round';
    ctx.strokeStyle = species.body;
    ctx.stroke();
    ctx.lineWidth = Hh * 0.45;
    ctx.strokeStyle = species.belly;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#10303a';
    ctx.beginPath(); ctx.arc(L / 2 - 6, -2, 3, 0, 7); ctx.fill();
    ctx.restore();
    return;
  }

  // Tail
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-L * 0.26, -Hh * 0.85);
  ctx.quadraticCurveTo(-L * 0.16, 0, -L * 0.26, Hh * 0.85);
  ctx.closePath();
  ctx.fillStyle = species.fin;
  ctx.fill();
  ctx.restore();

  // Body
  const body = new Path2D();
  body.moveTo(-L * 0.46, 0);
  body.quadraticCurveTo(-L * 0.1, -Hh, L * 0.34, -Hh * 0.62);
  body.quadraticCurveTo(L * 0.52, -Hh * 0.2, L * 0.52, 0);
  body.quadraticCurveTo(L * 0.52, Hh * 0.2, L * 0.34, Hh * 0.62);
  body.quadraticCurveTo(-L * 0.1, Hh, -L * 0.46, 0);
  const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fill(body);

  ctx.save();
  ctx.clip(body);
  if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(60,40,10,0.35)';
    ctx.lineWidth = 1.4;
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.beginPath();
        ctx.arc(-L * 0.34 + col * L * 0.13 + (row % 2) * 6, row * Hh * 0.36, L * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(70,30,8,0.5)';
    for (let i = 0; i < 5; i++) {
      const sx = -L * 0.3 + i * L * 0.16;
      ctx.beginPath();
      ctx.moveTo(sx, -Hh);
      ctx.quadraticCurveTo(sx + 8, 0, sx, Hh);
      ctx.lineTo(sx + L * 0.07, Hh);
      ctx.quadraticCurveTo(sx + L * 0.07 + 8, 0, sx + L * 0.07, -Hh);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = 'rgba(255,246,220,0.85)';
    [[-0.22, -0.3, 0.16], [0.02, 0.25, 0.2], [0.24, -0.35, 0.13], [-0.02, -0.55, 0.11]].forEach(([px, py, r]) => {
      ctx.beginPath(); ctx.ellipse(px * L, py * Hh, r * L, r * L * 0.62, 0.4, 0, 7); ctx.fill();
    });
  }
  ctx.restore();

  // Dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.72);
  ctx.quadraticCurveTo(L * 0.05, -Hh * 1.35, L * 0.24, -Hh * 0.6);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.78, -L * 0.18, -Hh * 0.72);
  ctx.fill();
  ctx.save();
  ctx.translate(L * 0.14, Hh * 0.3);
  ctx.rotate(0.7 + wag * 0.6);
  ctx.beginPath();
  ctx.ellipse(0, Hh * 0.34, L * 0.07, Hh * 0.42, 0, 0, 7);
  ctx.fill();
  ctx.restore();

  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, s * Hh * 0.14);
      ctx.quadraticCurveTo(L * 0.72, s * Hh * 0.5, L * 0.9, s * Hh * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.46, s * Hh * 0.3);
      ctx.quadraticCurveTo(L * 0.64, s * Hh * 0.85, L * 0.78, s * Hh * 0.8);
      ctx.stroke();
    }
  }

  // Gill + eye
  ctx.strokeStyle = 'rgba(30,30,20,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.55, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.22, Math.max(3, L * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = '#16202a';
  ctx.beginPath(); ctx.arc(L * 0.415, -Hh * 0.22, Math.max(1.8, L * 0.026), 0, 7); ctx.fill();
  ctx.restore();
}

// ---------- scenery ----------
function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun (or moon) travels the arc of the day.
  const h = hourOf(g);
  const f = (h - 6) / 14;
  const sx = 240 + f * 820;
  const sy = WATER_Y - 40 - Math.sin(f * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.18, pal.sunSoft);
  glow.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, h > 19.2 ? 24 : 34, 0, 7); ctx.fill();
  if (h > 19.2) { // crescent shadow
    ctx.fillStyle = pal.sky[0];
    ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 21, 0, 7); ctx.fill();
  }

  // Clouds: soft lit ellipses drifting.
  ctx.fillStyle = 'rgba(255,244,226,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * (4 + i)) % 1500) - 110;
    const cy = 56 + (i % 3) * 52;
    for (const [ox, oy, r] of [[0, 0, 46], [42, 8, 34], [-44, 10, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.7, r * 0.52, 0, 0, 7); ctx.fill();
    }
  }

  // Hills, two layers, with a little lighthouse on the far shore.
  const ridge = (base, amp, seed, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fill();
  };
  ridge(WATER_Y - 46, 118, 1.7, pal.hill[0]);
  ridge(WATER_Y - 8, 62, 4.2, pal.hill[1]);

  // Pine silhouettes on the near shore.
  ctx.fillStyle = pal.hill[1];
  for (let i = 0; i < 14; i++) {
    const x = 560 + i * 52 + ((i * 37) % 23);
    const baseY = WATER_Y - 14 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 40;
    const ph = 34 + ((i * 29) % 30);
    ctx.beginPath();
    ctx.moveTo(x, baseY - ph);
    ctx.lineTo(x - 11, baseY);
    ctx.lineTo(x + 11, baseY);
    ctx.closePath();
    ctx.fill();
  }
  // Lighthouse
  const lx = 1128, ly = WATER_Y - 128;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 11, WATER_Y - 30); ctx.lineTo(lx - 7, ly); ctx.lineTo(lx + 7, ly); ctx.lineTo(lx + 11, WATER_Y - 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c65b4a';
  ctx.fillRect(lx - 9.4, ly + 26, 18.8, 15);
  ctx.fillRect(lx - 10.6, ly + 58, 21.2, 15);
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(lx - 8, ly - 12, 16, 12);
  if (h > 17.8 || h < 7) {
    const beam = ctx.createLinearGradient(lx, ly - 6, lx - 340, ly + 60);
    beam.addColorStop(0, 'rgba(255,230,160,0.4)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 6);
    ctx.lineTo(lx - 350, ly + 26 + Math.sin(g.t * 0.4) * 22);
    ctx.lineTo(lx - 350, ly + 96 + Math.sin(g.t * 0.4) * 22);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lx, ly - 6, 4.5, 0, 7); ctx.fill();

  // Mist bands hugging the water.
  for (let i = 0; i < 3; i++) {
    const my = WATER_Y - 26 - i * 30;
    const mg = ctx.createLinearGradient(0, my - 16, 0, my + 16);
    mg.addColorStop(0, 'rgba(255,246,232,0)');
    mg.addColorStop(0.5, `rgba(255,246,232,${pal.mist * (1 - i * 0.25)})`);
    mg.addColorStop(1, 'rgba(255,246,232,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, my - 16, W, 32);
  }
}

function drawWater(ctx, g, pal) {
  const sy = surfaceY(g);
  const grad = ctx.createLinearGradient(0, sy, 0, H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(0.25, pal.water[1]);
  grad.addColorStop(1, '#0a1826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, sy, W, H - sy);

  // Sun glitter path.
  const h = hourOf(g);
  const sx = 240 + ((h - 6) / 14) * 820;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const yy = sy + 8 + i * 5.6;
    const spread = 26 + i * 3.4;
    const xx = sx + Math.sin(i * 12.9898 + Math.floor(g.t * 2.4) * 0.7) * spread;
    const len = 14 + ((i * 53) % 42);
    ctx.strokeStyle = `rgba(255,${205 - i * 2},130,${Math.max(0, 0.34 - i * 0.007)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(xx - len / 2, yy); ctx.lineTo(xx + len / 2, yy); ctx.stroke();
  }
  ctx.restore();

  // Light rays under the surface.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#cfe8ff';
  for (let i = 0; i < 5; i++) {
    const rx = 420 + i * 180 + Math.sin(g.t * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, sy);
    ctx.lineTo(rx + 46, sy);
    ctx.lineTo(rx + 130, H);
    ctx.lineTo(rx + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Weed beds.
  ctx.strokeStyle = 'rgba(46,110,84,0.75)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 350 + i * 36 + ((i * 41) % 19);
    const hh = 44 + ((i * 31) % 66);
    const sway = Math.sin(g.t * 0.9 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hh * 0.6, x + sway, H - hh);
    ctx.stroke();
  }

  // Ambient fish, dim silhouettes with a hint of their colours.
  for (const a of g.ambient) {
    const bob = Math.sin(g.t * 1.3 + a.phase) * 6;
    drawFish(ctx, a.x, a.y + bob, a.species.length * a.scale, a.dir > 0 ? 0 : Math.PI, a.species, g.t + a.phase, 0.34);
  }

  // Surface sparkle line.
  ctx.strokeStyle = 'rgba(255,240,210,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = sy + Math.sin(x * 0.05 + g.t * 2.2) * 1.6;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Lily pads + reeds near the pier.
  for (const [x, r] of [[392, 26], [452, 19], [1058, 24], [1120, 17]]) {
    ctx.fillStyle = '#3d7a52';
    ctx.beginPath(); ctx.ellipse(x, sy + 4 + Math.sin(g.t * 1.8 + x) * 1.6, r, r * 0.32, 0, 0.25, Math.PI * 2 - 0.25); ctx.fill();
    ctx.fillStyle = '#f2a7bb';
    ctx.beginPath(); ctx.arc(x + r * 0.3, sy - 2, 5, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#2f5d46';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = 306 + i * 9;
    const hh = 58 + ((i * 23) % 44);
    const sway = Math.sin(g.t * 1.1 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, sy + 16);
    ctx.quadraticCurveTo(x + sway * 0.5, sy - hh * 0.6, x + sway, sy - hh);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a4a2b';
      ctx.beginPath(); ctx.ellipse(x + sway, sy - hh + 8, 3.6, 11, sway * 0.02, 0, 7); ctx.fill();
    }
  }

  // Ripples.
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(230,245,255,${Math.max(0, r.life * 0.4)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, r.r, r.r * 0.26, 0, 0, 7); ctx.stroke();
  }
}

function drawPierAndAngler(ctx, g) {
  const sy = surfaceY(g);
  // Posts + deck.
  ctx.fillStyle = '#5d4230';
  for (const x of [36, 128, 220, 258]) ctx.fillRect(x, sy - 6, 13, 96);
  const deck = ctx.createLinearGradient(0, sy - 16, 0, sy + 2);
  deck.addColorStop(0, '#9a6f4a');
  deck.addColorStop(1, '#6e4c30');
  ctx.fillStyle = deck;
  ctx.fillRect(0, sy - 16, DOCK_X + 14, 17);
  ctx.strokeStyle = 'rgba(50,30,16,0.55)';
  ctx.lineWidth = 1.6;
  for (let x = 8; x < DOCK_X + 10; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, sy - 16); ctx.lineTo(x, sy + 1); ctx.stroke();
  }
  // Lantern post.
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(52, sy - 118, 7, 104);
  ctx.fillRect(52, sy - 118, 34, 6);
  const lampGlow = ctx.createRadialGradient(84, sy - 98, 2, 84, sy - 98, 58);
  lampGlow.addColorStop(0, 'rgba(255,214,140,0.85)');
  lampGlow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(24, sy - 158, 120, 120);
  ctx.fillStyle = '#ffd98c';
  rr(ctx, 76, sy - 112, 16, 22, 4); ctx.fill();
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 2; ctx.stroke();

  // Tackle box + basket (basket fills with today's catch).
  ctx.fillStyle = '#38606e';
  rr(ctx, 96, sy - 44, 52, 30, 5); ctx.fill();
  ctx.fillStyle = '#2a4a56';
  rr(ctx, 96, sy - 44, 52, 10, 5); ctx.fill();
  const bx = 240, by = sy - 14;
  ctx.fillStyle = '#a87c4c';
  ctx.beginPath();
  ctx.moveTo(bx - 30, by - 34); ctx.lineTo(bx + 30, by - 34);
  ctx.lineTo(bx + 22, by); ctx.lineTo(bx - 22, by);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,28,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(bx - 29 + i * 2, by - 26 + i * 8); ctx.lineTo(bx + 29 - i * 2, by - 26 + i * 8); ctx.stroke();
  }
  g.log.slice(-4).forEach((f, i) => {
    drawFish(ctx, bx - 14 + i * 10, by - 38 - (i % 2) * 6, 44, -0.5 + i * 0.32, f.species, g.t + i);
  });
  if (g.log.length > 0) {
    ctx.fillStyle = '#ffe9bb';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`× ${g.log.length}`, bx + 42, by - 40);
  }

  // The angler: mustard coat, red scarf, wide hat.
  const ax = ANGLER.x, ay = sy - 14;
  const lean = g.state === 'fight' && g.fight ? -g.fight.tension * 7 : g.state === 'charge' ? -g.power * 9 : Math.sin(g.t * 1.2) * 1.6;
  ctx.save();
  ctx.translate(ax, ay);
  // legs + boots
  ctx.strokeStyle = '#33414e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(13, -4); ctx.stroke();
  ctx.fillStyle = '#3a2a1c';
  rr(ctx, -19, -9, 20, 9, 3); ctx.fill();
  rr(ctx, 5, -9, 20, 9, 3); ctx.fill();
  // coat
  ctx.translate(lean * 0.4, 0);
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, '#d9a441');
  coat.addColorStop(1, '#b07f2a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -46);
  ctx.quadraticCurveTo(-21, -96, -11, -114);
  ctx.quadraticCurveTo(2, -124, 15, -114);
  ctx.quadraticCurveTo(23, -92, 18, -46);
  ctx.quadraticCurveTo(0, -39, -17, -46);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,58,16,0.5)';
  ctx.fillRect(-2, -112, 4, 62);
  // scarf
  ctx.fillStyle = '#b8452f';
  rr(ctx, -11, -122, 26, 11, 5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -112); ctx.lineTo(-20 + Math.sin(g.t * 2.2) * 3, -84); ctx.lineTo(-6, -82); ctx.lineTo(-1, -110);
  ctx.closePath(); ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(3, -132, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d6e46';
  ctx.beginPath(); ctx.ellipse(3, -141, 25, 6.5, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -147, 14, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#31402a';
  ctx.fillRect(-12, -144, 28, 4.5);
  // arms to the rod handle
  ctx.strokeStyle = '#c08c33';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, -104); ctx.quadraticCurveTo(30, -94, 44, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -96); ctx.quadraticCurveTo(24, -82, 34, -72); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(45, -84, 6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(35, -71, 6, 0, 7); ctx.fill();
  ctx.restore();

  // Rod: a bent curve from hands to tip.
  const tip = rodTip(g);
  const hand = { x: ax + 44 + lean * 0.4, y: ay - 84 };
  const ctrl = { x: (hand.x + tip.x) / 2 + 26, y: (hand.y + tip.y) / 2 - 44 };
  ctx.strokeStyle = '#4a3524';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 26, ay - 62); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  // Reel
  ctx.fillStyle = '#8a93a0';
  ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 11, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d6672';
  ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 11, 3.6, 0, 7); ctx.fill();
  return tip;
}

function drawLineAndFish(ctx, g, tip) {
  const sy = surfaceY(g);
  let target = null;
  if (g.state === 'fight' && g.fight) target = { x: g.fight.x + g.fight.species.length * 0.4, y: g.fight.y };
  else if (g.bobber) target = { x: g.bobber.x, y: g.bobber.y };
  if (!target) return;

  const tension = g.state === 'fight' && g.fight ? g.fight.tension : 0.25;
  const sag = Math.max(0, 46 - tension * 60);
  ctx.strokeStyle = tension > 0.92 ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,240,0.88)';
  ctx.lineWidth = tension > 0.7 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();

  if (g.state === 'fight' && g.fight) {
    const f = g.fight;
    const angle = Math.PI - 0.32 + Math.sin(g.t * 5) * 0.13;
    drawFish(ctx, f.x, f.y, f.species.length * Math.min(1.08, 0.78 + f.kg / f.species.kg[1] * 0.4), angle, f.species, g.t);
    // Name tag once it breaks the surface.
    if (f.seen) {
      ctx.font = `bold 16px ${FONT}`;
      const label = `${f.species.name} · ${f.kg.toFixed(2)} kg`;
      const w = ctx.measureText(label).width + 22;
      panel(ctx, f.x - w / 2, f.y - 74, w, 30, 0.72);
      ctx.fillStyle = '#ffe9bb';
      ctx.textAlign = 'center';
      ctx.fillText(label, f.x, f.y - 53);
    }
  } else if (g.bobber) {
    const b = g.bobber;
    const dip = g.state === 'bite' ? 7 + Math.sin(g.t * 26) * 3 : 0;
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 7, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(40,40,40,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 7); ctx.lineTo(b.x, b.y + dip - 15); ctx.stroke();
    if (g.state === 'bite') {
      ctx.font = `bold 44px ${SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = 'rgba(90,40,0,0.8)';
      ctx.lineWidth = 5;
      const by = b.y - 44 + Math.sin(g.t * 14) * 4;
      ctx.strokeText('!', b.x, by);
      ctx.fillText('!', b.x, by);
    }
  }
}

function drawParticles(ctx, g) {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------
function clockText(g) {
  const hh = Math.floor(g.clock / 60);
  const mm = Math.floor(g.clock % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function hudButtons() {
  return [{ id: 'market', x: 1136, y: 12, w: 128, h: 38, label: 'Market  [B]' }];
}

function drawHud(ctx, g) {
  panel(ctx, 12, 12, 1256, 50, 0.72);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98c';
  ctx.font = `bold 25px ${SERIF}`;
  ctx.fillText('TIDAL ANGLER', 28, 46);
  ctx.fillStyle = 'rgba(255,233,187,0.75)';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('three days on the lake', 238, 45);

  const tide = tideOf(g);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d9';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`Day ${g.day} of 3   ·   ${clockText(g)} ${phaseOf(g)}   ·   Tide ${tide.dir === 'rising' ? '▲ rising' : '▼ falling'}`, 640, 45);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`◉ ${g.coins} coins`, 1120, 45);
  ctx.fillStyle = '#bfe6d8';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(`Basket × ${g.log.length}`, 980, 45);

  for (const b of hudButtons()) {
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = 'rgba(217,164,65,0.92)';
    ctx.fill();
    ctx.fillStyle = '#2c1e08';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 25);
  }

  // Today's log — always on screen, the day's worth in plain sight.
  const lx = 1006, ly = 74, lw = 262;
  const rows = Math.min(g.log.length, 7);
  const lh = 96 + rows * 27;
  panel(ctx, lx, ly, lw, lh, 0.74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98c';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText("TODAY'S LOG", lx + 16, ly + 27);
  ctx.fillStyle = 'rgba(255,243,217,0.65)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`${RODS[g.gear.rod].name} · ${BAITS[g.gear.bait].name}`, lx + 16, ly + 47);
  if (g.log.length === 0) {
    ctx.fillStyle = 'rgba(255,243,217,0.55)';
    ctx.font = `italic 14px ${FONT}`;
    ctx.fillText('No fish yet. The lake is waiting.', lx + 16, ly + 74);
  }
  g.log.slice(-7).forEach((f, i) => {
    const y = ly + 74 + i * 27;
    drawFish(ctx, lx + 30, y - 5, 38, 0, f.species, g.t + i);
    ctx.fillStyle = '#fff3d9';
    ctx.font = `13.5px ${FONT}`;
    ctx.fillText(f.species.name, lx + 56, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,243,217,0.8)';
    ctx.fillText(`${f.kg.toFixed(2)}kg`, lx + lw - 58, y);
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 14.5px ${FONT}`;
    ctx.fillText(`${f.value}◉`, lx + lw - 14, y);
    ctx.textAlign = 'left';
  });
  const ty = ly + lh - 16;
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.beginPath(); ctx.moveTo(lx + 14, ty - 20); ctx.lineTo(lx + lw - 14, ty - 20); ctx.stroke();
  ctx.fillStyle = '#ffe9bb';
  ctx.font = `bold 16.5px ${FONT}`;
  ctx.fillText("Today's worth", lx + 16, ty);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText(`${todayWorth(g)} coins`, lx + lw - 14, ty);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, g) {
  if (g.messageT <= 0 || !g.message) return;
  ctx.font = `600 19px ${FONT}`;
  const w = ctx.measureText(g.message).width + 40;
  const x = 640 - w / 2, y = 648;
  panel(ctx, x, y, w, 42, 0.8);
  ctx.fillStyle = '#fff3d9';
  ctx.textAlign = 'center';
  ctx.fillText(g.message, 640, y + 28);
}

function drawAim(ctx, g, tip) {
  if (g.state === 'aim') {
    ctx.fillStyle = 'rgba(255,243,217,0.85)';
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Hold SPACE / mouse — charge the cast', 28, 690);
    ctx.fillStyle = 'rgba(255,243,217,0.55)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText('Farther = deeper water, bigger fish.  B = market & shop', 28, 668);
  }
  if (g.state === 'charge') {
    // Arc preview + landing zone.
    const rod = RODS[g.gear.rod];
    const reach = 300 + g.power * 560 * rod.cast;
    const targetX = Math.min(1180, DOCK_X + reach);
    const sy = surfaceY(g);
    ctx.fillStyle = 'rgba(255,233,187,0.85)';
    for (let i = 1; i <= 14; i++) {
      const f = i / 15;
      const x = tip.x + (targetX - tip.x) * f;
      const y = tip.y + (sy - tip.y) * f - Math.sin(f * Math.PI) * (90 + g.power * 90);
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,217,77,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(targetX, sy + 3, 30, 8, 0, 0, 7); ctx.stroke();
    const zone = targetX < 660 ? 'SHALLOWS' : targetX < 920 ? 'MID-WATER' : 'DEEP WATER';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(zone, targetX, sy - 18);
    // Power bar.
    const bx = 330, by = 250, bh = 190;
    panel(ctx, bx - 8, by - 34, 58, bh + 52, 0.75);
    ctx.fillStyle = '#ffe9bb';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('POWER', bx + 21, by - 14);
    rr(ctx, bx + 8, by, 26, bh, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    const ph = bh * g.power;
    const pg = ctx.createLinearGradient(0, by + bh, 0, by);
    pg.addColorStop(0, '#7fd4a8');
    pg.addColorStop(0.65, '#ffd94d');
    pg.addColorStop(1, '#e85d3d');
    rr(ctx, bx + 8, by + bh - ph, 26, ph, 8);
    ctx.fillStyle = pg;
    ctx.fill();
  }
}

function drawFightHud(ctx, g) {
  if (g.state !== 'fight' || !g.fight) return;
  const f = g.fight;
  const x = 380, y = 596, w = 520;
  panel(ctx, x - 18, y - 58, w + 36, 118, 0.82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9bb';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(f.seen ? `${f.species.name} · ${f.kg.toFixed(2)} kg · ${f.value}◉` : 'Something big…', x, y - 30);
  // Progress to the pier.
  rr(ctx, x, y - 20, w, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(ctx, x, y - 20, w * f.progress, 12, 6);
  ctx.fillStyle = '#7fd4a8'; ctx.fill();
  ctx.fillStyle = 'rgba(255,243,217,0.7)';
  ctx.font = `12.5px ${FONT}`;
  ctx.fillText('to the pier →', x + w - 78, y - 24);
  // Tension meter with zones.
  const ty = y + 8;
  const zones = [[0, 0.1, '#5d7d96', 'SLACK'], [0.1, 0.68, '#58b07c', 'STEADY — hold to reel'], [0.68, 0.9, '#e8b13c', 'STRAINING'], [0.9, 1.12, '#d94f3d', 'DANGER']];
  for (const [a, b, color, label] of zones) {
    const zx = x + (a / 1.12) * w, zw = ((b - a) / 1.12) * w;
    rr(ctx, zx + 1, ty, zw - 2, 26, 6);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(20,26,20,0.85)';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    if (zw > 62) ctx.fillText(label, zx + zw / 2, ty + 17);
  }
  ctx.textAlign = 'left';
  const nx = x + Math.min(1.12, f.tension) / 1.12 * w;
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.moveTo(nx, ty - 8); ctx.lineTo(nx - 8, ty - 20); ctx.lineTo(nx + 8, ty - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 1.6, ty - 4, 3.2, 34);
  ctx.fillStyle = '#ffe9bb';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('LINE TENSION', x, ty + 48);
  if (f.strain > 0.12) {
    ctx.fillStyle = '#ff8a70';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⚠ RELEASE! The line is about to snap!', 640, ty + 48);
  } else if (f.slack > 0.7) {
    ctx.fillStyle = '#9fd0e8';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Too slack — reel gently or it slips away!', 640, ty + 48);
  } else if (f.surging > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('It surges — let it run!', 640, ty + 48);
  }
  ctx.textAlign = 'left';
}

function drawCaughtCard(ctx, g) {
  if (g.state !== 'caught' || !g.caughtCard) return;
  const c = g.caughtCard;
  const pop = Math.min(1, c.t * 3.2);
  const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(560, 330);
  ctx.scale(scale, scale);
  panel(ctx, -240, -128, 480, 256, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('★  CAUGHT  ★', 0, -92);
  drawFish(ctx, 0, -28, c.species.length * 1.55, Math.sin(g.t * 3) * 0.06, c.species, g.t);
  ctx.fillStyle = '#fff3d9';
  ctx.font = `bold 31px ${SERIF}`;
  ctx.fillText(c.species.name, 0, 52);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = '#bfe6d8';
  ctx.fillText(`${c.kg.toFixed(2)} kg`, -86, 86);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`worth ${c.value} coins`, 76, 86);
  ctx.fillStyle = 'rgba(255,243,217,0.72)';
  ctx.font = `italic 15.5px ${FONT}`;
  ctx.fillText(c.species.blurb, 0, 114);
  ctx.restore();
}

// ---------- market & final overlays ----------
export function marketLayout(g) {
  const buttons = [];
  const stock = [['rod', RODS], ['line', LINES], ['bait', BAITS]];
  stock.forEach(([kind, items], col) => {
    items.forEach((item, i) => {
      buttons.push({
        id: `buy:${kind}:${i}`, kind, index: i, item,
        x: 596 + col * 0, y: 0, w: 0, h: 0, // filled below
      });
    });
  });
  // Shop rows: three groups stacked on the right half.
  let y = 168;
  const laid = [];
  for (const [kind, items] of stock) {
    y += 22;
    items.forEach((item, i) => {
      laid.push({ id: `buy:${kind}:${i}`, kind, index: i, item, x: 668, y, w: 392, h: 34 });
      y += 38;
    });
    y += 4;
  }
  laid.push({ id: 'sell', x: 236, y: 580, w: 372, h: 46 });
  laid.push({ id: 'close', x: 668, y: 580, w: 392, h: 46 });
  return laid;
}

function drawMarket(ctx, g) {
  ctx.fillStyle = 'rgba(8,16,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 196, 56, 888, 592, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = `bold 33px ${SERIF}`;
  ctx.fillText(g.marketFrom === 'dayend' ? `Day ${g.day} — the market bell` : 'Dockside Fish Market', 640, 106);
  ctx.fillStyle = 'rgba(255,243,217,0.75)';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(g.marketFrom === 'dayend'
    ? 'Sell the day\'s catch, upgrade your tackle, then sleep.'
    : 'Sell your catch and upgrade your tackle. The fish keep biting till 20:00.', 640, 134);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`◉ ${g.coins} coins`, 1052, 106);
  ctx.textAlign = 'left';

  // Left: the log.
  ctx.fillStyle = '#ffe9bb';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`Today's log — ${g.log.length} fish`, 236, 182);
  if (g.log.length === 0) {
    ctx.fillStyle = 'rgba(255,243,217,0.55)';
    ctx.font = `italic 15.5px ${FONT}`;
    ctx.fillText(g.soldToday > 0 ? 'Basket sold. The lake still owes you fish.' : 'Nothing to sell yet.', 236, 218);
  }
  g.log.slice(-9).forEach((f, i) => {
    const y = 218 + i * 34;
    drawFish(ctx, 272, y - 6, 52, 0, f.species, g.t + i);
    ctx.fillStyle = '#fff3d9';
    ctx.font = `16px ${FONT}`;
    ctx.fillText(f.species.name, 312, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,243,217,0.8)';
    ctx.fillText(`${f.kg.toFixed(2)} kg`, 516, y);
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`${f.value}◉`, 588, y);
    ctx.textAlign = 'left';
  });
  if (g.log.length > 9) {
    ctx.fillStyle = 'rgba(255,243,217,0.6)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`…and ${g.log.length - 9} more in the basket`, 236, 218 + 9 * 34);
  }
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.beginPath(); ctx.moveTo(236, 538); ctx.lineTo(608, 538); ctx.stroke();
  ctx.fillStyle = '#ffe9bb';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText("Today's worth", 236, 564);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`${todayWorth(g)} coins`, 608, 564);
  ctx.textAlign = 'left';

  // Right: the shop.
  const groupNames = { rod: 'RODS — cast & reel', line: 'LINES — tension capacity', bait: 'BAIT — who bites' };
  let gy = 168;
  for (const kind of ['rod', 'line', 'bait']) {
    ctx.fillStyle = '#ffe9bb';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(groupNames[kind], 668, gy + 15);
    gy += 22 + 3 * 38 + 4;
  }
  for (const b of marketLayout(g)) {
    if (b.id === 'sell' || b.id === 'close') continue;
    const owned = g.owned[b.kind][b.index];
    const equipped = g.gear[b.kind] === b.index;
    const afford = g.coins >= b.item.price;
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = equipped ? 'rgba(88,176,124,0.85)' : owned ? 'rgba(70,110,130,0.85)' : afford ? 'rgba(217,164,65,0.9)' : 'rgba(90,90,90,0.55)';
    ctx.fill();
    ctx.fillStyle = equipped || owned ? '#f2fff6' : afford ? '#2c1e08' : 'rgba(255,255,255,0.6)';
    ctx.font = `bold 16.5px ${FONT}`;
    ctx.fillText(b.item.name, b.x + 14, b.y + 17);
    ctx.font = `13px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(b.item.note, b.x + 14, b.y + 31);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'right';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(equipped ? 'EQUIPPED' : owned ? 'Equip' : `${b.item.price}◉`, b.x + b.w - 14, b.y + 23);
    ctx.textAlign = 'left';
  }

  // Bottom buttons.
  const sellTotal = g.log.reduce((s, f) => s + f.value, 0);
  for (const b of marketLayout(g)) {
    if (b.id !== 'sell' && b.id !== 'close') continue;
    const isSell = b.id === 'sell';
    const enabled = !isSell || sellTotal > 0;
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = isSell ? (enabled ? '#d9a441' : 'rgba(120,110,90,0.5)') : '#58b07c';
    ctx.fill();
    ctx.fillStyle = isSell ? '#2c1e08' : '#0e2a1a';
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'center';
    const label = isSell
      ? (sellTotal > 0 ? `Sell all ${g.log.length} fish — ${sellTotal} coins` : 'Basket is empty')
      : g.marketFrom === 'dayend'
        ? (g.day >= 3 ? 'See the final tally →' : `Sleep — start Day ${g.day + 1} →`)
        : 'Back to the pier →';
    ctx.fillText(label, b.x + b.w / 2, b.y + 31);
    ctx.textAlign = 'left';
  }
}

export function finalLayout() {
  return [{ id: 'again', x: 490, y: 520, w: 300, h: 54 }];
}

function drawFinal(ctx, g) {
  ctx.fillStyle = 'rgba(8,16,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 120, 600, 470, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98c';
  ctx.font = `bold 38px ${SERIF}`;
  ctx.fillText('Three days on Tidal Lake', 640, 196);
  if (g.bestFish) drawFish(ctx, 640, 268, g.bestFish.species.length * 1.7, 0, g.bestFish.species, g.t);
  ctx.fillStyle = '#fff3d9';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`Fish caught: ${g.lifetimeCaught}`, 640, 356);
  ctx.fillText(`Coins earned at market: ${g.lifetimeEarned}`, 640, 392);
  ctx.fillText(`Coins in pocket: ${g.coins}`, 640, 428);
  ctx.fillStyle = 'rgba(255,243,217,0.8)';
  ctx.font = `italic 17px ${FONT}`;
  ctx.fillText(g.finalNote, 640, 470);
  for (const b of finalLayout()) {
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = '#d9a441';
    ctx.fill();
    ctx.fillStyle = '#2c1e08';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Fish another three days', 640, b.y + 35);
  }
  ctx.textAlign = 'left';
}

export function draw(ctx, g) {
  const pal = palette(g);
  drawSky(ctx, g, pal);
  drawWater(ctx, g, pal);
  const tip = drawPierAndAngler(ctx, g);
  drawLineAndFish(ctx, g, tip);
  drawParticles(ctx, g);
  drawAim(ctx, g, tip);
  drawHud(ctx, g);
  drawFightHud(ctx, g);
  drawCaughtCard(ctx, g);
  if (g.state !== 'fight') drawMessage(ctx, g);
  if (g.state === 'market') drawMarket(ctx, g);
  if (g.state === 'final') drawFinal(ctx, g);
}
