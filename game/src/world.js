// The world: one match, whole. It owns the players, the ball and the referee's state, and
// its step() is the only way time passes — players think, the human's man is steered, the
// ball moves, and the referee has the last word.

import { BALL_HELD, carryBall, stepBall } from './ball.js';
import { createBall } from './ball.js';
import { PITCH, SPEED } from './config.js';
import { bestPassTarget, collectLooseBalls, movePlayer, strikeToward, updatePlayers } from './player-ai.js';
import { PHASE_FULL, PHASE_GOAL, PHASE_HALF, PHASE_KICKOFF, PHASE_PLAY, PHASE_RESTART, handleBallEvent, startMatch, stepReferee } from './referee.js';
import { attackedGoalX, createTeams, outfielders } from './teams.js';

export function createWorld(rng) {
  const world = {
    rng,
    players: createTeams(),
    ball: createBall(),
    score: [0, 0],
    half: 1,
    clockMinutes: 0,
    attackSigns: [1, -1],
    phase: PHASE_KICKOFF,
    phaseTimer: 0,
    restartTeam: 0,
    lastScorer: -1,
    events: [],
    humanTeam: 0,
    controlled: null,
    tick: 0,
  };
  startMatch(world);
  world.phase = PHASE_KICKOFF;
  return world;
}

/** Begin again from 0-0 (the title screen's kick-off and the full-time restart). */
export function resetWorld(world) {
  startMatch(world);
}

/**
 * Pick the human's player: the outfielder of his team nearest the ball, changing only
 * when another is clearly nearer, so control does not flicker between two men.
 */
function pickControlled(world) {
  const ball = world.ball;
  let best = null;
  let bestDist = Infinity;
  for (const player of outfielders(world.players, world.humanTeam)) {
    const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  if (world.controlled === null || world.controlled.team !== world.humanTeam) {
    world.controlled = best;
    return;
  }
  const current = Math.hypot(ball.x - world.controlled.x, ball.y - world.controlled.y);
  if (ball.state === BALL_HELD && ball.owner !== null && ball.owner.team === world.humanTeam) {
    world.controlled = ball.owner;
  } else if (best !== null && bestDist < current - 46) {
    world.controlled = best;
  }
}

/** Steer the human's player from the input state: run, sprint, shoot, pass, switch. */
function applyHuman(world, human, dt) {
  pickControlled(world);
  const me = world.controlled;
  if (me === null) return;
  if (human.switchPressed) {
    // Hand control to the next-nearest outfielder.
    const others = world.players
      .filter((p) => p.team === world.humanTeam && p.role !== 'GK' && p !== me)
      .sort((a, b) => Math.hypot(world.ball.x - a.x, world.ball.y - a.y) - Math.hypot(world.ball.x - b.x, world.ball.y - b.y));
    if (others.length > 0) world.controlled = others[0];
    return;
  }
  const speed = human.sprint ? SPEED.sprint : SPEED.run;
  if (human.mx !== 0 || human.my !== 0) {
    movePlayer(me, me.x + human.mx * 40, me.y + human.my * 40, speed, dt);
  } else {
    me.vx = 0;
    me.vy = 0;
    me.facing = Math.atan2(world.ball.y - me.y, world.ball.x - me.x);
  }
  const ball = world.ball;
  if (ball.state === BALL_HELD && ball.owner === me && me.kickCooldown <= 0) {
    if (human.shootPressed) {
      const goalX = attackedGoalX(me.team, world.attackSigns);
      strikeToward(world, me, goalX, PITCH.centreY + human.my * 60, SPEED.shoot);
    } else if (human.passPressed) {
      const mate = bestPassTarget(world, me);
      if (mate !== null) strikeToward(world, me, mate.x + mate.vx * 0.2, mate.y + mate.vy * 0.2, SPEED.pass);
    }
  }
}

/**
 * Advance the whole match by dt. `human` is the input state, or null when nobody is
 * playing (the screenshot scenes, where both teams are run by the AI).
 */
export function stepWorld(world, dt, human) {
  world.events.length = 0;
  world.tick += 1;
  stepReferee(world, dt);
  const live = world.phase === PHASE_PLAY || world.phase === PHASE_RESTART;
  if (world.phase === PHASE_KICKOFF || live) {
    if (human !== null && live) applyHuman(world, human, dt);
    if (world.phase !== PHASE_KICKOFF) {
      updatePlayers(world, dt);
      // During a restart the ball waits for the team that was awarded it.
      if (world.phase === PHASE_PLAY) collectLooseBalls(world);
    }
    carryBall(world.ball);
    if (live) {
      const event = stepBall(world.ball, dt);
      handleBallEvent(world, event);
    }
  }
  for (const player of world.players) {
    if (player.celebrate > 0) player.celebrate -= dt;
    if (player.kickCooldown > 0) player.kickCooldown -= dt;
  }
}

export { PHASE_FULL, PHASE_GOAL, PHASE_HALF, PHASE_PLAY };
