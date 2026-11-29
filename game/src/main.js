// Lullock boot: wires the session, the renderer, the input and the
// soundscape together and runs the frame loop. One session is one slow
// rotating puzzle that dims and quiets as its rings settle, then closes
// on a short breathing cue. No score, no timer, no fail state.

import { STAR_COUNT } from './config.js';
import { makeRng, makeStars } from './random.js';
import {
  createSession,
  beginPlay,
  restartSession,
  skipToGoodnight,
  updateSession,
  PHASE_BREATHING,
  PHASE_GOODNIGHT,
  PHASE_PLAY,
} from './session.js';
import { renderFrame } from './render.js';
import { createSoundscape } from './audio.js';
import { createInput } from './input.js';
import { breathStateAt } from './breathing.js';
import { shotNameFromLocation, seedFromLocation, applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const seed = seedFromLocation();
const rng = makeRng(seed);
const stars = makeStars(makeRng(seed * 31 + 7), STAR_COUNT);
const session = createSession(rng);
const soundscape = createSoundscape();

session.onRingSettled = () => {
  soundscape.chime(session.dim);
  announce('A ring has settled. The scene is a little dimmer and quieter.');
};

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

// The layout the renderer and the input must agree on.
function getLayout(w, h) {
  return { cx: w / 2, cy: h * 0.52, unit: Math.min(w, h) };
}

const input = createInput(canvas, session, {
  getLayout,
  onGesture: () => soundscape.ensureStarted(),
  onBegin: () => {
    beginPlay(session);
    announce('Turn the rings slowly until each glowing notch reaches the moonbeam.');
  },
  onRestart: () => {
    restartSession(session, makeRng((seed + Math.floor(session.elapsed)) >>> 0));
    announce('A new evening begins.');
  },
  onSkipBreathing: () => {
    skipToGoodnight(session);
    announce('Goodnight.');
  },
});

// Keep the canvas matched to the window at device resolution.
let viewW = 0;
let viewH = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// Screenshot poses hold one exact moment still instead of playing.
const shotName = shotNameFromLocation();
const inShotMode = shotName !== null && applyShotPose(session, shotName);

let lastDimSent = -1;
let lastPhase = session.phase;
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!inShotMode) {
    input.applyHeldTurn(dt);
    updateSession(session, dt);
    if (Math.abs(session.dim - lastDimSent) > 0.002) {
      soundscape.setDim(session.dim);
      lastDimSent = session.dim;
    }
    if (session.phase === PHASE_BREATHING) {
      soundscape.breatheSwell(breathStateAt(session.breathElapsed).scale, session.dim);
    }
    if (session.phase !== lastPhase) {
      if (session.phase === PHASE_BREATHING) announce('All rings settled. Follow the breathing circle.');
      if (session.phase === PHASE_GOODNIGHT) announce('Goodnight. Press R to begin again.');
      if (session.phase === PHASE_PLAY) announce('Turn the rings slowly.');
      lastPhase = session.phase;
    }
  }
  renderFrame(ctx, viewW, viewH, session, stars);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
