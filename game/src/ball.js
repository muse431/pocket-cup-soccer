// The ball: a position, a velocity, friction, wall bounces, post bounces and a short trail
// so a fast shot still reads on a still screenshot. Goals and out-of-bounds are the
// referee's business; this file only moves the ball and reports what it crossed.

import { BALL_RADIUS, GOAL, PITCH } from './config.js';

export const BALL_FREE = 0;
export const BALL_HELD = 1;

export function createBall() {
  return {
    x: PITCH.centreX,
    y: PITCH.centreY,
    vx: 0,
    vy: 0,
    state: BALL_FREE,
    owner: null, // the player dribbling it, when state is BALL_HELD
    lastTouch: 0, // team index that last kicked or carried it
    trail: [], // recent {x, y, speed} while it flies, oldest first
    spin: 0,
  };
}

/** Put the ball back on the centre spot, still. */
export function resetBall(ball) {
  ball.x = PITCH.centreX;
  ball.y = PITCH.centreY;
  ball.vx = 0;
  ball.vy = 0;
  ball.state = BALL_FREE;
  ball.owner = null;
  ball.trail.length = 0;
}

/** Kick the ball: it leaves the owner's feet with the given velocity. */
export function kickBall(ball, vx, vy, teamIndex) {
  ball.state = BALL_FREE;
  ball.owner = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.lastTouch = teamIndex;
  ball.spin += 1;
}

/**
 * Advance a free ball one step. Returns a small event object: which boundary it crossed
 * ('goal-left', 'goal-right', 'out-left', 'out-right', 'out-top', 'out-bottom') or null.
 */
export function stepBall(ball, dt) {
  if (ball.state === BALL_HELD) return null;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.exp(-1.15 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 7) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Remember the flight for the trail, but only while it is moving fast enough to blur.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 190) {
    ball.trail.push({ x: ball.x, y: ball.y, speed });
    if (ball.trail.length > 9) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }

  const inMouth = Math.abs(ball.y - PITCH.centreY) < GOAL.mouth / 2 - 2;

  // Goal posts: two small circles at each mouth corner; the ball bounces off them.
  for (const lineX of [PITCH.left, PITCH.right]) {
    for (const postY of [PITCH.centreY - GOAL.mouth / 2, PITCH.centreY + GOAL.mouth / 2]) {
      const dx = ball.x - lineX;
      const dy = ball.y - postY;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + GOAL.postRadius;
      if (dist > 0.01 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = lineX + nx * minDist;
        ball.y = postY + ny * minDist;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.7 * dot * nx;
          ball.vy -= 1.7 * dot * ny;
        }
      }
    }
  }

  if (ball.x < PITCH.left - BALL_RADIUS) return inMouth ? 'goal-left' : 'out-left';
  if (ball.x > PITCH.right + BALL_RADIUS) return inMouth ? 'goal-right' : 'out-right';
  if (ball.y < PITCH.top - BALL_RADIUS) {
    ball.y = PITCH.top - BALL_RADIUS;
    return 'out-top';
  }
  if (ball.y > PITCH.bottom + BALL_RADIUS) {
    ball.y = PITCH.bottom + BALL_RADIUS;
    return 'out-bottom';
  }
  return null;
}

/** Hold the ball at its owner's feet, a touch ahead of him in the way he faces — just
 *  clear of his boots, so a dribble still reads as a man with a ball, not a ball inside
 *  a man. */
export function carryBall(ball) {
  if (ball.state !== BALL_HELD || ball.owner === null) return;
  const owner = ball.owner;
  ball.x = owner.x + Math.cos(owner.facing) * 22;
  ball.y = owner.y + Math.sin(owner.facing) * 22;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail.length = 0;
}
