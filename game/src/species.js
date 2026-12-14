// species.js — the Duskwater fish catalogue: where each species feeds, when it bites,
// how hard it fights, what it is worth, and the colours the artist draws it with.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1', depth: 0.32,
    blurb: 'Warm, weedy and forgiving. Small fish, quick bites.',
    water: ['#3f8f8a', '#1d5f63'], castMin: 0.35, castMax: 0.72,
  },
  {
    id: 'wharf', name: 'Lantern Wharf', key: '2', depth: 0.58,
    blurb: 'Posts, shade and dropped crumbs. A bit of everything.',
    water: ['#2f7fa8', '#174e74'], castMin: 0.45, castMax: 0.88,
  },
  {
    id: 'channel', name: 'Ember Channel', key: '3', depth: 0.9,
    blurb: 'Cold deep water past the markers. Slow bites, big fish.',
    water: ['#27618f', '#0e3358'], castMin: 0.62, castMax: 1.0,
  },
];

// rarity: 1 common … 5 legendary. fight: stamina + surge temper. hours: [from, to] in day
// fraction (0 = dawn, 1 = dusk) when the species feeds best; outside it, bites are rare.
export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 1, spots: ['reeds', 'wharf'], hours: [0, 1],
    kg: [0.05, 0.3], coins: 4, fight: 0.25, body: '#c98a4b', belly: '#f2d8ae', fin: '#8a5a2e', pattern: 'stripe', shape: 0.82 },
  { id: 'perch', name: 'Lantern Perch', rarity: 1, spots: ['reeds', 'wharf'], hours: [0, 0.85],
    kg: [0.2, 0.9], coins: 9, fight: 0.4, body: '#d9a441', belly: '#f7e3b0', fin: '#a86f24', pattern: 'bars', shape: 1.0 },
  { id: 'dace', name: 'Silver Dace', rarity: 2, spots: ['reeds', 'wharf', 'channel'], hours: [0.05, 0.7],
    kg: [0.15, 0.7], coins: 12, fight: 0.45, body: '#b9c9d4', belly: '#eef4f7', fin: '#7e97a6', pattern: 'shine', shape: 0.78 },
  { id: 'bream', name: 'Honey Bream', rarity: 2, spots: ['reeds', 'wharf'], hours: [0.15, 0.95],
    kg: [0.5, 1.8], coins: 18, fight: 0.55, body: '#c7a24e', belly: '#efdcab', fin: '#96742f', pattern: 'scales', shape: 1.18 },
  { id: 'trout', name: 'Ember Trout', rarity: 3, spots: ['wharf', 'channel'], hours: [0, 0.45],
    kg: [0.6, 2.6], coins: 34, fight: 0.85, body: '#7a9e7e', belly: '#f0d9b5', fin: '#c96f3f', pattern: 'spots', shape: 0.92 },
  { id: 'pike', name: 'Reed Pike', rarity: 3, spots: ['reeds', 'channel'], hours: [0.1, 0.8],
    kg: [1.2, 4.5], coins: 42, fight: 1.0, body: '#5d7d4a', belly: '#d8e2b8', fin: '#425c33', pattern: 'mottle', shape: 0.66 },
  { id: 'catfish', name: 'Wharf Catfish', rarity: 3, spots: ['wharf'], hours: [0.55, 1],
    kg: [1.5, 5.5], coins: 48, fight: 1.05, body: '#5b6472', belly: '#c9ced6', fin: '#3d434e', pattern: 'whiskers', shape: 1.02 },
  { id: 'koi', name: 'Paper Koi', rarity: 4, spots: ['reeds', 'wharf'], hours: [0.3, 0.75],
    kg: [0.8, 3.2], coins: 95, fight: 0.8, body: '#f3ede0', belly: '#ffffff', fin: '#e07840', pattern: 'patches', shape: 0.95 },
  { id: 'sturgeon', name: 'Channel Sturgeon', rarity: 4, spots: ['channel'], hours: [0.2, 1],
    kg: [4, 11], coins: 120, fight: 1.45, body: '#6e7f8c', belly: '#d5dde2', fin: '#4c5a66', pattern: 'plates', shape: 0.74 },
  { id: 'moonfish', name: 'Moonlit Opah', rarity: 4, spots: ['channel', 'wharf'], hours: [0.7, 1],
    kg: [2, 6.5], coins: 135, fight: 1.2, body: '#7d6bb0', belly: '#d9cfee', fin: '#e8b64c', pattern: 'moons', shape: 1.22 },
  { id: 'golden', name: 'Gilded Carp', rarity: 5, spots: ['reeds', 'wharf', 'channel'], hours: [0.35, 0.65],
    kg: [1, 3.8], coins: 260, fight: 1.1, body: '#f0b93c', belly: '#ffe9a8', fin: '#d18a1e', pattern: 'scales', shape: 1.05 },
  { id: 'leviathan', name: 'Old Lanternjaw', rarity: 5, spots: ['channel'], hours: [0.75, 1],
    kg: [9, 18], coins: 420, fight: 1.9, body: '#33566b', belly: '#a8c4c9', fin: '#f2a541', pattern: 'lantern', shape: 0.8 },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['', '#b8c4cc', '#7fc97f', '#5aa7e8', '#b07fe8', '#f2b63c'];

// Which species can bite here, now, with this lure? Returns weighted entries for the RNG.
export function biteTable(spotId, dayFraction, lureTier, castDepth) {
  const table = [];
  for (const fish of SPECIES) {
    if (!fish.spots.includes(spotId)) continue;
    const inHours = dayFraction >= fish.hours[0] && dayFraction <= fish.hours[1];
    let weight = Math.pow(0.42, fish.rarity - 1) * 100;
    if (!inHours) weight *= 0.08;
    // A longer cast reaches deeper water, where the heavy species cruise.
    weight *= 0.45 + castDepth * (0.35 + fish.rarity * 0.22);
    // Better lures flatter rare fish without making commons vanish.
    weight *= 1 + lureTier * 0.35 * (fish.rarity - 1);
    table.push({ fish, weight });
  }
  return table;
}

export function rollCatch(rng, spotId, dayFraction, lureTier, castDepth) {
  const picked = rng.weighted(biteTable(spotId, dayFraction, lureTier, castDepth)).fish;
  const t = Math.pow(rng.next(), 1.6); // most fish are modest; a few are whoppers
  const kg = picked.kg[0] + (picked.kg[1] - picked.kg[0]) * t;
  const coins = Math.round(picked.coins * (0.7 + t * 0.9));
  return { species: picked, kg: Math.round(kg * 100) / 100, coins, trophy: t > 0.9 };
}
