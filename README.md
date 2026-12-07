[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Ktktkte/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Ktktkte/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbor Cup Soccer

A complete original 2D soccer game for the [make.fun Best Soccer Game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): the **Teal Strikers** take on the **Coral Rovers** in a two-minute harbor derby. First to 3 goals wins, or the best score when the clock runs out.

## How to play

- **Move** — WASD or arrow keys (you control the nearest Teal outfielder to the ball, marked with a yellow ring)
- **Sprint** — hold Shift; sprinting drains the stamina bar, which refills when you ease off
- **Pass** — Space or left-click; the ball goes to the teammate best aligned with your mouse aim
- **Shoot** — hold S or right-click to charge, release to fire; a charged shot rises with a shadow and an arc
- **Pause** — P or Esc · **Restart** — R · **Kick off** — Enter or click

## Features

- Full pitch: touchlines, halfway line, center circle, penalty and six-yard boxes, penalty spots and arcs, corner arcs, two goals with nets and posts
- Ball physics: friction, wall and post bounces, goal detection, speed trail and shadow, rising shots
- Team AI: teammates hold shape and make runs, opponents press the carrier and mark, keepers track the line and dive at danger; tackles steal a dribble
- Match flow: start screen, live scoreboard and clock, goal celebration with a jumping crowd, a GOAL! banner and flash, full-time screen with the result
- Sound synthesized in code with WebAudio — referee whistle, kick thump, crowd cheer — no audio files
- Playable offline from static files, no network requests, no external libraries

## File layout

- `game/index.html` — page shell, canvas, HUD text
- `game/src/config.js` — tuning constants (pitch, speeds, match length, stamina)
- `game/src/input.js` — keyboard + mouse state
- `game/src/world.js` — pitch geometry, teams, formations, kickoff reset
- `game/src/ball.js` — ball physics (move, friction, bounce, goal test)
- `game/src/players.js` — player movement, sprint/stamina, AI (runs, pressing, marking, keeper dives)
- `game/src/match.js` — score, clock, match states (start/play/goal/fulltime), restart
- `game/src/audio.js` — WebAudio synth (whistle, kick, cheer)
- `game/src/render.js` — canvas drawing: pitch, players, ball + trail/shadow, crowd, banners, HUD
- `game/src/main.js` — game loop (fixed 60 Hz step), wiring
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## How to run

Serve `game/` with any static server, for example:

```sh
cd game && python3 -m http.server 8080
```

then open http://localhost:8080 in desktop Chrome. Screenshot scenes can be staged with `?scene=start`, `?scene=play`, `?scene=goal` or `?scene=fulltime` — each is the game's own code rendering a real frame.

## Build the entry output

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`.
