// The ring puzzle itself: three concentric rings the player turns slowly.
// Each ring carries one glowing notch; when a notch reaches the moonbeam
// the ring settles and rests. There is no fail state — a ring that is not
// aligned yet simply keeps turning until it is. Pure logic, no DOM, so the
// playtest can drive it directly.

import {
  TAU,
  BEAM_ANGLE,
  RING_SPECS,
  ALIGN_TOLERANCE_FRAC,
  SETTLE_EASE_SECONDS,
  MAX_TURN_SPEED,
  TURN_DAMPING,
} from './config.js';

// Shortest signed distance between two angles, in (-PI, PI].
export function angleGap(a, b) {
  let gap = (a - b) % TAU;
  if (gap > Math.PI) gap -= TAU;
  if (gap <= -Math.PI) gap += TAU;
  return gap;
}

// One ring: its angle, its turning velocity, and whether it has settled.
export function createRing(spec, startAngle) {
  return {
    radiusFrac: spec.radiusFrac,
    segments: spec.segments,
    widthFrac: spec.widthFrac,
    hue: spec.hue,
    angle: startAngle,
    velocity: 0,
    settled: false,
    settling: false, // easing the last degrees into the beam
    settleFrom: 0,
    settleTo: 0,
    settleT: 0,
  };
}

// The angle the notch must reach for this ring to sit in the beam. The
// notch is segment 0, drawn at the ring's own angle.
export function alignedAngle(ring) {
  return BEAM_ANGLE;
}

// How far the notch currently sits from the beam, in radians.
export function notchGap(ring) {
  return angleGap(alignedAngle(ring), ring.angle);
}

// True when the notch is close enough to the beam to begin settling.
export function withinSettleReach(ring) {
  const segmentArc = TAU / ring.segments;
  return Math.abs(notchGap(ring)) <= segmentArc * ALIGN_TOLERANCE_FRAC;
}

// Build the three rings with starting offsets that always need real
// turning (never already aligned, never a full turn away).
export function createRings(rng) {
  return RING_SPECS.map((spec) => {
    const segmentArc = TAU / spec.segments;
    const steps = 2 + Math.floor(rng() * (spec.segments - 4));
    const direction = rng() < 0.5 ? -1 : 1;
    const offset = direction * steps * segmentArc + (rng() - 0.5) * segmentArc * 0.4;
    return createRing(spec, BEAM_ANGLE + offset);
  });
}

// Ask a ring to turn: adds to its velocity, capped so turning stays gentle.
// Settled rings rest and ignore the request.
export function nudgeRing(ring, deltaVelocity) {
  if (ring.settled || ring.settling) return;
  ring.velocity += deltaVelocity;
  if (ring.velocity > MAX_TURN_SPEED) ring.velocity = MAX_TURN_SPEED;
  if (ring.velocity < -MAX_TURN_SPEED) ring.velocity = -MAX_TURN_SPEED;
}

// Advance every ring by dt seconds. Returns the rings that settled during
// this step, so the session can chime and dim for each one.
export function updateRings(rings, dt) {
  const justSettled = [];
  for (const ring of rings) {
    if (ring.settled) continue;
    if (ring.settling) {
      ring.settleT += dt / SETTLE_EASE_SECONDS;
      const t = Math.min(1, ring.settleT);
      const eased = 1 - Math.pow(1 - t, 3); // gentle ease-out, no snap
      ring.angle = ring.settleFrom + angleGap(ring.settleTo, ring.settleFrom) * eased;
      if (t >= 1) {
        ring.angle = ring.settleTo;
        ring.settling = false;
        ring.settled = true;
        ring.velocity = 0;
        justSettled.push(ring);
      }
      continue;
    }
    ring.angle += ring.velocity * dt;
    ring.velocity *= Math.exp(-TURN_DAMPING * dt);
    if (Math.abs(ring.velocity) < 0.0005) ring.velocity = 0;
    // Settling begins only once the ring has slowed near the beam: the
    // player eases it in, the ring does the last soft part itself.
    if (Math.abs(ring.velocity) < 0.25 && withinSettleReach(ring)) {
      ring.settling = true;
      ring.settleFrom = ring.angle;
      ring.settleTo = alignedAngle(ring);
      ring.settleT = 0;
      ring.velocity = 0;
    }
  }
  return justSettled;
}

export function settledCount(rings) {
  return rings.filter((ring) => ring.settled).length;
}

export function allSettled(rings) {
  return rings.every((ring) => ring.settled);
}
