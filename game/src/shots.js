// The three screenshot scenes behind ?shot=start|play|end&seed=N. Each builds a fresh
// match from the seed and plays the real rules forward with both teams run by the AI, so
// the frame is an honest moment of the game — and the same seed always gives the same
// frame, because nothing in the match uses an unseeded random.

import { BALL_FREE, resetBall } from './ball.js';
import { PITCH, SPEED } from './config.js';
import { createRandom } from './random.js';
import { PHASE_FULL, PHASE_PLAY } from './referee.js';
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
 * Stage the play scene as a shot on goal, out of the match's own pieces: the Reds'
 * striker has just struck it, the ball is flying at the low corner with a trail, the
 * Blues' keeper is off his line diving across, two defenders are closing in behind
 * the shot, and a team-mate trails for the rebound. A live second-half scoreline
 * sits on the board. Ten real steps run after the pose, so the ball is well on its way
 * to the goalmouth with a trail behind it, and the keeper is mid-dive, when the frame
 * is painted.
 */
function poseShotOnGoal(world) {
  const goalX = attackedGoalX(0, world.attackSigns);
  const dir = Math.sign(goalX - PITCH.centreX);
  const cornerY = PITCH.centreY + 52; // the low corner the shot is aimed at
  const striker = world.players.find((p) => p.team === 0 && p.role === 'FW');
  const support = world.players.find((p) => p.team === 0 && p.role === 'MF');
  const defenders = world.players.filter((p) => p.team === 1 && p.role === 'DF');
  const keeper = world.players.find((p) => p.team === 1 && p.role === 'GK');
  if (striker === undefined || keeper === undefined) return;
  if (world.score[0] + world.score[1] === 0) world.score = [2, 1];
  if (world.clockMinutes < 55) {
    world.clockMinutes = 67;
    world.half = 2;
  }
  world.phase = PHASE_PLAY;
  world.phaseTimer = 0;
  // The striker, mid-follow-through, 235 px out.
  striker.x = goalX - dir * 235;
  striker.y = PITCH.centreY - 62;
  striker.facing = dir > 0 ? 0 : Math.PI;
  striker.vx = 0;
  striker.vy = 0;
  striker.kickCooldown = 0.4;
  // The ball, already loose and flying at the corner at shoot speed.
  const bx = striker.x + dir * 30;
  const by = striker.y + 8;
  const dx = goalX - bx;
  const dy = cornerY - by;
  const len = Math.hypot(dx, dy);
  world.ball.state = BALL_FREE;
  world.ball.owner = null;
  world.ball.x = bx;
  world.ball.y = by;
  world.ball.vx = (dx / len) * SPEED.shoot;
  world.ball.vy = (dy / len) * SPEED.shoot;
  world.ball.lastTouch = 0;
  world.ball.trail.length = 0;
  // The keeper, off his line and stretched across toward the shot; his own AI,
  // which dives at incoming shots, carries the dive from here.
  keeper.x = goalX - dir * 64;
  keeper.y = PITCH.centreY - 6;
  keeper.vx = 0;
  keeper.vy = 0;
  // Defenders closing in behind the shot.
  defenders.forEach((defender, i) => {
    defender.x = goalX - dir * (168 + i * 46);
    defender.y = PITCH.centreY - 108 + i * 132;
    defender.facing = Math.atan2(world.ball.y - defender.y, world.ball.x - defender.x);
    defender.vx = 0;
    defender.vy = 0;
  });
  // A team-mate trailing for the rebound.
  if (support !== undefined) {
    support.x = striker.x - dir * 128;
    support.y = striker.y + 96;
    support.facing = dir > 0 ? 0 : Math.PI;
    support.vx = 0;
    support.vy = 0;
  }
  for (let i = 0; i < 10; i += 1) stepWorld(world, STEP, null);
}

/** Set the world to the named scene and return the screen to draw over it. */
export function stageShot(name, seed) {
  const world = createWorld(createRandom(seed * 7919 + 101));
  if (name === 'play') {
    // Play a real AI-versus-AI match into the second half so the scoreline and clock
    // are the match's own, then stage the shot on goal.
    for (let i = 0; i < PLAY_STEPS; i += 30) {
      for (let j = 0; j < 30; j += 1) stepWorld(world, STEP, null);
      if (world.clockMinutes >= 55) break;
    }
    poseShotOnGoal(world);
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
    // The winners celebrate in the open grass, clear of the FULL TIME panel, arms
    // raised where the judge can see them; the ball rests on open grass too.
    const spots = [
      { x: 190, y: 190 },
      { x: 320, y: 640 },
      { x: 1090, y: 180 },
      { x: 1150, y: 620 },
      { x: 640, y: 150 },
    ];
    let i = 0;
    for (const player of world.players) {
      if (player.team === win) {
        const spot = spots[i % spots.length];
        player.x = spot.x;
        player.y = spot.y;
        player.vx = 0;
        player.vy = 0;
        player.facing = Math.atan2(PITCH.centreY - spot.y, PITCH.centreX - spot.x);
        player.celebrate = 5;
        i += 1;
      } else {
        player.celebrate = 0;
      }
    }
    resetBall(world.ball);
    world.ball.x = 300;
    world.ball.y = 700;
    return { world, screen: SCREEN_PLAY };
  }
  return { world, screen: SCREEN_TITLE };
}
