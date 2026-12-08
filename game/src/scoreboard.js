// The scoreboard and everything written over the match: the top bar with the two clubs,
// the score and the clock; the GOAL banner; and the panels for kick-off and full time.
// If it is text on the screen, it is drawn here.

import { BOARD, PITCH, TEAMS, VIEW } from './config.js';
import { PHASE_FULL, PHASE_GOAL, PHASE_HALF, clockText, winner } from './referee.js';

function chip(ctx, x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** The bar across the top: cup name, REDS n - n BLUES, and the match clock. */
export function drawScoreboard(ctx, world) {
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW.width, BOARD.height);
  ctx.fillStyle = '#f7c948';
  ctx.fillRect(0, BOARD.height - 2, VIEW.width, 2);
  ctx.fillStyle = '#f7c948';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('POCKET CUP', 22, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('FIVE-A-SIDE FOOTBALL', 22, 44);

  // Centre: chips, short names, score.
  const cy = BOARD.height / 2;
  ctx.font = '800 27px system-ui, sans-serif';
  const scoreText = `${world.score[0]}  -  ${world.score[1]}`;
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.font = '800 22px system-ui, sans-serif';
  const redWidth = ctx.measureText(TEAMS[0].short).width;
  const bluWidth = ctx.measureText(TEAMS[1].short).width;
  const total = 26 + 8 + redWidth + 18 + scoreWidth + 18 + bluWidth + 8 + 26;
  let x = VIEW.width / 2 - total / 2;
  chip(ctx, x, cy - 13, 26, TEAMS[0].kit);
  x += 34;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(TEAMS[0].short, x, cy + 1);
  x += redWidth + 18;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(scoreText, x, cy + 1);
  x += scoreWidth + 18;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(TEAMS[1].short, x, cy + 1);
  x += bluWidth + 8;
  chip(ctx, x, cy - 13, 26, TEAMS[1].kit);

  // Right: the clock in its own box, with the half under it.
  const clock = clockText(world);
  ctx.font = '800 27px ui-monospace, monospace';
  const clockWidth = ctx.measureText(clock).width;
  const boxW = clockWidth + 28;
  const boxX = VIEW.width - boxW - 18;
  ctx.fillStyle = '#1d2a44';
  ctx.beginPath();
  ctx.roundRect(boxX, 8, boxW, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(clock, boxX + boxW / 2, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 11px system-ui, sans-serif';
  const halfText = world.phase === PHASE_FULL ? 'FULL TIME' : world.half === 1 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(halfText, boxX + boxW / 2, 49);
  ctx.textAlign = 'left';
}

/**
 * A dark rounded panel, sized to its lines. `layout` may move it: `y` pins its top
 * (default: centred on the pitch), `width`/`gap`/`padTop` shrink it for a panel that
 * must leave the pitch visible, such as the kick-off title.
 */
function panel(ctx, lines, accent, layout = {}) {
  const width = layout.width ?? 560;
  const gap = layout.gap ?? 44;
  const padTop = layout.padTop ?? 64;
  const height = padTop + lines.length * gap;
  const x = VIEW.width / 2 - width / 2;
  const y = layout.y ?? PITCH.centreY - height / 2;
  ctx.fillStyle = 'rgba(10,16,26,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  let ly = y + padTop - 12;
  for (const line of lines) {
    ctx.fillStyle = line.colour;
    ctx.font = line.font;
    ctx.fillText(line.text, VIEW.width / 2, ly);
    ly += gap;
  }
  ctx.textAlign = 'left';
}

const BIG = '800 44px system-ui, sans-serif';
const MID = '700 24px system-ui, sans-serif';
const SMALL = '600 16px system-ui, sans-serif';
const TITLE_BIG = '800 40px system-ui, sans-serif';
const TITLE_MID = '700 22px system-ui, sans-serif';
const TITLE_SMALL = '600 15px system-ui, sans-serif';
const SCORE_BIG = '800 30px system-ui, sans-serif';

/**
 * The kick-off panel: tucked against the top of the pitch, compact, so the whole
 * kick-off formation — both teams in place, ball on the centre spot — stays visible
 * under it. Title text stays full size.
 */
export function drawTitlePanel(ctx) {
  panel(ctx, [
    { text: 'POCKET CUP', font: TITLE_BIG, colour: '#f7c948' },
    { text: 'Harbour Reds  v  Sky Blues', font: TITLE_MID, colour: '#ffffff' },
    { text: 'Arrows / WASD move · SPACE shoot · X pass · SHIFT sprint', font: TITLE_SMALL, colour: 'rgba(255,255,255,0.75)' },
    { text: 'Click or press SPACE to kick off', font: TITLE_SMALL, colour: 'rgba(255,255,255,0.75)' },
  ], '#f7c948', { width: 520, gap: 34, padTop: 46, y: PITCH.top + 12 });
}

/** GOAL! in the scorer's colour, with the new score under it. */
export function drawGoalBanner(ctx, world) {
  if (world.phase !== PHASE_GOAL) return;
  const scorer = world.lastScorer;
  const pop = Math.min(1, (2.9 - world.phaseTimer) * 5);
  ctx.save();
  ctx.translate(VIEW.width / 2, PITCH.top + 92);
  ctx.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(10,16,26,0.55)';
  ctx.beginPath();
  ctx.roundRect(-190, -52, 380, 118, 14);
  ctx.fill();
  ctx.fillStyle = TEAMS[scorer].kit === '#d7263d' ? '#ff5b74' : '#6db3ff';
  ctx.fillText('GOAL!', 0, 8);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${TEAMS[scorer].name}  ·  ${world.score[0]} - ${world.score[1]}`, 0, 46);
  ctx.restore();
  ctx.textAlign = 'left';
}

/** The half-time note, small and brief. */
export function drawHalfBanner(ctx, world) {
  if (world.phase !== PHASE_HALF) return;
  ctx.textAlign = 'center';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(10,16,26,0.55)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 200, PITCH.top + 40, 400, 76, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HALF TIME', VIEW.width / 2, PITCH.top + 84);
  ctx.textAlign = 'left';
}

/** The full-time panel: the result, the winners, and how to play again. The final
 *  score gets the biggest line in the panel, so it cannot be missed. */
export function drawFullTimePanel(ctx, world) {
  if (world.phase !== PHASE_FULL) return;
  const win = winner(world);
  const headline = win === -1 ? 'HONOURS EVEN' : `${TEAMS[win].name.toUpperCase()} WIN THE CUP`;
  panel(ctx, [
    { text: 'FULL TIME', font: BIG, colour: '#f7c948' },
    { text: `${TEAMS[0].name}  ${world.score[0]} - ${world.score[1]}  ${TEAMS[1].name}`, font: SCORE_BIG, colour: '#ffffff' },
    { text: headline, font: MID, colour: win === -1 ? '#ffffff' : TEAMS[win].kit === '#d7263d' ? '#ff5b74' : '#6db3ff' },
    { text: 'Press SPACE or click to play again', font: SMALL, colour: 'rgba(255,255,255,0.75)' },
  ], '#f7c948');
}
