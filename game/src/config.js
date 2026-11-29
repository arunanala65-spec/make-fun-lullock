// Lullock session constants: the night palette, the dimming curve, the ring
// geometry and the breathing-cue timings. Everything the other modules need
// to agree on lives here, so the whole wind-down stays in one place.

export const TAU = Math.PI * 2;

// The moonbeam falls straight down from the top of the scene (12 o'clock).
export const BEAM_ANGLE = -Math.PI / 2;

// Three rings, innermost first. Radii are fractions of the smaller canvas
// side, so the puzzle scales to any desktop window.
export const RING_SPECS = [
  { radiusFrac: 0.16, segments: 8,  widthFrac: 0.045, hue: 'periwinkle' },
  { radiusFrac: 0.26, segments: 12, widthFrac: 0.045, hue: 'sage' },
  { radiusFrac: 0.36, segments: 16, widthFrac: 0.045, hue: 'dustyRose' },
];

// A ring counts as aligned when its notch sits within this fraction of one
// segment of the beam; it then eases the last little way on its own.
export const ALIGN_TOLERANCE_FRAC = 0.42;
export const SETTLE_EASE_SECONDS = 1.4;

// Turning is deliberately slow: a hard cap on angular speed, in radians
// per second, so no flick of the mouse can spin a ring fast.
export const MAX_TURN_SPEED = 0.9;
export const KEY_TURN_SPEED = 0.22; // radians per second while a key is held
export const TURN_DAMPING = 3.2;    // how quickly a turning ring comes to rest

// Dimming: `dim` runs 0 (dusk) to 1 (deep night). Each settled ring raises
// the target by a third; the value itself glides there over several seconds.
export const DIM_PER_RING = 1 / 3;
export const DIM_GLIDE_RATE = 0.12; // fraction of the remaining gap per second

// Sky colours at the two ends of the evening, lerped by `dim`.
export const SKY_DUSK = { top: [43, 58, 103], horizon: [127, 124, 175] };
export const SKY_NIGHT = { top: [5, 9, 20], horizon: [16, 26, 51] };

// Ring segment colours (soft, low-contrast) and the warm light a settled
// notch takes on. Each colour darkens toward its night twin as `dim` grows.
export const RING_COLOURS = {
  periwinkle: { day: [143, 163, 217], night: [58, 72, 110] },
  sage:       { day: [157, 184, 164], night: [62, 84, 72] },
  dustyRose:  { day: [201, 163, 180], night: [92, 66, 84] },
};
export const MOONLIGHT = [242, 227, 179];
export const MOON_FACE = [245, 239, 220];
export const STAR_COUNT = 140;

// The closing breathing cue: four slow breaths, then goodnight.
export const BREATH_COUNT = 4;
export const BREATH_IN_SECONDS = 4;
export const BREATH_HOLD_SECONDS = 2;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_REST_SECONDS = 1.5;
export const BREATH_TOTAL_SECONDS =
  BREATH_COUNT * (BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS + BREATH_REST_SECONDS);

// Sound: the pad and chimes quieten with `dim`, never in a jump.
export const PAD_GAIN_DUSK = 0.16;
export const PAD_GAIN_NIGHT = 0.03;
export const CHIME_GAIN_DUSK = 0.22;
export const CHIME_GAIN_NIGHT = 0.07;
