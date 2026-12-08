// The renderer: grass first, then shadows, the ball with its trail, the players with
// their numbers, the human's marker, and the scoreboard over the top of it all.

import { BALL_RADIUS, PLAYER_RADIUS } from './config.js';
import { drawPitch } from './pitch.js';
import { drawFullTimePanel, drawGoalBanner, drawHalfBanner, drawScoreboard, drawTitlePanel } from './scoreboard.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

/** An ellipse of soft shadow under a body. */
function shadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + r * 0.82, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** One footballer: shadow, socks, a big kit shirt with a shorts band, his head, a
 *  direction wedge on the rim, and his number on his chest — readable at a glance. */
function drawPlayer(ctx, player, now) {
  const bounce = player.celebrate > 0 ? Math.abs(Math.sin(now * 9 + player.number)) * 8 : 0;
  const x = player.x;
  const y = player.y - bounce;
  const fx = Math.cos(player.facing);
  const fy = Math.sin(player.facing);
  shadow(ctx, player.x, player.y, PLAYER_RADIUS);
  // Socks: two studs ahead of him in the way he faces.
  ctx.fillStyle = player.kit.trim;
  ctx.beginPath();
  ctx.arc(x + fx * 11 - fy * 6, y + fy * 11 + fx * 6, 5, 0, Math.PI * 2);
  ctx.arc(x + fx * 11 + fy * 6, y + fy * 11 - fx * 6, 5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt: a big kit-coloured disc with a rim (dark for the keeper, so the yellow pops).
  const grad = ctx.createRadialGradient(x - 5, y - 6, 3, x, y, PLAYER_RADIUS + 2);
  grad.addColorStop(0, player.kit.kit);
  grad.addColorStop(1, player.kit.kitDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.role === 'GK' ? '#22252a' : 'rgba(0,0,0,0.28)';
  ctx.lineWidth = player.role === 'GK' ? 2.4 : 1.2;
  ctx.stroke();
  // Shorts: a trim-coloured band across the lower half of the disc.
  ctx.fillStyle = player.kit.trim;
  ctx.beginPath();
  ctx.arc(x, y + 3, PLAYER_RADIUS * 0.66, 0, Math.PI);
  ctx.fill();
  // Head.
  ctx.fillStyle = player.kit.skin ?? '#f2c79b';
  ctx.beginPath();
  ctx.arc(x + fx * 4, y + fy * 4, 6, 0, Math.PI * 2);
  ctx.fill();
  // Direction wedge: a pale arrowhead on the rim in the way he runs.
  const px = -fy;
  const py = fx;
  const ax = x + fx * (PLAYER_RADIUS - 2);
  const ay = y + fy * (PLAYER_RADIUS - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(ax + fx * 7, ay + fy * 7);
  ctx.lineTo(ax + px * 5, ay + py * 5);
  ctx.lineTo(ax - px * 5, ay - py * 5);
  ctx.closePath();
  ctx.fill();
  // Number: outlined so it reads on either kit.
  const nx = x - fx * 4;
  const ny = y - fy * 4 - 1;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.strokeText(String(player.number), nx, ny);
  ctx.fillStyle = player.kit.textOnKit;
  ctx.fillText(String(player.number), nx, ny);
  ctx.textAlign = 'left';
  // Raised arms while his team celebrates a goal.
  if (player.celebrate > 0) {
    ctx.strokeStyle = player.kit.kit;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 10);
    ctx.lineTo(x - 17, y - 24 - bounce);
    ctx.moveTo(x + 8, y - 10);
    ctx.lineTo(x + 17, y - 24 - bounce);
    ctx.stroke();
  }
}

/** The human's man wears a gold ring and a bobbing arrow, so he is never lost. */
function drawHumanMarker(ctx, world, now) {
  const me = world.controlled;
  if (me === null || me === undefined) return;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(me.x, me.y, PLAYER_RADIUS + 5, 0, Math.PI * 2);
  ctx.stroke();
  const bob = Math.sin(now * 5) * 2.4;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(me.x, me.y - PLAYER_RADIUS - 16 + bob);
  ctx.lineTo(me.x - 6, me.y - PLAYER_RADIUS - 25 + bob);
  ctx.lineTo(me.x + 6, me.y - PLAYER_RADIUS - 25 + bob);
  ctx.closePath();
  ctx.fill();
  // Stamina: a slim bar under his boots, gold while he has legs, red when he does not.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(me.x - 17, me.y + PLAYER_RADIUS + 6, 34, 5);
  ctx.fillStyle = me.stamina > 0.32 ? '#ffd94d' : '#ff5b5b';
  ctx.fillRect(me.x - 17, me.y + PLAYER_RADIUS + 6, 34 * me.stamina, 5);
}

/** The ball: a motion streak along its flight, its fading trail, then the white ball
 *  itself with its panels — big enough to find at a glance, with speed you can see. */
function drawBall(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 200) {
    const nx = ball.vx / speed;
    const ny = ball.vy / speed;
    const len = Math.min(48, speed * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ball.x - nx * (BALL_RADIUS + 2), ball.y - ny * (BALL_RADIUS + 2));
    ctx.lineTo(ball.x - nx * (BALL_RADIUS + 2 + len), ball.y - ny * (BALL_RADIUS + 2 + len));
    ctx.stroke();
  }
  for (let i = 0; i < ball.trail.length; i += 1) {
    const t = ball.trail[i];
    const a = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${0.14 + a * 0.22})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_RADIUS * (0.55 + a * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }
  shadow(ctx, ball.x, ball.y + 2, BALL_RADIUS);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#22252a';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.arc(ball.x - 5.4, ball.y - 4.2, 2.1, 0, Math.PI * 2);
  ctx.arc(ball.x + 5.4, ball.y - 4.2, 2.1, 0, Math.PI * 2);
  ctx.arc(ball.x, ball.y + 6.2, 2.1, 0, Math.PI * 2);
  ctx.fill();
}

/** Compose one frame. `screen` is the title screen or open play. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world, screen, now) {
      drawPitch(ctx);
      drawBall(ctx, world.ball);
      const sorted = [...world.players].sort((a, b) => a.y - b.y);
      for (const player of sorted) drawPlayer(ctx, player, now);
      if (screen === SCREEN_PLAY) drawHumanMarker(ctx, world, now);
      drawScoreboard(ctx, world);
      drawGoalBanner(ctx, world);
      drawHalfBanner(ctx, world);
      if (screen === SCREEN_TITLE) drawTitlePanel(ctx);
      drawFullTimePanel(ctx, world);
    },
  };
}
