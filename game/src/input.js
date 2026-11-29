// Turning the rings: drag a ring around with the mouse, or choose one
// with 1 2 3 and turn it with the arrow keys. Every path goes through
// the rings' capped velocity, so turning is always slow and damped —
// there is no way to spin a ring fast, and nothing to fail at.

import { TAU, KEY_TURN_SPEED } from './config.js';
import { nudgeRing } from './rings.js';
import { PHASE_TITLE, PHASE_PLAY, PHASE_BREATHING, PHASE_GOODNIGHT } from './session.js';

// Which ring (if any) a point at distance `dist` from the centre belongs
// to, by radius band. Returns -1 for empty sky.
function ringAtDistance(rings, unit, dist) {
  let best = -1;
  let bestGap = Infinity;
  rings.forEach((ring, i) => {
    const radius = ring.radiusFrac * unit;
    const halfWidth = (ring.widthFrac * unit) / 2 + unit * 0.02;
    const gap = Math.abs(dist - radius);
    if (gap <= halfWidth && gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  });
  return best;
}

export function createInput(canvas, session, hooks) {
  let dragging = null; // { ringIndex, lastAngle, moved }
  let heldTurn = 0; // -1 left, +1 right, from the arrow keys

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const { cx, cy, unit } = hooks.getLayout(rect.width, rect.height);
    return {
      angle: Math.atan2(y - cy, x - cx),
      dist: Math.hypot(x - cx, y - cy),
      unit,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    hooks.onGesture();
    if (session.phase === PHASE_TITLE) {
      hooks.onBegin();
      return;
    }
    if (session.phase === PHASE_BREATHING) {
      hooks.onSkipBreathing();
      return;
    }
    if (session.phase === PHASE_GOODNIGHT) {
      hooks.onRestart();
      return;
    }
    const { angle, dist, unit } = pointerAngle(event);
    const index = ringAtDistance(session.rings, unit, dist);
    if (index >= 0) {
      session.selected = index;
      dragging = { ringIndex: index, lastAngle: angle, moved: 0 };
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || session.phase !== PHASE_PLAY) return;
    const { angle } = pointerAngle(event);
    let delta = angle - dragging.lastAngle;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    dragging.lastAngle = angle;
    dragging.moved += Math.abs(delta);
    // A soft impulse: the ring follows the hand, but its capped,
    // damped velocity keeps the turn gentle.
    nudgeRing(session.rings[dragging.ringIndex], delta * 7);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    const ring = session.rings[dragging.ringIndex];
    // A plain click (barely moved) nudges the ring by one segment.
    if (dragging.moved < 0.02 && session.phase === PHASE_PLAY) {
      const segmentArc = TAU / ring.segments;
      nudgeRing(ring, segmentArc * 3.2);
    }
    dragging = null;
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch {
      // The pointer was already released; nothing to do.
    }
  });

  window.addEventListener('keydown', (event) => {
    hooks.onGesture();
    if (session.phase === PHASE_TITLE && (event.key === 'Enter' || event.key === ' ')) {
      hooks.onBegin();
      return;
    }
    if (session.phase === PHASE_BREATHING) {
      hooks.onSkipBreathing();
      return;
    }
    if (session.phase === PHASE_GOODNIGHT && (event.key === 'r' || event.key === 'R' || event.key === 'Enter')) {
      hooks.onRestart();
      return;
    }
    if (session.phase !== PHASE_PLAY) return;
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      session.selected = Number(event.key) - 1;
    } else if (event.key === 'Tab') {
      event.preventDefault();
      session.selected = (session.selected + 1) % session.rings.length;
    } else if (event.key === 'ArrowLeft') {
      heldTurn = -1;
    } else if (event.key === 'ArrowRight') {
      heldTurn = 1;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' && heldTurn === -1) heldTurn = 0;
    if (event.key === 'ArrowRight' && heldTurn === 1) heldTurn = 0;
  });

  // Called once per frame: ease the chosen ring toward the held-key
  // turning speed, so keyboard turning is slow and smooth too.
  function applyHeldTurn(dt) {
    if (heldTurn === 0 || session.phase !== PHASE_PLAY) return;
    const ring = session.rings[session.selected];
    if (ring.settled || ring.settling) return;
    const target = heldTurn * KEY_TURN_SPEED;
    ring.velocity += (target - ring.velocity) * Math.min(1, dt * 5);
  }

  return { applyHeldTurn };
}
