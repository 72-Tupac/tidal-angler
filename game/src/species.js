// The fish of Tidal Lake, the tackle shop's stock, and the rules that decide
// which fish takes the bait. A fish cares about the hour, the tide, how far
// out the bobber landed, and what is on the hook — so where and when you cast
// is a real decision, not decoration.

export const SPECIES = [
  {
    id: 'minnow', name: 'Silver Minnow', kg: [0.05, 0.2], pricePerKg: 3, strength: 0.15,
    body: '#c8d6d2', belly: '#eef3ec', fin: '#9fb8b0', pattern: 'plain', length: 46,
    zones: { shallow: 3, mid: 1.5, deep: 0.4 }, hours: [6, 20], tide: 'any', baits: [1, 0.6, 0.3],
    blurb: 'Tiny, brave, and worth almost nothing.',
  },
  {
    id: 'crucian', name: 'Crucian Carp', kg: [0.3, 0.9], pricePerKg: 8, strength: 0.35,
    body: '#b98a4e', belly: '#e8cf9e', fin: '#8a5f30', pattern: 'scales', length: 78,
    zones: { shallow: 3.2, mid: 1.6, deep: 0.5 }, hours: [6, 11], tide: 'any', baits: [1.4, 1.2, 0.4],
    blurb: 'Dawn shallows are full of them.',
  },
  {
    id: 'perch', name: 'Ember Perch', kg: [0.4, 1.2], pricePerKg: 11, strength: 0.5,
    body: '#c96f3b', belly: '#f2d5a7', fin: '#8f4520', pattern: 'stripes', length: 84,
    zones: { shallow: 1.2, mid: 3, deep: 1.2 }, hours: [8, 18], tide: 'any', baits: [1.1, 0.7, 0.8],
    blurb: 'Striped, spiky, and it fights above its weight.',
  },
  {
    id: 'carp', name: 'Old Carp', kg: [1.2, 3.4], pricePerKg: 9, strength: 0.7,
    body: '#7d6a3f', belly: '#cbb98a', fin: '#57471f', pattern: 'scales', length: 118,
    zones: { shallow: 0.4, mid: 1.6, deep: 3.2 }, hours: [10, 17], tide: 'falling', baits: [0.8, 1.6, 0.5],
    blurb: 'Midday, deep water, and a long argument.',
  },
  {
    id: 'catfish', name: 'Whisker Catfish', kg: [1.5, 4.2], pricePerKg: 12, strength: 0.85,
    body: '#4c5a63', belly: '#a9b4b2', fin: '#33414a', pattern: 'whiskers', length: 128,
    zones: { shallow: 0.3, mid: 1.2, deep: 3 }, hours: [15, 20], tide: 'any', baits: [1.5, 0.4, 0.7],
    blurb: 'It does not run. It simply refuses.',
  },
  {
    id: 'eel', name: 'Moonlight Eel', kg: [0.8, 2.0], pricePerKg: 30, strength: 0.8,
    body: '#7fd4c9', belly: '#d9fff4', fin: '#3d9c90', pattern: 'glow', length: 150,
    zones: { shallow: 0.6, mid: 2.2, deep: 2.4 }, hours: [17.5, 20], tide: 'rising', baits: [0.3, 0.2, 2.6],
    blurb: 'Only rides the dusk flood tide. It glows.',
  },
  {
    id: 'koi', name: 'Golden Koi', kg: [0.9, 2.4], pricePerKg: 45, strength: 0.65,
    body: '#f2b13c', belly: '#ffe9b8', fin: '#d17f1e', pattern: 'patches', length: 104,
    zones: { shallow: 1, mid: 1.4, deep: 1 }, hours: [6, 20], tide: 'any', baits: [0.25, 0.5, 1.8],
    blurb: 'The lake keeps one secret. This is it.',
  },
];

export const BAITS = [
  { name: 'Earthworm', price: 0, note: 'Honest bait. Everything nibbles.' },
  { name: 'Sweet Corn', price: 40, note: 'Carp cannot resist it.' },
  { name: 'Glow Lure', price: 120, note: 'Draws eel and koi from the dark.' },
];

export const RODS = [
  { name: 'Bamboo Rod', price: 0, cast: 1.0, reel: 1.0, note: 'Grandfather\'s. It bends, it holds.' },
  { name: 'Willow Rod', price: 90, cast: 1.18, reel: 1.25, note: 'Casts farther, reels faster.' },
  { name: 'Carbon Tide Rod', price: 220, cast: 1.38, reel: 1.55, note: 'Feather-light. Fish fear it.' },
];

export const LINES = [
  { name: 'Cotton Line', price: 0, capacity: 1.0, note: 'Snaps if you bully it.' },
  { name: 'Braided Line', price: 70, capacity: 1.35, note: 'Forgives a heavy hand.' },
  { name: 'Moonwire Line', price: 180, capacity: 1.8, note: 'Nearly unbreakable.' },
];

// Pick which fish bites, weighted by hour, tide, landing zone and bait.
// Returns { species, kg, value } or null when nothing is interested.
export function rollFish(rng, { hour, tide, zone, bait }) {
  const weights = SPECIES.map((s) => {
    if (hour < s.hours[0] || hour > s.hours[1]) return 0;
    let w = s.zones[zone] * s.baits[bait];
    if (s.tide !== 'any') w *= tide === s.tide ? 2.2 : 0.25;
    if (s.id === 'koi') w *= 0.16; // the secret stays rare
    if (s.id === 'eel') w *= 0.55;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  let pick = rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    pick -= weights[i];
    if (pick <= 0) { species = SPECIES[i]; break; }
  }
  // Weight skews small; the big ones are earned.
  const skew = Math.pow(rng(), 1.6);
  const kg = +(species.kg[0] + skew * (species.kg[1] - species.kg[0])).toFixed(2);
  const value = Math.max(1, Math.round(kg * species.pricePerKg));
  return { species, kg, value };
}

export function zoneOf(x) {
  if (x < 660) return 'shallow';
  if (x < 920) return 'mid';
  return 'deep';
}
