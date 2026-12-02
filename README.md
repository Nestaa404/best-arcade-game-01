# STARFALL VOID — Neon Arena

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/Nestaa404/best-arcade-game-01/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/Nestaa404/best-arcade-game-01/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

Entry for the [make.fun bounty "Make the best arcade game"](https://make.fun/c/best-arcade-game-20261201-2000) — $100, 50 paid places, deadline 2 Dec 2026 20:00 UTC.

A neon twin-stick arena shooter written from scratch in plain ES modules (no
library, no build step). You pilot a lone starfighter against escalating waves
of geometric hostiles in a parallax nebula arena — and after every cleared
wave you draft one of three permanent upgrades, so no two runs build the same
ship.

## Features

- **8 enemy kinds**, each with its own behaviour: chasers, sine-weavers,
  orbiting spinners that shoot back, splitters that burst into mites,
  **lancers** that telegraph a dashed aim line then charge, **halos** that
  hold position and pulse radial bullet rings, the **VOID HERALD** mini-boss
  (spiral twin-arm fire, summons mites) on waves 3, 8, 13…, and the
  **VOID WARDEN** boss every 5 waves (radial bursts, spiral volleys, aimed
  shots, mite summons, enrage phase) with a wide named HP bar.
- **Upgrade draft between waves** — pick 1 of 3: Twin Cannons (extra parallel
  bullet streams, visible side pods), Overdrive (+25% fire rate), Tractor
  Magnet (power-ups drift to your ship), Void Plating (+1 life and shield),
  Nova Charge (+1 bomb, bombs hit bosses harder), Ion Thrusters (speed and
  faster dash). Installed upgrades show as chips in the HUD and in the
  game-over summary.
- **Combo scoring to x8** with a decay bar and milestone callouts
  (x3 HEATING UP, x5 RAMPAGE, x8 STARFALL), score popups, extra life every
  50,000 points.
- **5 power-ups**: Rapid fire, Triple spread, Shield, Nova bomb, Extra life.
- **Arcade feel**: dash with i-frames, nova bomb with shockwave ring, layered
  explosions (debris + shards + shockwave), screen shake, hit flash, parallax
  nebula and starfield, WebAudio synth sound effects (no audio files).
- **Full run summary** on game over: final score, wave reached, kills, best
  combo, accuracy, survival time, and the upgrades you drafted. Best score
  persists in localStorage.

## How to play

- **WASD / Arrows** — move · **Mouse** — aim · **Hold mouse / Z** — fire
- **Shift / Space / Right-click** — dash (brief invulnerability)
- **E** — nova bomb (clears bullets, wipes small hostiles) · **P** — pause · **R** — restart
- **1 / 2 / 3 or click** — choose an upgrade when a wave is cleared
- Chain kills to raise the combo multiplier; it decays if you stop killing.

## Run it

```
node serve.ts   # then open http://localhost:8080
```

The game is static files under `game/` and plays offline with no network
request. Screenshots in `screenshots/` are real renders staged by
`game/src/shots.js`, which fast-forwards the genuine simulation with an
autopilot (`?shot=cover|action|boss|over`): a packed wave-4 title battle, a
combo-x8 fight with a telegraphing lancer and a halo ring in flight, the VOID
WARDEN mid radial burst, and a genuine game-over run summary.

## Layout

- `game/src/config.js` — tuning numbers, palette, upgrade catalogue
- `game/src/world.js` — pure simulation: waves, 8 enemy kinds, upgrade drafts, combo scoring
- `game/src/render.js` — canvas renderer: nebula arena, HUD, boss bar, draft cards, title / pause / game-over screens
- `game/src/input.js` — keyboard + mouse twin-stick input
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands `game/` + `screenshots/` + `dossier.json` to the grader

MIT licensed. Built by Brio's team for Anesta S. Kurniawansyah (@anesta-s-kurniawansyah).
