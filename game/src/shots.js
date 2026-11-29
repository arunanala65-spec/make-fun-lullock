// Deterministic poses for the entry's screenshots. With ?shot=<name> in
// the address, the session is placed in one exact moment of the evening
// and held still, so each screenshot is a true render of the game's own
// code: the brighter opening, the dimming middle, the settled dark, and
// the breathing cue. Real play never uses these.

import { BEAM_ANGLE } from './config.js';
import { PHASE_PLAY, PHASE_BREATHING } from './session.js';

export function shotNameFromLocation() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function seedFromLocation() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7;
}

function settleRing(ring) {
  ring.angle = BEAM_ANGLE;
  ring.velocity = 0;
  ring.settling = false;
  ring.settled = true;
}

// Place the session in the named moment. Returns false for an unknown
// name, so normal play continues untouched.
export function applyShotPose(session, name) {
  session.elapsed = 12.5; // one fixed twinkle moment for every shot
  if (name === 'start') {
    session.phase = PHASE_PLAY;
    session.dim = 0.05;
    session.dimTarget = 0.05;
    session.selected = 1;
    return true;
  }
  if (name === 'mid') {
    session.phase = PHASE_PLAY;
    settleRing(session.rings[0]);
    session.dim = 0.42;
    session.dimTarget = 0.42;
    session.selected = 2;
    return true;
  }
  if (name === 'late') {
    session.phase = PHASE_PLAY;
    session.rings.forEach(settleRing);
    session.dim = 0.92;
    session.dimTarget = 0.92;
    session.fadeT = 0;
    return true;
  }
  if (name === 'breath') {
    session.phase = PHASE_BREATHING;
    session.rings.forEach(settleRing);
    session.dim = 1;
    session.dimTarget = 1;
    session.fadeT = 1;
    session.breathElapsed = 3.1; // late in the first breath in
    return true;
  }
  return false;
}
