// Everything the player sees: the dusk-to-night sky, the stars that come
// out as it darkens, the three moon-rings, the moonbeam that reaches
// further with each settled ring, the breathing circle and the words.
// All colour follows the session's single `dim` value, so the scene
// darkens smoothly from the brighter opening to the dim end.

import {
  TAU,
  BEAM_ANGLE,
  SKY_DUSK,
  SKY_NIGHT,
  RING_COLOURS,
  MOONLIGHT,
  MOON_FACE,
} from './config.js';
import { PHASE_TITLE, PHASE_PLAY, PHASE_BREATHING, PHASE_GOODNIGHT } from './session.js';
import { breathStateAt } from './breathing.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColour(a, b, t, alpha = 1) {
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgba(${r},${g},${bl},${alpha})`;
}

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

function drawSky(ctx, w, h, dim) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, lerpColour(SKY_DUSK.top, SKY_NIGHT.top, dim));
  grad.addColorStop(1, lerpColour(SKY_DUSK.horizon, SKY_NIGHT.horizon, dim));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawStars(ctx, w, h, stars, dim, elapsed) {
  const baseAlpha = 0.12 + 0.88 * dim;
  for (const star of stars) {
    const twinkle = 0.75 + 0.25 * Math.sin(elapsed * star.speed + star.phase);
    ctx.fillStyle = `rgba(232,230,223,${(baseAlpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.size, 0, TAU);
    ctx.fill();
  }
}

// The moonbeam: a soft column of light falling from the top of the scene.
// It reaches only as deep as the settled rings allow, and touches the
// moon once every ring rests.
function drawBeam(ctx, cx, cy, unit, rings) {
  const settled = rings.filter((ring) => ring.settled).length;
  const depthFrac = settled === 0 ? 0.44 : settled === 1 ? 0.33 : settled === 2 ? 0.23 : 0.1;
  const beamBottom = cy - depthFrac * unit;
  const beamWidth = unit * 0.05;
  const grad = ctx.createLinearGradient(0, 0, 0, beamBottom);
  grad.addColorStop(0, 'rgba(242,227,179,0.34)');
  grad.addColorStop(1, 'rgba(242,227,179,0.05)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - beamWidth / 2, 0, beamWidth, beamBottom);
}

function drawRing(ctx, cx, cy, unit, ring, dim, isSelected, alpha) {
  const radius = ring.radiusFrac * unit;
  const width = ring.widthFrac * unit;
  const colours = RING_COLOURS[ring.hue];
  const arc = TAU / ring.segments;
  const gap = arc * 0.14;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (let i = 0; i < ring.segments; i++) {
    // Segments are centred on the ring's angle, so segment 0 (the notch)
    // sits squarely in the moonbeam when the ring settles.
    const start = ring.angle + (i - 0.5) * arc + gap / 2;
    const end = ring.angle + (i + 0.5) * arc - gap / 2;
    if (i === 0) {
      // The notch: pale at dusk, warm moonlight once the ring settles.
      ctx.strokeStyle = ring.settled || ring.settling
        ? lerpColour(MOONLIGHT, MOONLIGHT, 0, 0.95)
        : lerpColour([232, 230, 223], [180, 178, 170], dim, 0.9);
      if (ring.settled) {
        ctx.shadowColor = 'rgba(242,227,179,0.8)';
        ctx.shadowBlur = unit * 0.03;
      }
    } else {
      const lift = isSelected ? 0.12 : 0;
      ctx.strokeStyle = lerpColour(colours.day, colours.night, Math.max(0, dim - lift), 0.92);
      ctx.shadowBlur = 0;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start, end);
    ctx.stroke();
  }
  // A small moon-dot rides the notch so the player can follow it.
  const dotX = cx + Math.cos(ring.angle) * radius;
  const dotY = cy + Math.sin(ring.angle) * radius;
  ctx.shadowBlur = 0;
  ctx.fillStyle = ring.settled ? 'rgba(242,227,179,0.95)' : 'rgba(232,230,223,0.85)';
  ctx.beginPath();
  ctx.arc(dotX, dotY, width * 0.22, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// The sleeping moon at the centre of the rings.
function drawMoon(ctx, cx, cy, unit, dim, glow, alpha = 1) {
  const r = unit * 0.085;
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.2);
  halo.addColorStop(0, `rgba(242,227,179,${(0.22 + 0.3 * glow).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(242,227,179,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = lerpColour(MOON_FACE, MOONLIGHT, glow * 0.6);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  // Closed eye and a small contented smile.
  ctx.strokeStyle = 'rgba(58,72,110,0.75)';
  ctx.lineWidth = Math.max(1.5, unit * 0.004);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - r * 0.28, cy - r * 0.08, r * 0.18, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + r * 0.3, cy - r * 0.08, r * 0.18, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.18, r * 0.3, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  ctx.restore();
}

function drawProgressDots(ctx, cx, y, unit, rings) {
  const spacing = unit * 0.045;
  rings.forEach((ring, i) => {
    const x = cx + (i - (rings.length - 1) / 2) * spacing;
    ctx.beginPath();
    ctx.arc(x, y, unit * 0.011, 0, TAU);
    if (ring.settled) {
      ctx.fillStyle = 'rgba(242,227,179,0.95)';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(232,230,223,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });
}

function softText(ctx, text, x, y, font, alpha, colour = '232,230,223') {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(${colour},${alpha})`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawTitle(ctx, w, h, unit) {
  softText(ctx, 'Lullock', w / 2, h * 0.16, `${unit * 0.085}px ${SERIF}`, 0.95);
  softText(ctx, 'the bedtime puzzle that dims you to sleep', w / 2, h * 0.235, `${unit * 0.026}px ${SERIF}`, 0.7);
  softText(ctx, 'click or press Enter to begin', w / 2, h * 0.88, `${unit * 0.024}px ${SANS}`, 0.65);
}

function drawPlayChrome(ctx, w, h, unit, session) {
  softText(ctx, 'LULLOCK', w / 2, h * 0.055, `${unit * 0.026}px ${SERIF}`, 0.55);
  drawProgressDots(ctx, w / 2, h * 0.1, unit, session.rings);
  const hint = session.rings.every((ring) => ring.settled)
    ? 'the light has settled…'
    : 'drag a ring to turn it · ← → turn the chosen ring · 1 2 3 choose a ring';
  softText(ctx, hint, w / 2, h * 0.94, `${unit * 0.022}px ${SANS}`, 0.6);
}

// The breathing cue: one soft circle growing and shrinking with the
// breath, the moon resting inside it, and a few quiet words.
function drawBreathing(ctx, w, h, unit, session) {
  const breath = breathStateAt(session.breathElapsed);
  const cx = w / 2;
  const cy = h * 0.46;
  const baseR = unit * 0.13;
  const r = baseR * (1 + breath.scale * 0.85);
  const grad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  grad.addColorStop(0, 'rgba(143,163,217,0.30)');
  grad.addColorStop(0.75, 'rgba(143,163,217,0.14)');
  grad.addColorStop(1, 'rgba(143,163,217,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,230,223,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  drawMoon(ctx, cx, cy, unit * (1 + breath.scale * 0.25), 1, 0.7 + breath.scale * 0.3);
  if (breath.label) {
    softText(ctx, breath.label, cx, cy + unit * 0.3, `${unit * 0.034}px ${SERIF}`, 0.85);
  }
  softText(ctx, 'follow the circle · click when you are ready to sleep', cx, h * 0.9, `${unit * 0.02}px ${SANS}`, 0.5);
}

function drawGoodnight(ctx, w, h, unit) {
  drawMoon(ctx, w / 2, h * 0.42, unit * 1.15, 1, 1);
  softText(ctx, 'goodnight', w / 2, h * 0.62, `${unit * 0.06}px ${SERIF}`, 0.95);
  softText(ctx, 'press R to begin again', w / 2, h * 0.7, `${unit * 0.022}px ${SANS}`, 0.55);
}

// Draw one frame of the session.
export function renderFrame(ctx, w, h, session, stars) {
  const unit = Math.min(w, h);
  const cx = w / 2;
  const cy = h * 0.52;
  const dim = session.dim;

  drawSky(ctx, w, h, dim);
  drawStars(ctx, w, h, stars, dim, session.elapsed);

  if (session.phase === PHASE_BREATHING) {
    drawBreathing(ctx, w, h, unit, session);
    return;
  }
  if (session.phase === PHASE_GOODNIGHT) {
    drawGoodnight(ctx, w, h, unit);
    return;
  }

  // Title and play share the puzzle scene; the title words sit over it.
  const puzzleAlpha = 1 - session.fadeT;
  ctx.save();
  ctx.globalAlpha = puzzleAlpha;
  drawBeam(ctx, cx, cy, unit, session.rings);
  session.rings.forEach((ring, i) => {
    drawRing(ctx, cx, cy, unit, ring, dim, i === session.selected && session.phase === PHASE_PLAY, 1);
  });
  const settledGlow = session.rings.filter((ring) => ring.settled).length / session.rings.length;
  drawMoon(ctx, cx, cy, unit, dim, settledGlow);
  ctx.restore();

  // A last whisper of darkness over everything as the evening deepens.
  if (dim > 0.02) {
    ctx.fillStyle = `rgba(3,5,16,${(dim * 0.18).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (session.phase === PHASE_TITLE) {
    drawTitle(ctx, w, h, unit);
  } else {
    drawPlayChrome(ctx, w, h, unit, session);
  }
}

// Re-exported for the screenshot poses, which need the beam direction.
export { BEAM_ANGLE };
