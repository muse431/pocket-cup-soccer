// Boot and the one loop. The world advances in fixed 1/60 s steps; the renderer paints
// what is there. Two screens: the title (kickoff formation behind the cup panel) and the
// match itself, which runs to full time and offers another.
//
// ?seed=N fixes the match's random source. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.

import { STEP } from './config.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';
import { PHASE_FULL, PHASE_GOAL } from './referee.js';
import { createWorld, resetWorld, stepWorld } from './world.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene.world, scene.screen, 1.25);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const world = createWorld(createRandom(seed));
  const input = createInput(canvas);
  const sound = createSound();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastScore = '0-0';

  function announce(message) {
    status.textContent = message;
  }

  function playEvents() {
    for (const event of world.events) {
      if (event === 'kick' || event === 'tackle') sound.kick();
      else if (event === 'block') sound.thud();
      else if (event === 'goal') sound.crowd();
      else if (event === 'whistle') sound.whistle();
      else if (event === 'fulltime') sound.fulltime();
    }
    const score = `${world.score[0]}-${world.score[1]}`;
    if (score !== lastScore) {
      lastScore = score;
      announce(`Goal. Harbour Reds ${world.score[0]}, Sky Blues ${world.score[1]}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const human = input.read();
    if (human.confirmPressed) {
      sound.wake();
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        announce('Kick off. Harbour Reds against Sky Blues.');
      } else if (world.phase === PHASE_FULL) {
        resetWorld(world);
        announce('A new match kicks off.');
      }
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepWorld(world, STEP, human);
        playEvents();
        accumulator -= STEP;
        if (world.phase === PHASE_GOAL) accumulator = Math.min(accumulator, STEP);
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('Pocket Cup. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
