// tackle-shop.js — gear that changes the fishing, and the day's quest board.
// Rods reach farther and bow deeper, line forgives a surge, lures tempt rare fish,
// and a brighter lantern keeps the dusk bite alive.

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Pole', price: 0, note: 'Short casts, honest bend.' },
      { name: 'Wharf Caster', price: 120, note: '+18% cast reach, softer tip.' },
      { name: 'Ember Carbon', price: 340, note: '+38% reach, deep fighting curve.' },
      { name: 'Lanternjaw Special', price: 780, note: '+60% reach. Built for legends.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'spool',
    tiers: [
      { name: 'Twine', price: 0, note: 'Snaps if you bully a surge.' },
      { name: 'Braided Silk', price: 90, note: 'Tension climbs 25% slower.' },
      { name: 'Channel Mono', price: 260, note: 'Tension climbs 45% slower.' },
      { name: 'Moonspun Filament', price: 620, note: 'Tension climbs 65% slower.' },
    ],
  },
  {
    id: 'lure', name: 'Lure', icon: 'lure',
    tiers: [
      { name: 'Bread Crust', price: 0, note: 'The minnows approve.' },
      { name: 'Copper Spoon', price: 80, note: 'Faster bites, rarer visitors.' },
      { name: 'Firefly Jig', price: 240, note: 'Rare fish come to look.' },
      { name: 'Gilded Moth', price: 560, note: 'Legends rise for it at dusk.' },
    ],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'Stub Candle', price: 0, note: 'Lights at last light.' },
      { name: 'Storm Lantern', price: 70, note: 'Lit from golden hour; +bite.' },
      { name: 'Harbour Lamp', price: 200, note: 'A pool of light fish gather in.' },
      { name: 'Dawnkeeper', price: 480, note: 'Dusk fishes like midday.' },
    ],
  },
];

export function gearStats(owned) {
  return {
    castReach: 1 + owned.rod * 0.19,
    tensionRate: 1 - owned.line * 0.22,
    biteSpeed: 1 + owned.lure * 0.3,
    lureTier: owned.lure,
    lanternTier: owned.lantern,
  };
}

// Quest templates; the board always shows three, replaced as they are completed.
export const QUEST_POOL = [
  { id: 'q-count', text: 'Land {n} fish', target: 4, reward: 60, measure: (s) => s.catches },
  { id: 'q-weight', text: 'Weigh in {n} kg total', target: 8, reward: 90, measure: (s) => Math.floor(s.totalKg) },
  { id: 'q-rare', text: 'Catch a Rare-or-better fish', target: 1, reward: 110, measure: (s) => s.rareCatches },
  { id: 'q-species', text: 'Log {n} different species', target: 5, reward: 130, measure: (s) => s.speciesSeen },
  { id: 'q-big', text: 'Land one fish over {n} kg', target: 3, reward: 100, measure: (s) => Math.floor(s.bestKg) },
  { id: 'q-coins', text: 'Earn {n} coins', target: 300, reward: 120, measure: (s) => s.coinsEarned },
  { id: 'q-perfect', text: 'Strike {n} bites perfectly', target: 3, reward: 90, measure: (s) => s.perfectStrikes },
  { id: 'q-dusk', text: 'Catch {n} after golden hour', target: 2, reward: 100, measure: (s) => s.duskCatches },
];

export function freshQuests(rng, doneIds) {
  const pool = QUEST_POOL.filter((q) => !doneIds.includes(q.id));
  const chosen = [];
  const bag = [...pool];
  while (chosen.length < 3 && bag.length) {
    chosen.push(bag.splice(Math.floor(rng.next() * bag.length), 1)[0]);
  }
  return chosen;
}
