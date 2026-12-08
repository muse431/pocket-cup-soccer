// The pitch: striped grass, white markings, two goals with nets, and the advertising boards
// that frame it. Pure drawing — the match state never lives here.

import { BOARD, GOAL, MARK, PITCH, VIEW } from './config.js';

const GRASS_LIGHT = '#3f9e4d';
const GRASS_DARK = '#358743';
const LINE = 'rgba(255,255,255,0.92)';

/** The boards above and below the grass, with the cup's own name on them. */
function drawBoards(ctx) {
  const strips = [
    { y: BOARD.height + 6, h: 26 },
    { y: PITCH.bottom + 8, h: 26 },
  ];
  const words = ['POCKET CUP', 'FIVE-A-SIDE FOOTBALL', 'POCKET CUP', 'HARBOUR v SKY'];
  const colours = ['#123c2b', '#7a1f2b', '#123c2b', '#1d3f77'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px system-ui, sans-serif';
  for (const strip of strips) {
    const cell = VIEW.width / words.length;
    for (let i = 0; i < words.length; i += 1) {
      ctx.fillStyle = colours[i];
      ctx.fillRect(i * cell + 3, strip.y, cell - 6, strip.h);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(words[i], i * cell + cell / 2, strip.y + strip.h / 2 + 1);
    }
  }
}

/** Alternating mowing stripes across the grass, clipped to the pitch rectangle. */
function drawGrass(ctx) {
  ctx.fillStyle = '#274435';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const bands = 14;
  const bandWidth = PITCH.width / bands;
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? GRASS_LIGHT : GRASS_DARK;
    ctx.fillRect(PITCH.left + i * bandWidth, PITCH.top, bandWidth + 1, PITCH.height);
  }
  // A soft vignette so the middle of the pitch reads brightest.
  const glow = ctx.createRadialGradient(PITCH.centreX, PITCH.centreY, 120, PITCH.centreX, PITCH.centreY, 760);
  glow.addColorStop(0, 'rgba(255,255,240,0.10)');
  glow.addColorStop(1, 'rgba(0,0,0,0.13)');
  ctx.fillStyle = glow;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
}

/** One goal: white frame and a hint of net, drawn behind the goal line at x = lineX. */
function drawGoal(ctx, lineX, dir) {
  const top = PITCH.centreY - GOAL.mouth / 2;
  const back = lineX + dir * GOAL.depth;
  ctx.fillStyle = 'rgba(240,244,240,0.30)';
  ctx.fillRect(Math.min(lineX, back), top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const y = top + (GOAL.mouth / 4) * i;
    ctx.beginPath();
    ctx.moveTo(Math.min(lineX, back), y);
    ctx.lineTo(Math.max(lineX, back), y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(Math.min(lineX, back), top, GOAL.depth, GOAL.mouth);
}

/** Every white line: boundary, halfway, centre circle, boxes, spots and corner arcs. */
function drawPitchMarkings(ctx) {
  const { left, top, right, bottom, centreX, centreY } = PITCH;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = MARK.lineWidth;
  ctx.strokeRect(left, top, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(centreX, top);
  ctx.lineTo(centreX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centreX, centreY, MARK.centreCircle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(centreX, centreY, 4, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1]) {
    const lineX = side < 0 ? left : right;
    const inward = -side; // direction from this goal line toward the centre
    const boxX = side < 0 ? left : right - MARK.penaltyBoxDepth;
    ctx.strokeRect(boxX, centreY - MARK.penaltyBoxHeight / 2, MARK.penaltyBoxDepth, MARK.penaltyBoxHeight);
    const sixX = side < 0 ? left : right - MARK.sixYardDepth;
    ctx.strokeRect(sixX, centreY - MARK.sixYardHeight / 2, MARK.sixYardDepth, MARK.sixYardHeight);
    // The D: the arc around the penalty spot that bulges out of the penalty box.
    const spotX = lineX + inward * MARK.penaltySpot;
    const halfAngle = Math.acos(Math.min(1, (MARK.penaltyBoxDepth - MARK.penaltySpot) / MARK.centreCircle));
    const base = side < 0 ? 0 : Math.PI;
    ctx.beginPath();
    ctx.arc(spotX, centreY, MARK.centreCircle, base - halfAngle, base + halfAngle);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lineX + inward * MARK.penaltySpot, centreY, 4, 0, Math.PI * 2);
    ctx.fill();
    drawGoal(ctx, lineX, side);
  }

  // Corner arcs.
  for (const [cx, cy, a0] of [
    [left, top, 0],
    [right, top, Math.PI / 2],
    [right, bottom, Math.PI],
    [left, bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, MARK.cornerArc, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

/** The whole ground: surround, boards, grass, lines and goals. */
export function drawPitch(ctx) {
  drawGrass(ctx);
  drawBoards(ctx);
  drawPitchMarkings(ctx);
}
