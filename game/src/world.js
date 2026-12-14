// The lake, the clock, the tide, and every rule of the fight.
// Rendering lives in render.js; this file only decides what is true.

import { SPECIES, BAITS, RODS, LINES, rollFish, zoneOf } from './species.js';
import { sfx } from './audio.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;      // the surface line everything hangs from
export const DOCK_X = 268;       // end of the pier
export const ANGLER = { x: 196, y: WATER_Y };
export const DAY_START = 360;    // 06:00
export const DAY_END = 1200;     // 20:00, market bell
export const LAST_DAY = 3;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    rng,
    t: 0,
    day: 1,
    clock: DAY_START + 70, // first cast of day one, just after dawn
    coins: 25,
    gear: { rod: 0, line: 0, bait: 0 },
    owned: { rod: [true, false, false], line: [true, false, false], bait: [true, false, false] },
    log: [],               // today's catch, unsold: { species, kg, value }
    soldToday: 0,
    lifetimeEarned: 0,
    lifetimeCaught: 0,
    bestFish: null,
    state: 'aim',          // aim|charge|cast|wait|bite|fight|caught|market|final
    stateT: 0,
    power: 0,
    powerDir: 1,
    bobber: null,          // { x, y, vx, vy, landed }
    pendingFish: null,     // rolled when the bobber lands, bites after a wait
    waitT: 0,
    biteWindow: 0,
    fight: null,
    caughtCard: null,      // { species, kg, value, t }
    message: 'Hold SPACE or mouse to charge your cast. Release to throw.',
    messageT: 6,
    particles: [],
    ripples: [],
    ambient: Array.from({ length: 9 }, (_, i) => ({
      x: 380 + rng() * 820, y: WATER_Y + 46 + rng() * 190,
      dir: rng() < 0.5 ? -1 : 1, speed: 8 + rng() * 20,
      species: SPECIES[i % 5], scale: 0.55 + rng() * 0.6, phase: rng() * 9,
    })),
    marketFrom: 'dock',    // 'dock' (browsing) | 'dayend' (bell rang)
    finalNote: '',
  };
}

export const hourOf = (g) => g.clock / 60;

export function phaseOf(g) {
  const h = hourOf(g);
  if (h < 8) return 'dawn';
  if (h < 11) return 'morning';
  if (h < 15) return 'midday';
  if (h < 17.5) return 'afternoon';
  if (h < 19.4) return 'dusk';
  return 'night';
}

// Tide swings twice a day; the level lifts the surface a few pixels and the
// direction decides which fish ride in.
export function tideOf(g) {
  const a = ((g.clock - DAY_START) / (DAY_END - DAY_START)) * Math.PI * 2;
  const level = Math.sin(a - 0.6); // -1 low .. 1 high
  const rising = Math.cos(a - 0.6) > 0;
  return { level, dir: rising ? 'rising' : 'falling' };
}

export const surfaceY = (g) => WATER_Y + tideOf(g).level * 5;
export const todayWorth = (g) => g.log.reduce((s, f) => s + f.value, 0) + g.soldToday;
export const rodTip = (g) => {
  const bend = g.state === 'fight' && g.fight ? g.fight.tension * 46 : g.state === 'charge' ? g.power * 26 : 8;
  return { x: ANGLER.x + 188 - bend * 0.55, y: ANGLER.y - 188 + bend };
};

function say(g, text, secs = 3.2) { g.message = text; g.messageT = secs; }

function splash(g, x, y, n = 16, spread = 90) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (g.rng() - 0.5) * spread * 2, vy: -60 - g.rng() * 150,
      life: 0.5 + g.rng() * 0.5, r: 1.5 + g.rng() * 2.6,
    });
  }
  g.ripples.push({ x, y, r: 6, life: 1.4 });
}

function advanceClock(g, minutes) {
  g.clock += minutes;
  if (g.clock >= DAY_END && g.state !== 'market' && g.state !== 'final') {
    g.clock = DAY_END;
    openMarket(g, 'dayend');
  }
}

export function openMarket(g, from) {
  g.state = 'market';
  g.stateT = 0;
  g.marketFrom = from;
  g.fight = null;
  g.bobber = null;
  if (from === 'dayend') sfx.dayEnd();
}

function startCast(g) {
  const rod = RODS[g.gear.rod];
  const reach = 300 + g.power * 560 * rod.cast;
  const targetX = Math.min(1180, DOCK_X + reach);
  const tip = rodTip(g);
  const flight = 0.85 + g.power * 0.45;
  g.bobber = {
    x: tip.x, y: tip.y,
    vx: (targetX - tip.x) / flight,
    vy: (surfaceY(g) - tip.y) / flight - 0.5 * 620 * flight,
    landed: false, targetX,
  };
  g.state = 'cast';
  g.stateT = 0;
  sfx.cast();
  advanceClock(g, 14);
}

function bobberLands(g) {
  const b = g.bobber;
  b.landed = true;
  b.y = surfaceY(g);
  splash(g, b.x, b.y, 12, 55);
  sfx.plip();
  const zone = zoneOf(b.x);
  g.pendingFish = rollFish(g.rng, {
    hour: hourOf(g), tide: tideOf(g).dir, zone, bait: g.gear.bait,
  });
  // Better bait and the right water bite sooner.
  g.waitT = g.pendingFish ? 1.6 + g.rng() * 3.4 : 4.5 + g.rng() * 2;
  g.state = 'wait';
  g.stateT = 0;
  say(g, zone === 'shallow' ? 'Shallows. Something small is circling…'
    : zone === 'mid' ? 'Mid-water. Watch the bobber…'
    : 'Deep water. Big shadows down there…', 2.6);
}

function startFight(g) {
  const f = g.pendingFish;
  g.fight = {
    species: f.species, kg: f.kg, value: f.value,
    progress: 0.12, tension: 0.35, strain: 0, slack: 0,
    x: g.bobber.x, y: surfaceY(g) + 40, vx: 0,
    surgeT: 0.8 + g.rng() * 0.8, surging: 0, dir: g.rng() < 0.5 ? -1 : 1,
    creakT: 0, seen: false,
  };
  g.state = 'fight';
  g.stateT = 0;
  sfx.hook();
  sfx.splash(true);
  splash(g, g.fight.x, surfaceY(g), 26, 120);
  say(g, `Hooked! Hold to reel — ease off when the line screams red.`, 3.4);
}

function endFight(g, outcome) {
  const f = g.fight;
  g.fight = null;
  g.bobber = null;
  g.pendingFish = null;
  advanceClock(g, 16);
  if (outcome === 'caught') {
    g.log.push({ species: f.species, kg: f.kg, value: f.value });
    g.lifetimeCaught++;
    if (!g.bestFish || f.value > g.bestFish.value) g.bestFish = { species: f.species, kg: f.kg, value: f.value };
    g.caughtCard = { species: f.species, kg: f.kg, value: f.value, t: 0 };
    g.state = 'caught';
    g.stateT = 0;
    sfx.caught();
    splash(g, DOCK_X + 30, surfaceY(g), 20, 80);
    say(g, `${f.species.name} in the basket! ${f.kg.toFixed(2)} kg — worth ${f.value} coins.`, 3.6);
  } else if (outcome === 'snapped') {
    g.state = 'aim';
    sfx.snap();
    say(g, 'The line snapped! Reel in bursts — let it run when it surges.', 3.6);
  } else {
    g.state = 'aim';
    sfx.escape();
    say(g, 'It slipped the hook. Keep gentle pressure — never let the line go slack.', 3.6);
  }
  g.power = 0;
}

// One simulation step. input: { held, pressed } for the cast/reel button.
export function update(g, dt, input) {
  g.t += dt;
  g.stateT += dt;
  if (g.messageT > 0) g.messageT -= dt;

  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.ripples) { r.r += 46 * dt; r.life -= dt; }
  g.ripples = g.ripples.filter((r) => r.life > 0);
  for (const a of g.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x < 340) { a.x = 340; a.dir = 1; }
    if (a.x > 1240) { a.x = 1240; a.dir = -1; }
  }
  if (g.caughtCard) g.caughtCard.t += dt;

  switch (g.state) {
    case 'aim':
      if (input.pressed) { g.state = 'charge'; g.power = 0; g.powerDir = 1; }
      break;

    case 'charge':
      g.power += g.powerDir * dt * 0.85;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      if (!input.held) startCast(g);
      break;

    case 'cast': {
      const b = g.bobber;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 620 * dt;
      if (b.vy > 0 && b.y >= surfaceY(g)) bobberLands(g);
      break;
    }

    case 'wait': {
      const b = g.bobber;
      b.y = surfaceY(g) + Math.sin(g.t * 2.4) * 2.5;
      g.waitT -= dt;
      // Curious fish rings before the real bite.
      if (g.rng() < dt * 0.7) g.ripples.push({ x: b.x + (g.rng() - 0.5) * 70, y: surfaceY(g), r: 4, life: 1.1 });
      if (g.waitT <= 0) {
        if (g.pendingFish) {
          g.state = 'bite';
          g.stateT = 0;
          g.biteWindow = 0.95;
          splash(g, b.x, surfaceY(g), 18, 80);
          sfx.bite();
          say(g, 'BITE! Strike now!', 1.2);
        } else {
          g.bobber = null;
          g.state = 'aim';
          say(g, 'Nothing here. Try another hour, tide, or cast farther.', 3.4);
          advanceClock(g, 12);
        }
      }
      break;
    }

    case 'bite':
      g.biteWindow -= dt;
      if (input.pressed) startFight(g);
      else if (g.biteWindow <= 0) {
        g.bobber = null;
        g.pendingFish = null;
        g.state = 'aim';
        say(g, 'Too slow — it took the bait and left.', 3);
        advanceClock(g, 10);
      }
      break;

    case 'fight': {
      const f = g.fight;
      const rod = RODS[g.gear.rod];
      const line = LINES[g.gear.line];
      const strength = f.species.strength * (0.75 + f.kg / (f.species.kg[1] * 2));

      // The fish surges in bursts; reeling through a surge is how lines die.
      f.surgeT -= dt;
      if (f.surgeT <= 0) {
        f.surging = f.surging > 0 ? 0 : 0.55 + g.rng() * 0.5;
        f.surgeT = f.surging > 0 ? f.surging : 0.9 + g.rng() * 0.9;
        if (f.surging > 0) { f.dir = g.rng() < 0.65 ? 1 : -1; splash(g, f.x, surfaceY(g), 10, 70); }
      }
      const surge = f.surging > 0 ? strength * 0.85 : strength * 0.22;

      if (input.held) {
        f.tension += dt * (0.68 + surge * 1.25) / line.capacity;
        f.progress += dt * 0.145 * rod.reel * (1.25 - strength * 0.75) * (f.surging > 0 ? 0.35 : 1);
        f.slack = Math.max(0, f.slack - dt * 2);
        f.creakT -= dt;
        if (f.creakT <= 0 && f.tension > 0.45) { sfx.creak(f.tension); f.creakT = 0.22; }
      } else {
        f.tension -= dt * (0.85 - surge * 0.35);
        f.progress -= dt * 0.028 * strength;
        if (f.tension < 0.1) f.slack += dt; else f.slack = Math.max(0, f.slack - dt);
      }
      f.tension = Math.max(0, Math.min(1.25, f.tension));
      f.progress = Math.max(0, Math.min(1, f.progress));

      if (f.tension > 1) f.strain += dt; else f.strain = Math.max(0, f.strain - dt * 1.6);

      // Fish position: pulled toward the pier as progress grows, thrashing.
      const homeX = 430 + (1 - f.progress) * (g.bobber ? g.bobber.x - 430 : 420);
      f.x += (homeX + Math.sin(g.t * 3.1) * 26 * f.dir - f.x) * Math.min(1, dt * 2.2);
      const depth = 26 + (1 - f.progress) * 90 + Math.sin(g.t * 2.3) * 14;
      f.y += (surfaceY(g) + depth - f.y) * Math.min(1, dt * 2.6);
      if (f.y < surfaceY(g) + 34 && g.rng() < dt * 6) splash(g, f.x, surfaceY(g), 5, 60);
      if (f.progress > 0.55) f.seen = true;

      if (f.strain > 0.6) endFight(g, 'snapped');
      else if (f.slack > 2.6) endFight(g, 'escaped');
      else if (f.progress >= 1) endFight(g, 'caught');
      break;
    }

    case 'caught':
      if (g.stateT > 2.4 || input.pressed) {
        g.state = 'aim';
        g.caughtCard = null;
        if (g.clock >= DAY_END) openMarket(g, 'dayend');
      }
      break;

    default:
      break; // market / final are driven by clicks in main.js
  }
}

// ---- market actions (called from click handling) ----

export function sellAll(g) {
  const total = g.log.reduce((s, f) => s + f.value, 0);
  if (total <= 0) return 0;
  g.coins += total;
  g.soldToday += total;
  g.lifetimeEarned += total;
  g.log = [];
  sfx.coin();
  return total;
}

const STOCK = { rod: RODS, line: LINES, bait: BAITS };

export function buyOrEquip(g, kind, index) {
  const item = STOCK[kind][index];
  if (g.owned[kind][index]) {
    g.gear[kind] = index;
    sfx.click();
    return `${item.name} equipped.`;
  }
  if (g.coins < item.price) return `Need ${item.price} coins for the ${item.name}.`;
  g.coins -= item.price;
  g.owned[kind][index] = true;
  g.gear[kind] = index;
  sfx.coin();
  return `${item.name} bought and equipped!`;
}

export function nextDay(g) {
  if (g.day >= LAST_DAY) {
    g.state = 'final';
    g.stateT = 0;
    const best = g.bestFish;
    g.finalNote = best
      ? `Best catch: ${best.species.name}, ${best.kg.toFixed(2)} kg (${best.value} coins).`
      : 'The lake kept its secrets this time.';
    return;
  }
  g.day++;
  g.clock = DAY_START + 40;
  g.log = [];
  g.soldToday = 0;
  g.state = 'aim';
  say(g, `Day ${g.day}. Dawn on Tidal Lake — the shallows are stirring.`, 4);
}
