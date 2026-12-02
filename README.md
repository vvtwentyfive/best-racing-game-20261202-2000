# Harbor Kart Rush

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/vvtwentyfive/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original top-down kart racing game in plain canvas 2D. Eight karts race 3 laps
around a harbor circuit with a long straight, a tight hairpin and an S-curve.
Brake early for the hairpin, drift the S-curve with the handbrake, stay off the
grass, and keep the field close — the AI rivals rubber-band gently so the race
stays contested to the final lap.

## How to play

- **WASD / arrow keys** — accelerate, brake/reverse, steer
- **Space** — handbrake (drift, with smoke)
- **Mouse** — hold to accelerate, move to steer toward the pointer
- **P** pause · **M** mute · **R** restart

The HUD shows lap (x/3), position (of 8), speed in km/h, race and lap times,
best lap, live standings and a minimap with every kart. After 3 laps the final
standings screen shows every finisher's time; press R or click to race again.

## How to run

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no assets: everything is drawn and synthesized in
code (WebAudio engine hum, countdown beeps, lap chime, finish fanfare).
`?seed=N` fixes the grid and AI personalities; the simulation is deterministic
(fixed-seed PRNG, fixed 1/60 s steps).

To build the make.fun dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/index.html` — fullscreen canvas, module entry
- `game/src/config.js` — all tuning numbers and colours
- `game/src/random.js` — mulberry32 fixed-seed PRNG
- `game/src/track.js` — circuit spline, centerline geometry, grid slots
- `game/src/car.js` — kart physics, drift, collisions
- `game/src/ai.js` — rival drivers: racing line, braking points, rubber-banding
- `game/src/world.js` — race state: countdown, laps, positions, finish
- `game/src/input.js` — keyboard + mouse driving input
- `game/src/audio.js` — code-generated WebAudio sounds
- `game/src/render.js` — track, karts, HUD, minimap, standings
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=…`)
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `serve.ts` — tiny local static server for `game/`
- `screenshots/` — 4 screenshots rendered from the game itself (first = cover)

MIT licensed (see LICENSE).
