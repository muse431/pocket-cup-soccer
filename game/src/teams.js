// The two squads: who they are, where they stand at kickoff, and how a formation point on
// the page becomes a place on the pitch for the team attacking either way.

import { FORMATION, KEEPER_KIT, PITCH, TEAMS } from './config.js';

/**
 * The pitch position of a formation slot for `teamIndex` when that team attacks in
 * direction `attackSign` (+1 attacks the right goal, -1 the left). Formation x runs from a
 * team's own goal (0) to the halfway line (1), so a defending team's spots mirror.
 */
export function formationPoint(teamIndex, attackSign, slot) {
  const fromOwnGoal = attackSign > 0 ? slot.x : 1 - slot.x;
  const x = PITCH.left + fromOwnGoal * (PITCH.width / 2) + (attackSign > 0 ? 0 : PITCH.width / 2);
  // For the team based on the right, x above already lands in its half; y mirrors too so
  // the two shapes are not stacked on the same wing.
  const y = PITCH.top + (teamIndex === 0 ? slot.y : 1 - slot.y) * PITCH.height;
  return { x, y };
}

/** One player: a body on the pitch plus everything the AI and the referee need to know. */
export function createPlayer(teamIndex, slot) {
  const team = TEAMS[teamIndex];
  const keeper = slot.role === 'GK';
  return {
    team: teamIndex,
    role: slot.role,
    number: slot.number,
    kit: keeper ? KEEPER_KIT : team,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    homeX: 0,
    homeY: 0,
    facing: teamIndex === 0 ? 0 : Math.PI, // radians; 0 faces right
    stamina: 1,
    kickCooldown: 0,
    thinkCooldown: 0,
    isHuman: false,
    celebrate: 0,
  };
}

/** Both squads, ten players, in formation order (keeper first) per team. */
export function createTeams() {
  const players = [];
  for (let teamIndex = 0; teamIndex < 2; teamIndex += 1) {
    for (const slot of FORMATION) players.push(createPlayer(teamIndex, slot));
  }
  return players;
}

/** Send every player to his kickoff spot for the half's attacking directions. */
export function placeKickoff(players, attackSigns) {
  for (const player of players) {
    const slot = FORMATION.find((s) => s.role === player.role && s.number === player.number) ?? FORMATION[0];
    const point = formationPoint(player.team, attackSigns[player.team], slot);
    player.homeX = point.x;
    player.homeY = point.y;
    player.x = point.x;
    player.y = point.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = attackSigns[player.team] > 0 ? 0 : Math.PI;
    player.stamina = Math.min(1, player.stamina + 0.35);
  }
}

/** The goal a team attacks: the goal line x of the far end. */
export function attackedGoalX(teamIndex, attackSigns) {
  return attackSigns[teamIndex] > 0 ? PITCH.right : PITCH.left;
}

/** The goal a team defends: its own goal line x. */
export function defendedGoalX(teamIndex, attackSigns) {
  return attackSigns[teamIndex] > 0 ? PITCH.left : PITCH.right;
}

/** The outfield players of one team (everyone but the keeper), in squad order. */
export function outfielders(players, teamIndex) {
  return players.filter((p) => p.team === teamIndex && p.role !== 'GK');
}
