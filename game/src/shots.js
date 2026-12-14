// Staged scenes for the entry screenshots (?shot=cover|fight|catch|market).
// These set up real game state — same renderer, same HUD, same fish — frozen
// at the moment that best shows the game: a fish on the line, the counted
// catch in the log, and what the day is worth.

import { SPECIES } from './species.js';
import { surfaceY } from './world.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
const catchOf = (id, kg) => {
  const species = byId(id);
  return { species, kg, value: Math.max(1, Math.round(kg * species.pricePerKg)) };
};

function baseCatch(g) {
  g.log = [catchOf('crucian', 0.72), catchOf('perch', 0.94), catchOf('carp', 2.31)];
  g.lifetimeCaught = 11;
}

function fightScene(g, { clock, tension, progress, strain = 0, surging = 0 }) {
  g.clock = clock;
  g.state = 'fight';
  g.bobber = { x: 905, y: surfaceY(g), landed: true };
  const eel = byId('eel');
  g.fight = {
    species: eel, kg: 1.8, value: 54,
    progress, tension, strain, slack: 0,
    x: 758, y: surfaceY(g) + 30, vx: 0,
    surgeT: 1, surging, dir: 1, creakT: 0, seen: true,
  };
  // Frozen spray around the thrashing eel.
  for (let i = 0; i < 42; i++) {
    g.particles.push({
      x: 700 + g.rng() * 150, y: surfaceY(g) - g.rng() * 66,
      vx: (g.rng() - 0.5) * 60, vy: -40 - g.rng() * 90,
      life: 0.4 + g.rng() * 0.7, r: 1.6 + g.rng() * 3,
    });
  }
  for (let i = 0; i < 4; i++) g.ripples.push({ x: 758, y: surfaceY(g), r: 22 + i * 30, life: 1.2 - i * 0.22 });
  g.message = '';
  g.messageT = 0;
}

export function stageShot(g, name) {
  g.t = 12.4;
  if (name === 'cover') {
    g.day = 2;
    g.coins = 148;
    g.gear = { rod: 1, line: 1, bait: 2 };
    g.owned = { rod: [true, true, false], line: [true, true, false], bait: [true, true, true] };
    baseCatch(g);
    fightScene(g, { clock: 18 * 60 + 35, tension: 0.72, progress: 0.64, surging: 0.6 });
  } else if (name === 'fight') {
    g.day = 2;
    g.coins = 148;
    g.gear = { rod: 1, line: 1, bait: 2 };
    g.owned = { rod: [true, true, false], line: [true, true, false], bait: [true, true, true] };
    baseCatch(g);
    g.log.push(catchOf('catfish', 2.87));
    fightScene(g, { clock: 18 * 60 + 52, tension: 0.94, progress: 0.47, strain: 0.32, surging: 0.6 });
  } else if (name === 'catch') {
    g.day = 1;
    g.clock = 17 * 60 + 42;
    g.coins = 96;
    g.gear = { rod: 0, line: 1, bait: 2 };
    g.owned = { rod: [true, false, false], line: [true, true, false], bait: [true, false, true] };
    baseCatch(g);
    const koi = catchOf('koi', 1.86);
    g.log.push(koi);
    g.state = 'caught';
    g.caughtCard = { ...koi, t: 0.9 };
    g.message = 'Golden Koi in the basket! 1.86 kg — worth 84 coins.';
    g.messageT = 4;
    for (let i = 0; i < 26; i++) {
      g.particles.push({
        x: 268 + (g.rng() - 0.5) * 90, y: surfaceY(g) - g.rng() * 54,
        vx: (g.rng() - 0.5) * 70, vy: -50 - g.rng() * 80,
        life: 0.4 + g.rng() * 0.6, r: 1.6 + g.rng() * 2.6,
      });
    }
  } else if (name === 'market') {
    g.day = 2;
    g.clock = 20 * 60;
    g.coins = 214;
    g.gear = { rod: 1, line: 1, bait: 2 };
    g.owned = { rod: [true, true, false], line: [true, true, false], bait: [true, true, true] };
    g.log = [
      catchOf('crucian', 0.72), catchOf('perch', 0.94), catchOf('carp', 2.31),
      catchOf('catfish', 2.87), catchOf('eel', 1.8), catchOf('perch', 1.12),
    ];
    g.state = 'market';
    g.marketFrom = 'dayend';
    g.message = '';
    g.messageT = 0;
  }
  return g;
}
