// A tiny seeded random source (mulberry32). One seed fixes the star field
// and the rings' starting offsets, so screenshot poses and playtests can
// reproduce the same evening every time.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A star field of unit-square positions with individual twinkle phases.
export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng(),
      y: rng() * 0.85,
      size: 0.6 + rng() * 1.6,
      phase: rng() * Math.PI * 2,
      speed: 0.15 + rng() * 0.35,
    });
  }
  return stars;
}
