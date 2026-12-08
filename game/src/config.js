// Pocket Cup — shared numbers for the whole game: the canvas, the pitch rectangle, the two
// teams and the pace of a match. Everything else reads its sizes and colours from here, so
// the pitch, the players and the scoreboard can never drift apart.

export const VIEW = { width: 1280, height: 800 };

/** The scoreboard strip across the top of the canvas. */
export const BOARD = { height: 60 };

/** The white lines of the pitch, in canvas pixels. The grass fills exactly this rectangle. */
export const PITCH = {
  left: 52,
  top: 100,
  right: 1228,
  bottom: 756,
};
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.centreX = (PITCH.left + PITCH.right) / 2;
PITCH.centreY = (PITCH.top + PITCH.bottom) / 2;

/** Goal mouth: how tall the opening is, and how deep the net box behind each line. */
export const GOAL = { mouth: 176, depth: 24, postRadius: 5 };

/** Marking sizes, loosely to scale with a real pitch shrunk into PITCH. */
export const MARK = {
  centreCircle: 92,
  penaltyBoxDepth: 150,
  penaltyBoxHeight: 368,
  sixYardDepth: 52,
  sixYardHeight: 196,
  penaltySpot: 100,
  cornerArc: 16,
  lineWidth: 3,
};

/** A match is two halves; the clock shows match minutes 0..90 over MATCH_SECONDS of play. */
export const MATCH_SECONDS = 150;
export const CLOCK_RATE = 90 / MATCH_SECONDS; // match minutes per real second

/** Body and ball radii: sized so a footballer and the ball still read at thumbnail size. */
export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 9;

/** The fixed step the whole simulation advances in, seconds. */
export const STEP = 1 / 60;

/** Speeds in pixels a second. */
export const SPEED = {
  walk: 92,
  jog: 138,
  run: 168,
  sprint: 208,
  keeper: 178,
  keeperDive: 330,
  pass: 430,
  shoot: 660,
  clear: 540,
  dribblePush: 240,
};

/** The two clubs. `kit` is the shirt, `trim` the shorts band and socks line. */
export const TEAMS = [
  {
    id: 'red',
    short: 'REDS',
    name: 'Harbour Reds',
    kit: '#d7263d',
    kitDark: '#a3132a',
    trim: '#ffffff',
    skin: '#f2c79b',
    textOnKit: '#ffffff',
  },
  {
    id: 'blu',
    short: 'BLUES',
    name: 'Sky Blues',
    kit: '#2b7de9',
    kitDark: '#1a56ad',
    trim: '#0d2242',
    skin: '#8a5a33',
    textOnKit: '#ffffff',
  },
];

/** Five-a-side formation, as fractions of the pitch from a team's own goal (x: 0 own line, 1 halfway). */
export const FORMATION = [
  { role: 'GK', number: 1, x: 0.045, y: 0.50 },
  { role: 'DF', number: 4, x: 0.30, y: 0.28 },
  { role: 'DF', number: 5, x: 0.30, y: 0.72 },
  { role: 'MF', number: 8, x: 0.55, y: 0.50 },
  { role: 'FW', number: 9, x: 0.78, y: 0.50 },
];

/** The same shirts in the other colour: goalkeepers wear yellow so they read at a glance. */
export const KEEPER_KIT = { kit: '#f7c948', kitDark: '#d9a41c', trim: '#22252a', textOnKit: '#22252a' };
