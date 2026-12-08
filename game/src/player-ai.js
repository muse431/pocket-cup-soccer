// Player brains: every footballer who is not the human's current player is steered here —
// the carrier dribbling, passing and shooting, team-mates offering and holding shape,
// opponents pressing, and both goalkeepers minding their lines. Movement itself is shared
// with the human's player through movePlayer, so everyone obeys the same legs and stamina.

import { BALL_HELD, kickBall } from './ball.js';
import { BALL_RADIUS, GOAL, PITCH, PLAYER_RADIUS, SPEED } from './config.js';
import { attackedGoalX, defendedGoalX } from './teams.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Move a player toward (tx, ty) at up to `speed`, slowing as he arrives. Stamina decides
 * what he can actually manage: a drained player asked to sprint only jogs.
 */
export function movePlayer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  let top = speed;
  if (player.stamina < 0.32 && top > SPEED.jog) top = SPEED.jog;
  const arrive = clamp(dist / 26, 0.25, 1);
  const pace = top * arrive;
  if (dist > 2) {
    player.vx = (dx / dist) * pace;
    player.vy = (dy / dist) * pace;
    player.facing = Math.atan2(dy, dx);
  } else {
    player.vx = 0;
    player.vy = 0;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = clamp(player.x, PITCH.left + PLAYER_RADIUS - 4, PITCH.right - PLAYER_RADIUS + 4);
  player.y = clamp(player.y, PITCH.top + PLAYER_RADIUS, PITCH.bottom - PLAYER_RADIUS);
  const moving = Math.hypot(player.vx, player.vy);
  if (moving > SPEED.run) player.stamina = Math.max(0, player.stamina - dt * 0.16);
  else if (moving < SPEED.jog) player.stamina = Math.min(1, player.stamina + dt * 0.07);
  return moving;
}

/** Distance from a player to the ball. */
function ballDist(player, ball) {
  return Math.hypot(ball.x - player.x, ball.y - player.y);
}

/** The best pass available to the carrier: a team-mate who is forward and in space. */
export function bestPassTarget(world, carrier) {
  const goalX = attackedGoalX(carrier.team, world.attackSigns);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate === carrier || mate.team !== carrier.team || mate.role === 'GK') continue;
    let openness = Infinity;
    for (const foe of world.players) {
      if (foe.team === carrier.team) continue;
      openness = Math.min(openness, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    const forward = -Math.abs(goalX - mate.x) / 60;
    const score = forward + openness / 34 - ballDist(mate, world.ball) / 220;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** Kick the ball from the carrier toward a point, at the given speed, with a little spread. */
export function strikeToward(world, carrier, tx, ty, speed) {
  const spread = world.rng.range(-0.045, 0.045);
  const angle = Math.atan2(ty - carrier.y, tx - carrier.x) + spread;
  kickBall(world.ball, Math.cos(angle) * speed, Math.sin(angle) * speed, carrier.team);
  carrier.kickCooldown = 0.45;
  world.events.push('kick');
}

/** The carrier's minute: dribble at the goal, shoot in range, pass when pressed. */
function playCarrier(world, carrier, dt) {
  const goalX = attackedGoalX(carrier.team, world.attackSigns);
  const distGoal = Math.hypot(goalX - carrier.x, PITCH.centreY - carrier.y);
  let nearestFoe = Infinity;
  for (const foe of world.players) {
    if (foe.team !== carrier.team) nearestFoe = Math.min(nearestFoe, ballDist(foe, world.ball));
  }
  if (carrier.kickCooldown <= 0) {
    if (distGoal < 205 && world.rng.chance(0.62)) {
      const corner = PITCH.centreY + (world.rng.chance(0.5) ? -1 : 1) * (GOAL.mouth / 2 - 16);
      strikeToward(world, carrier, goalX, corner, SPEED.shoot);
      return;
    }
    if (nearestFoe < 52 && world.rng.chance(0.8)) {
      const mate = bestPassTarget(world, carrier);
      if (mate !== null) {
        strikeToward(world, carrier, mate.x + mate.vx * 0.22, mate.y + mate.vy * 0.22, SPEED.pass);
        return;
      }
    }
    if (distGoal > 430 && world.rng.chance(0.012)) {
      const mate = bestPassTarget(world, carrier);
      if (mate !== null) strikeToward(world, carrier, mate.x, mate.y, SPEED.pass);
    }
  }
  // Dribble: at the goal, veering away from the nearest opponent.
  let ty = PITCH.centreY;
  for (const foe of world.players) {
    if (foe.team === carrier.team) continue;
    if (ballDist(foe, world.ball) < 74) ty += (carrier.y - foe.y) * 1.4;
  }
  const pace = nearestFoe < 60 ? SPEED.sprint : SPEED.run;
  movePlayer(carrier, goalX, clamp(ty, PITCH.top + 30, PITCH.bottom - 30), pace, dt);
}

/** A team-mate of the carrier: offer ahead of the ball, or hold a shifted shape. */
function playSupporter(world, player, dt) {
  const ball = world.ball;
  const shiftX = (ball.x - PITCH.centreX) * 0.34;
  const shiftY = (ball.y - PITCH.centreY) * 0.30;
  let tx = player.homeX + shiftX;
  let ty = player.homeY + shiftY;
  // The midfielder makes himself the passing option, a body ahead of the carrier.
  if (player.role === 'MF' && ball.owner !== null) {
    const sign = world.attackSigns[player.team];
    tx = ball.x + sign * 120;
    ty = clamp(ball.y + (player.team === 0 ? -70 : 70), PITCH.top + 40, PITCH.bottom - 40);
  }
  movePlayer(player, tx, ty, SPEED.jog, dt);
}

/** An opponent while the other team has the ball: the nearest two press, the rest hold. */
function playDefender(world, player, dt, pressRank) {
  const ball = world.ball;
  if (pressRank <= 1 && player.role !== 'GK') {
    const pace = ballDist(player, ball) < 130 ? SPEED.sprint : SPEED.run;
    movePlayer(player, ball.x, ball.y, pace, dt);
    tryTackle(world, player, dt);
    return;
  }
  const shiftX = (ball.x - PITCH.centreX) * 0.30;
  const shiftY = (ball.y - PITCH.centreY) * 0.34;
  movePlayer(player, player.homeX + shiftX, player.homeY + shiftY, SPEED.jog, dt);
}

/** A presser who reaches the carrier may win it clean or poke it loose. Keepers are protected. */
function tryTackle(world, player, dt) {
  const ball = world.ball;
  if (ball.state !== BALL_HELD || ball.owner === null || ball.owner.team === player.team) return;
  if (ball.owner.role === 'GK') return;
  if (ballDist(player, ball) > PLAYER_RADIUS + BALL_RADIUS + 7) return;
  if (player.kickCooldown > 0) return;
  player.kickCooldown = 0.8;
  if (world.rng.chance(0.55)) {
    ball.owner = player;
    ball.lastTouch = player.team;
    world.events.push('tackle');
  } else {
    const angle = world.rng.range(0, Math.PI * 2);
    kickBall(ball, Math.cos(angle) * 210, Math.sin(angle) * 210, player.team);
    world.events.push('tackle');
  }
}

/** The goalkeeper: guard the line, track the ball, dive at shots, punt what he gathers. */
function playKeeper(world, keeper, dt) {
  const ball = world.ball;
  const sign = world.attackSigns[keeper.team];
  const lineX = defendedGoalX(keeper.team, world.attackSigns);
  const homeX = lineX + sign * 22; // just inside the line he defends, never in the net
  if (ball.state === BALL_HELD && ball.owner === keeper) {
    keeper.holdTimer = (keeper.holdTimer ?? 0) + dt;
    movePlayer(keeper, homeX, PITCH.centreY, SPEED.walk, dt);
    if (keeper.holdTimer > 0.8) {
      keeper.holdTimer = 0;
      const mates = world.players.filter((p) => p.team === keeper.team && p.role !== 'GK');
      const mate = world.rng.pick(mates);
      strikeToward(world, keeper, mate.x, mate.y - 30, SPEED.clear);
    }
    return;
  }
  const targetY = clamp(ball.y, PITCH.centreY - GOAL.mouth / 2 - 24, PITCH.centreY + GOAL.mouth / 2 + 24);
  const incoming = ball.state !== BALL_HELD && Math.abs(ball.x - lineX) < 190 && Math.sign(ball.vx) === -sign && Math.abs(ball.vx) > 240;
  if (incoming) {
    const timeToLine = Math.abs((lineX - ball.x) / ball.vx);
    const meetY = clamp(ball.y + ball.vy * timeToLine, PITCH.centreY - GOAL.mouth / 2 - 8, PITCH.centreY + GOAL.mouth / 2 + 8);
    movePlayer(keeper, homeX, meetY, SPEED.keeperDive, dt);
  } else if (ball.state !== BALL_HELD && Math.abs(ball.x - lineX) < 120 && Math.abs(ball.y - PITCH.centreY) < 130 && Math.hypot(ball.vx, ball.vy) < 120) {
    movePlayer(keeper, ball.x, ball.y, SPEED.keeper, dt); // come and gather a loose ball in the box
  } else {
    movePlayer(keeper, homeX, targetY, SPEED.keeper, dt);
  }
}

/** Steer every player for one step. The human's current player is skipped (input owns him). */
export function updatePlayers(world, dt) {
  const ball = world.ball;
  // Pressing ranks: how close each outfield opponent is to the ball, nearest first.
  const pressRank = new Map();
  for (const team of [0, 1]) {
    const foes = world.players
      .filter((p) => p.team === team && p.role !== 'GK')
      .sort((a, b) => ballDist(a, ball) - ballDist(b, ball));
    foes.forEach((p, i) => pressRank.set(p, i));
  }
  // The order rotates with the tick: moving first is a small edge, and no team may
  // hold it every step.
  const count = world.players.length;
  const offset = (world.tick ?? 0) % count;
  for (let k = 0; k < count; k += 1) {
    const player = world.players[(k + offset) % count];
    if (player === world.controlled) continue;
    if (player.role === 'GK') {
      playKeeper(world, player, dt);
      continue;
    }
    if (ball.state === BALL_HELD && ball.owner === player) playCarrier(world, player, dt);
    else if (ball.state === BALL_HELD && ball.owner !== null && ball.owner.team === player.team) playSupporter(world, player, dt);
    else if (ball.state === BALL_HELD && ball.owner !== null) playDefender(world, player, dt, pressRank.get(player) ?? 9);
    else {
      // Loose ball: my team's nearest outfielder goes to it, the rest hold shape.
      const mine = world.players
        .filter((p) => p.team === player.team && p.role !== 'GK')
        .sort((a, b) => ballDist(a, ball) - ballDist(b, ball))[0];
      if (mine === player) movePlayer(player, ball.x, ball.y, SPEED.run, dt);
      else {
        const shiftX = (ball.x - PITCH.centreX) * 0.3;
        const shiftY = (ball.y - PITCH.centreY) * 0.3;
        movePlayer(player, player.homeX + shiftX, player.homeY + shiftY, SPEED.jog, dt);
      }
    }
  }
}

/** A free ball at a player's feet is his: slow balls are trapped, faster ones may bounce off. */
export function collectLooseBalls(world) {
  const ball = world.ball;
  if (ball.state === BALL_HELD) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  // The nearest man in reach takes it — never simply the first in the squad list, or
  // one team would win every contested ball by ordering alone.
  let nearest = null;
  let nearestDist = Infinity;
  for (const player of world.players) {
    const dist = ballDist(player, ball);
    if (dist <= PLAYER_RADIUS + BALL_RADIUS + 3 && dist < nearestDist) {
      nearest = player;
      nearestDist = dist;
    }
  }
  if (nearest === null) return;
  const player = nearest;
  // A keeper set on his line stops most of what reaches him; an outfielder's body
  // blocks a fast ball only about half the time, and slow balls are trapped by anyone.
  const trapChance = player.role === 'GK' ? 0.82 : 0.45;
  if (speed < 300 || world.rng.chance(trapChance)) {
    ball.state = BALL_HELD;
    ball.owner = player;
    ball.lastTouch = player.team;
    ball.vx = 0;
    ball.vy = 0;
    player.kickCooldown = Math.max(player.kickCooldown, 0.18);
    world.events.push('trap');
  } else {
    const angle = Math.atan2(ball.y - player.y, ball.x - player.x);
    ball.vx = Math.cos(angle) * speed * 0.42;
    ball.vy = Math.sin(angle) * speed * 0.42;
    ball.lastTouch = player.team;
    world.events.push('block');
  }
}
