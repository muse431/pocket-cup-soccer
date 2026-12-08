// A tiny seeded random source (mulberry32). The match never touches Math.random: a seed in,
// the same match out, which is what makes the screenshot scenes reproducible run after run.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** A whole number in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
    /** One element of a non-empty list. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** A direction: -1 or +1, on a coin flip. */
    sign() {
      return next() < 0.5 ? -1 : 1;
    },
  };
}
