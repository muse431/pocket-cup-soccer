// The referee: the match's clock and its set pieces. He starts halves, counts goals,
// restarts play after the ball leaves the pitch, and blows for full time. The physics and
// the players live elsewhere; this file only decides what happens next.

import { BALL_FREE, BALL_HELD, resetBall } from './ball.js';
import { CLOCK_RATE, PITCH } from './config.js';
import { placeKickoff } from './teams.js';

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_RESTART = 'restart';
export const PHASE_GOAL = 'goal';
export const PHASE_HALF = 'half';
export const PHASE_FULL = 'full';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A fresh match: 0-0, first half, Reds to kick off attacking the right goal. */
export function startMatch(world) {
  world.score = [0, 0];
  world.half = 1;
  world.clockMinutes = 0;
  world.attackSigns = [1, -1];
  world.lastScorer = -1;
  setupKickoff(world, 0);
}

/** Everyone back to formation, ball on the spot, given to `team`'s forward. */
export function setupKickoff(world, team) {
  placeKickoff(world.players, world.attackSigns);
  resetBall(world.ball);
  const forward = world.players.find((p) => p.team === team && p.role === 'FW');
  if (forward !== undefined) {
    world.ball.state = BALL_HELD;
    world.ball.owner = forward;
    world.ball.lastTouch = team;
  }
  world.phase = PHASE_KICKOFF;
  world.phaseTimer = 1.15;
  world.restartTeam = team;
}

/** A goal at one end: the team attacking that end scores. Banner, then the other team kicks off. */
function registerGoal(world, atRight) {
  const scorer = world.attackSigns[0] === (atRight ? 1 : -1) ? 0 : 1;
  world.score[scorer] += 1;
  world.lastScorer = scorer;
  world.phase = PHASE_GOAL;
  world.phaseTimer = 2.9;
  for (const player of world.players) {
    if (player.team === scorer) player.celebrate = 2.9;
  }
  world.events.push('goal');
}

/** The ball left the pitch without going in: throw-in, corner or goal kick, by where and who touched it last. */
function restartOut(world, event) {
  const ball = world.ball;
  if (event === 'out-top' || event === 'out-bottom') {
    const team = 1 - ball.lastTouch;
    ball.x = clamp(ball.x, PITCH.left + 14, PITCH.right - 14);
    ball.y = event === 'out-top' ? PITCH.top + 10 : PITCH.bottom - 10;
    ball.vx = 0;
    ball.vy = 0;
    ball.state = BALL_FREE;
    ball.owner = null;
    world.phase = PHASE_RESTART;
    world.phaseTimer = 0.85;
    world.restartTeam = team;
    world.events.push('whistle');
    return;
  }
  // Over a goal line without going in.
  const atRight = event === 'out-right';
  const lineX = atRight ? PITCH.right : PITCH.left;
  const defendingTeam = world.attackSigns[0] === (atRight ? -1 : 1) ? 0 : 1;
  const attackingTeam = 1 - defendingTeam;
  if (ball.lastTouch === attackingTeam) {
    // Goal kick: the defending keeper takes it (his AI will punt it upfield).
    const keeper = world.players.find((p) => p.team === defendingTeam && p.role === 'GK');
    if (keeper !== undefined) {
      ball.state = BALL_HELD;
      ball.owner = keeper;
      ball.lastTouch = defendingTeam;
      keeper.holdTimer = 0.3;
    }
    world.events.push('whistle');
  } else {
    // Corner: ball on the nearest corner arc, attacking team to take it.
    ball.x = lineX + (atRight ? -12 : 12);
    ball.y = ball.y < PITCH.centreY ? PITCH.top + 12 : PITCH.bottom - 12;
    ball.vx = 0;
    ball.vy = 0;
    ball.state = BALL_FREE;
    ball.owner = null;
    world.phase = PHASE_RESTART;
    world.phaseTimer = 0.85;
    world.restartTeam = attackingTeam;
    world.events.push('whistle');
  }
}

/** What the ball crossing a boundary means, once per crossing. */
export function handleBallEvent(world, event) {
  if (event === null) return;
  if (event === 'goal-left') registerGoal(world, false);
  else if (event === 'goal-right') registerGoal(world, true);
  else restartOut(world, event);
}

/**
 * Advance the referee one step: the clock during open play, and the timers that move the
 * match from kickoff to play, from a goal to the next kickoff, and at 45 and 90 minutes.
 */
export function stepReferee(world, dt) {
  if (world.phase === PHASE_PLAY) {
    world.clockMinutes += dt * CLOCK_RATE; // match minutes per real second of open play
    if (world.clockMinutes >= 45 && world.half === 1) {
      world.phase = PHASE_HALF;
      world.phaseTimer = 2.8;
      world.events.push('whistle');
      return;
    }
    if (world.clockMinutes >= 90) {
      world.clockMinutes = 90;
      world.phase = PHASE_FULL;
      world.phaseTimer = 0;
      world.events.push('fulltime');
      return;
    }
  }
  if (world.phaseTimer > 0) {
    world.phaseTimer -= dt;
    if (world.phaseTimer > 0) return;
    if (world.phase === PHASE_KICKOFF || world.phase === PHASE_RESTART) {
      world.phase = PHASE_PLAY;
    } else if (world.phase === PHASE_GOAL) {
      setupKickoff(world, 1 - world.lastScorer);
    } else if (world.phase === PHASE_HALF) {
      world.half = 2;
      world.clockMinutes = 45;
      world.attackSigns = [-world.attackSigns[0], -world.attackSigns[1]];
      setupKickoff(world, 1);
    }
  }
}

/** The clock as the scoreboard shows it: M:SS of match time. */
export function clockText(world) {
  const totalSeconds = Math.floor(world.clockMinutes * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** The winning team's index at full time, or -1 for a draw. */
export function winner(world) {
  if (world.score[0] === world.score[1]) return -1;
  return world.score[0] > world.score[1] ? 0 : 1;
}
