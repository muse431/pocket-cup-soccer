# Pocket Cup — Five-a-Side Football

![make.fun badge](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/muse431/pocket-cup-soccer/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/muse431/pocket-cup-soccer/reward.svg)

Entry for the [best soccer game bounty on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600).

A complete top-down five-a-side football match in the browser: Harbour Reds against
Sky Blues on a fully marked, stripe-mown pitch. Dribble, pass, shoot, press and tackle;
goalkeepers track the ball and dive at shots; goals bring a banner, a crowd roar and a
kickoff reset; the clock runs two halves to a full-time result screen.

**Play:** arrows or WASD move your man (control switches to the player nearest the
ball), SHIFT sprints — mind the stamina bar — SPACE shoots, X passes, Q switches player.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the vendored library.
- `game/` — the playable game, plain static files, no build step. Serve it with
  `node serve.ts` and open http://localhost:8080.
- `game/src/` — one job per file: `pitch.js` draws the ground, `teams.js` the squads
  and formations, `ball.js` the ball's physics, `player-ai.js` the footballers' brains,
  `referee.js` the clock and set pieces, `scoreboard.js` the bar and banners,
  `render.js` the frame, `input.js` and `sound.js` the controls and the crowd.
- `screenshots/` — the three scenes from `shots.json`, rendered by the game itself
  from a fixed seed.
