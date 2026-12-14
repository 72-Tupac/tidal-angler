// Tidal Angler — entry point. Wires the canvas, keyboard and mouse to the
// world simulation, routes market clicks, and runs the frame loop.

import { W, H, newGame, update, openMarket, sellAll, buyOrEquip, nextDay } from './world.js';
import { draw, hudButtons, marketLayout, finalLayout } from './render.js';
import { stageShot } from './shots.js';
import { startAmbient, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const shot = params.get('shot');

let g = newGame(seed);
if (shot) stageShot(g, shot);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

// The game world is 1280x720; letterbox it into whatever window we get.
function view() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2 };
}
function toWorld(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  const v = view();
  return { x: (px - v.ox) / v.scale, y: (py - v.oy) / v.scale };
}

const input = { held: false, pressed: false };
let spaceHeld = false;
let mouseHeld = false;

function refreshHeld() { input.held = spaceHeld || mouseHeld; }

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  startAmbient();
  if (e.code === 'Space') {
    e.preventDefault();
    if (!spaceHeld) input.pressed = true;
    spaceHeld = true;
    refreshHeld();
  } else if (e.code === 'KeyB') {
    toggleMarket();
  } else if (e.code === 'Escape' && g.state === 'market' && g.marketFrom === 'dock') {
    g.state = 'aim';
  } else if (e.code === 'KeyR' && g.state === 'final') {
    g = newGame(seed + Math.floor(Math.random() * 9999));
  }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') { spaceHeld = false; refreshHeld(); }
});

function toggleMarket() {
  if (g.state === 'market') {
    if (g.marketFrom === 'dock') { g.state = 'aim'; sfx.click(); }
  } else if (g.state === 'aim' || g.state === 'caught') {
    g.caughtCard = null;
    openMarket(g, 'dock');
    sfx.click();
  }
}

function hit(buttons, p) {
  return buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
}

canvas.addEventListener('pointerdown', (e) => {
  startAmbient();
  const p = toWorld(e);

  if (g.state === 'market') {
    const b = hit(marketLayout(g), p);
    if (!b) return;
    if (b.id === 'sell') {
      const total = sellAll(g);
      if (total > 0) { g.message = `Sold for ${total} coins.`; g.messageT = 3; }
    } else if (b.id === 'close') {
      if (g.marketFrom === 'dayend') {
        if (g.log.length > 0) sellAll(g); // the bell means sell, then sleep
        nextDay(g);
      } else {
        g.state = 'aim';
        sfx.click();
      }
    } else {
      g.message = buyOrEquip(g, b.kind, b.index);
      g.messageT = 3;
    }
    return;
  }
  if (g.state === 'final') {
    if (hit(finalLayout(), p)) g = newGame(seed + Math.floor(Math.random() * 9999));
    return;
  }
  if (hit(hudButtons(), p) && (g.state === 'aim' || g.state === 'caught')) {
    toggleMarket();
    return;
  }
  if (!mouseHeld) input.pressed = true;
  mouseHeld = true;
  refreshHeld();
});
addEventListener('pointerup', () => { mouseHeld = false; refreshHeld(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    g.t += dt; // staged scene: water and fish still breathe, rules frozen
  } else {
    update(g, dt, input);
  }
  input.pressed = false;

  const v = view();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1620';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  draw(ctx, g);

  if (g.message && g.message !== announced) {
    announced = g.message;
    status.textContent = g.message;
  }
  requestAnimationFrame(frame);
}
frame(performance.now()); // first paint immediately, before the next vsync
