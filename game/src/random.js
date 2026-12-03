// Word Cascade — deterministic randomness.
// One small seeded generator (mulberry32) drives every random choice in the
// game: letter spawns, special tiles and the screenshot staging. The same
// seed always deals the same board, so a staged screenshot is reproducible.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n). */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one key of a weights object, proportional to its weight. */
export function weightedPick(rng, weights) {
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let roll = rng() * total;
  for (const key of Object.keys(weights)) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[Object.keys(weights).length - 1];
}

/** A fresh array shuffled in place with the given rng (Fisher-Yates). */
export function shuffle(rng, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}
