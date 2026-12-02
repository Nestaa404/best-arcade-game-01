# NEON VOID — Starfall Arena

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/Nestaa404/best-arcade-game-01/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/Nestaa404/best-arcade-game-01/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

Entry for the [make.fun bounty "Make the best arcade game"](https://make.fun/c/best-arcade-game-20261201-2000) — $100, 50 paid places, deadline 2 Dec 2026 20:00 UTC.

A neon twin-stick arena shooter written from scratch in plain ES modules (no
library, no build step). You pilot a lone starfighter against escalating waves
of geometric hostiles: chasers, sine-weavers, orbiting spinners that shoot
back, splitters that burst into mites, and the VOID WARDEN boss every 5 waves.

## How to play

- **WASD / Arrows** — move · **Mouse** — aim · **Hold mouse / Z** — fire
- **Shift / Space / Right-click** — dash (brief invulnerability)
- **E** — nova bomb (clears bullets, wipes small hostiles) · **P** — pause · **R** — restart
- Chain kills to raise the combo multiplier (up to x8); it decays if you stop killing.
- Grab power-ups: Rapid fire, Triple spread, Shield, Nova bomb, Extra life.
  An extra life is also awarded every 50,000 points.

## Run it

```
node serve.ts   # then open http://localhost:8080
```

The game is static files under `game/` and plays offline with no network
request. Screenshots in `screenshots/` are real renders staged by
`game/src/shots.js`, which fast-forwards the genuine simulation with an
autopilot (`?shot=cover|action|boss|over`).

## Layout

- `game/src/config.js` — tuning numbers and palette
- `game/src/world.js` — pure simulation: waves, enemies, bullets, combo scoring
- `game/src/render.js` — canvas renderer, HUD, title / pause / game-over screens
- `game/src/input.js` — keyboard + mouse twin-stick input
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands `game/` + `screenshots/` + `dossier.json` to the grader

MIT licensed. Built by Brio's team for Anesta S. Kurniawansyah (@anesta-s-kurniawansyah).
