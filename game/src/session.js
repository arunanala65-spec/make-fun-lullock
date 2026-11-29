// One Lullock session: title, the slow turning, the breathing cue, and
// goodnight. The session owns the `dim` value that the whole scene and
// soundscape follow, so light and sound always wind down together.

import { DIM_PER_RING, DIM_GLIDE_RATE } from './config.js';
import { createRings, updateRings, settledCount, allSettled } from './rings.js';
import { breathingFinished } from './breathing.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_GOODNIGHT = 'goodnight';

// How long the finished puzzle takes to fade into the breathing cue.
const FADE_TO_BREATH_SECONDS = 4;

export function createSession(rng) {
  return {
    phase: PHASE_TITLE,
    rings: createRings(rng),
    selected: 0,
    dim: 0,
    dimTarget: 0,
    fadeT: 0, // 0 while playing, 1 once the puzzle has faded away
    breathElapsed: 0,
    elapsed: 0,
    onRingSettled: null, // callback(ring) for the chime
  };
}

export function beginPlay(session) {
  if (session.phase === PHASE_TITLE) session.phase = PHASE_PLAY;
}

// Restart from goodnight with fresh ring offsets.
export function restartSession(session, rng) {
  session.rings = createRings(rng);
  session.selected = 0;
  session.dim = 0;
  session.dimTarget = 0;
  session.fadeT = 0;
  session.breathElapsed = 0;
  session.phase = PHASE_PLAY;
}

// Advance the session. The dim value glides toward its target so the
// darkening is always gradual, and the puzzle fades into the breathing
// cue once every ring has settled.
export function updateSession(session, dt) {
  session.elapsed += dt;

  if (session.phase === PHASE_PLAY) {
    const justSettled = updateRings(session.rings, dt);
    for (const ring of justSettled) {
      if (session.onRingSettled) session.onRingSettled(ring);
    }
    session.dimTarget = settledCount(session.rings) * DIM_PER_RING;
    if (allSettled(session.rings)) {
      session.fadeT += dt / FADE_TO_BREATH_SECONDS;
      if (session.fadeT >= 1) {
        session.fadeT = 1;
        session.phase = PHASE_BREATHING;
        session.breathElapsed = 0;
      }
    }
  } else if (session.phase === PHASE_BREATHING) {
    session.breathElapsed += dt;
    session.dimTarget = 1;
    if (breathingFinished(session.breathElapsed)) {
      session.phase = PHASE_GOODNIGHT;
    }
  } else if (session.phase === PHASE_GOODNIGHT) {
    session.dimTarget = 1;
  }

  // Glide, never jump: exponential approach to the target.
  const glide = 1 - Math.exp(-DIM_GLIDE_RATE * 10 * dt);
  session.dim += (session.dimTarget - session.dim) * glide;
  if (Math.abs(session.dimTarget - session.dim) < 0.0005) {
    session.dim = session.dimTarget;
  }
}

// A gentle way out of the breathing cue for a player who is ready to
// sleep now: any input during the cue moves straight to goodnight.
export function skipToGoodnight(session) {
  if (session.phase === PHASE_BREATHING) session.phase = PHASE_GOODNIGHT;
}
