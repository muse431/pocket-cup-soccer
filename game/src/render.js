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

/** One footballer: shadow, shirt, shorts band, head, and his number on his chest. */
function drawPlayer(ctx, player, now) {
  const bounce = player.celebrate > 0 ? Math.abs(Math.sin(now * 9 + player.number)) * 7 : 0;
  const x = player.x;
  const y = player.y - bounce;
  shadow(ctx, player.x, player.y, PLAYER_RADIUS);
  // Legs: two dark studs in the way he faces.
  ctx.fillStyle = player.kit.trim;
  const fx = Math.cos(player.facing);
  const fy = Math.sin(player.facing);
  ctx.beginPath();
  ctx.arc(x + fx * 8 - fy * 5, y + fy * 8 + fx * 5, 4, 0, Math.PI * 2);
  ctx.arc(x + fx * 8 + fy * 5, y + fy * 8 - fx * 5, 4, 0, Math.PI * 2);
  ctx.fill();
  // Shirt.
  const grad = ctx.createRadialGradient(x - 4, y - 5, 3, x, y, PLAYER_RADIUS + 2);
  grad.addColorStop(0, player.kit.kit);
  grad.addColorStop(1, player.kit.kitDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Head.
  ctx.fillStyle = player.kit.skin ?? '#f2c79b';
  ctx.beginPath();
  ctx.arc(x + fx * 3, y + fy * 3, 5.2, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = player.kit.textOnKit;
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x - fx * 3, y - fy * 3 + 1);
  ctx.textAlign = 'left';
  // Raised arms while his team celebrates a goal.
  if (player.celebrate > 0) {
    ctx.strokeStyle = player.kit.kit;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 8);
    ctx.lineTo(x - 13, y - 18 - bounce);
    ctx.moveTo(x + 6, y - 8);
    ctx.lineTo(x + 13, y - 18 - bounce);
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
  ctx.fillRect(me.x - 14, me.y + PLAYER_RADIUS + 6, 28, 4);
  ctx.fillStyle = me.stamina > 0.32 ? '#ffd94d' : '#ff5b5b';
  ctx.fillRect(me.x - 14, me.y + PLAYER_RADIUS + 6, 28 * me.stamina, 4);
}

/** The ball: its fading trail first, then the white ball itself with its panels. */
function drawBall(ctx, ball) {
  for (let i = 0; i < ball.trail.length; i += 1) {
    const t = ball.trail[i];
    const a = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${0.10 + a * 0.16})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_RADIUS * (0.5 + a * 0.5), 0, Math.PI * 2);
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
  ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2);
  ctx.arc(ball.x - 4.4, ball.y - 3.4, 1.7, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.4, ball.y - 3.4, 1.7, 0, Math.PI * 2);
  ctx.arc(ball.x, ball.y + 5, 1.7, 0, Math.PI * 2);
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
