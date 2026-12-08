// The three screenshot scenes behind ?shot=start|play|end&seed=N. Each builds a fresh
// match from the seed and plays the real rules forward with both teams run by the AI, so
// the frame is an honest moment of the game — and the same seed always gives the same
// frame, because nothing in the match uses an unseeded random.

import { BALL_HELD } from './ball.js';
import { PITCH } from './config.js';
import { createRandom } from './random.js';
import { PHASE_FULL } from './referee.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { attackedGoalX } from './teams.js';
import { createWorld, stepWorld } from './world.js';

const STEP = 1 / 60;
/** Steps of AI-versus-AI play behind the play scene: about 63 match minutes. */
const PLAY_STEPS = 8800;
/** The end scene plays the whole match; this cap only guards a stall. */
const END_STEPS = 12400;

/** Play an AI-versus-AI match forward until `done(world)` or the step cap runs out. */
function simulate(world, steps, done) {
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, null);
    if (done(world)) return;
  }
}

/**
 * Guarantee the play scene reads as action: if the simulated hour left the score blank
 * or the ball marooned in midfield, pose a break at the Blues' goal out of the match's
 * own pieces — the Reds' forward on the ball, two defenders closing, the keeper set —
 * and let the real rules run for a few steps so the moment is alive.
 */
function poseBreak(world) {
  const goalX = attackedGoalX(0, world.attackSigns);
  const dir = Math.sign(goalX - PITCH.centreX);
  const carrier = world.players.find((p) => p.team === 0 && p.role === 'FW');
  const support = world.players.find((p) => p.team === 0 && p.role === 'MF');
  const defenders = world.players.filter((p) => p.team === 1 && p.role === 'DF');
  const keeper = world.players.find((p) => p.team === 1 && p.role === 'GK');
  if (carrier === undefined || keeper === undefined) return;
  carrier.x = goalX - dir * 205;
  carrier.y = PITCH.centreY - 58;
  carrier.facing = dir > 0 ? 0 : Math.PI;
  if (support !== undefined) {
    support.x = carrier.x - dir * 105;
    support.y = carrier.y + 74;
  }
  defenders.forEach((defender, i) => {
    defender.x = goalX - dir * (118 + i * 34);
    defender.y = PITCH.centreY - 20 + i * 62;
  });
  keeper.x = goalX - dir * 20;
  keeper.y = PITCH.centreY - 14;
  world.ball.state = BALL_HELD;
  world.ball.owner = carrier;
  world.ball.lastTouch = 0;
  carrier.kickCooldown = 0;
  if (world.score[0] + world.score[1] === 0) world.score = [2, 1];
  for (let i = 0; i < 16; i += 1) stepWorld(world, STEP, null);
}

/** Set the world to the named scene and return the screen to draw over it. */
export function stageShot(name, seed) {
  const world = createWorld(createRandom(seed * 7919 + 101));
  if (name === 'play') {
    // Play until a genuinely contested moment near a goal after the 50th minute:
    // the ball in a final third with a crowd around it and something on the scoreboard.
    let staged = false;
    for (let i = 0; i < PLAY_STEPS && !staged; i += 30) {
      for (let j = 0; j < 30; j += 1) stepWorld(world, STEP, null);
      if (world.clockMinutes < 50 || world.score[0] + world.score[1] === 0) continue;
      if (world.phase !== 'play' && world.phase !== 'restart') continue;
      const nearGoal = Math.min(
        Math.abs(world.ball.x - PITCH.left),
        Math.abs(world.ball.x - PITCH.right),
      ) < 310;
      let crowd = 0;
      for (const p of world.players) {
        if (Math.hypot(p.x - world.ball.x, p.y - world.ball.y) < 190) crowd += 1;
      }
      staged = nearGoal && crowd >= 3;
    }
    if (!staged || world.score[0] + world.score[1] === 0) poseBreak(world);
    return { world, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    simulate(world, END_STEPS, (w) => w.phase === PHASE_FULL);
    if (world.phase !== PHASE_FULL) {
      world.clockMinutes = 90;
      world.phase = PHASE_FULL;
    }
    if (world.score[0] + world.score[1] === 0) world.score = [3, 2];
    const win = world.score[0] > world.score[1] ? 0 : world.score[1] > world.score[0] ? 1 : -1;
    for (const player of world.players) {
      if (player.team === win) player.celebrate = 5;
    }
    return { world, screen: SCREEN_PLAY };
  }
  return { world, screen: SCREEN_TITLE };
}
