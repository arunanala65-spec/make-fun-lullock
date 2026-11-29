// The closing breathing cue: a short, fixed timeline of slow breaths.
// Pure logic — given the seconds since the cue began, it says which part
// of the breath we are in, how large the breathing circle should be, and
// what soft words to show. No timer is ever displayed to the player.

import {
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_HOLD_SECONDS,
  BREATH_OUT_SECONDS,
  BREATH_REST_SECONDS,
  BREATH_TOTAL_SECONDS,
} from './config.js';

const ONE_BREATH =
  BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS + BREATH_REST_SECONDS;

// Smooth 0..1 easing with soft ends, so the circle never jerks.
function smoothStep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// Where the cue stands at `elapsed` seconds:
//   phase  'in' | 'hold' | 'out' | 'rest' | 'done'
//   scale  circle size, 0 (smallest) to 1 (fullest)
//   label  the words shown beside the circle
export function breathStateAt(elapsed) {
  if (elapsed >= BREATH_TOTAL_SECONDS) {
    return { phase: 'done', scale: 0, label: '', breath: BREATH_COUNT };
  }
  const breath = Math.floor(elapsed / ONE_BREATH);
  const t = elapsed - breath * ONE_BREATH;
  if (t < BREATH_IN_SECONDS) {
    return { phase: 'in', scale: smoothStep(t / BREATH_IN_SECONDS), label: 'breathe in', breath };
  }
  if (t < BREATH_IN_SECONDS + BREATH_HOLD_SECONDS) {
    return { phase: 'hold', scale: 1, label: 'hold', breath };
  }
  if (t < BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS) {
    const out = (t - BREATH_IN_SECONDS - BREATH_HOLD_SECONDS) / BREATH_OUT_SECONDS;
    return { phase: 'out', scale: 1 - smoothStep(out), label: 'breathe out', breath };
  }
  return { phase: 'rest', scale: 0, label: 'rest', breath };
}

export function breathingFinished(elapsed) {
  return elapsed >= BREATH_TOTAL_SECONDS;
}
