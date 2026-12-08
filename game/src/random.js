// Deterministic mulberry32 pseudo-random number generator.
// Returns a callable function next() in [0, 1) with range/int helpers attached.

export function createRandom(seed) {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  next.range = function range(min, max) {
    return min + next() * (max - min);
  };

  next.int = function int(min, max) {
    return Math.floor(min + next() * (max - min + 1));
  };

  return next;
}
