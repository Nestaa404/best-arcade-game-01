// STARFALL VOID entry point (v3): fixed-step loop, screen flow, upgrade drafts, sound wiring.
import { STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT } from './world.js';
import { render, SCREEN } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261202) || 20261202;

const world = createWorld(seed);
// Handle for automated playtests and screenshot staging checks.
window.__starfall = { world };
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN.title;
let best = 0;
try {
  best = Number(localStorage.getItem('neonvoid-best') ?? 0) || 0;
} catch {
  best = 0;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  world.reset();
  world.startWave(1);
  screen = SCREEN.play;
  audio.unlock();
  audio.wave();
  announce('Wave 1. Good luck, pilot.');
}

function playEvents(events) {
  if (events & EVENT.shoot) audio.shoot();
  if (events & EVENT.bigExplosion) audio.explosion(true);
  else if (events & EVENT.explosion) audio.explosion(false);
  if (events & EVENT.hurt) audio.hurt();
  if (events & EVENT.powerup) audio.powerup();
  if (events & EVENT.upgrade) audio.powerup();
  if (events & EVENT.milestone) audio.wave();
  if (events & EVENT.draft) announce('Wave cleared. Choose one upgrade: press 1, 2, 3 or click a card.');
  if (events & EVENT.dash) audio.dash();
  if (events & EVENT.bomb) audio.bomb();
  if (events & EVENT.waveStart) {
    audio.wave();
    announce(`${world.state.banner}. Score ${world.state.score}.`);
  }
  if (events & EVENT.gameOver) {
    audio.gameOver();
    screen = SCREEN.over;
    if (world.state.score > best) {
      best = world.state.score;
      try {
        localStorage.setItem('neonvoid-best', String(best));
      } catch {
        // Storage may be unavailable; the run still counts on screen.
      }
    }
    announce(`Game over. Final score ${world.state.score}.`);
  }
}

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
  render(ctx, world.state, screen, best);
  window.__shotReady = true;
} else {
  world.startWave(1);
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    const pressed = input.consumePressed();
    if (pressed.has('m')) announce(audio.toggle() ? 'Sound on.' : 'Sound off.');
    // Upgrade draft selection: number keys, or click on one of the three cards.
    input.state.upgrade = -1;
    if (world.state.draft && screen === SCREEN.play) {
      if (pressed.has('1')) input.state.upgrade = 0;
      else if (pressed.has('2')) input.state.upgrade = 1;
      else if (pressed.has('3')) input.state.upgrade = 2;
      else if (pressed.has('click')) {
        const cardW = 300;
        const gap = 28;
        const startX = 640 - (cardW * 3 + gap * 2) / 2;
        const rel = input.state.aimX - startX;
        const idx = Math.floor(rel / (cardW + gap));
        if (idx >= 0 && idx < 3 && rel - idx * (cardW + gap) < cardW && input.state.aimY >= 290 && input.state.aimY <= 480) {
          input.state.upgrade = idx;
        }
      }
    }
    if (screen === SCREEN.title && (pressed.has('enter') || pressed.has('click'))) startGame();
    else if (screen === SCREEN.over && (pressed.has('r') || pressed.has('enter') || pressed.has('click'))) startGame();
    else if (screen === SCREEN.play && (pressed.has('p') || pressed.has('escape'))) screen = SCREEN.pause;
    else if (screen === SCREEN.pause && (pressed.has('p') || pressed.has('escape'))) screen = SCREEN.play;
    else if (screen === SCREEN.pause && pressed.has('r')) startGame();
    else if (screen === SCREEN.play && pressed.has('r')) startGame();

    while (acc >= STEP) {
      acc -= STEP;
      if (screen === SCREEN.play) {
        playEvents(world.step(STEP, input.state));
      } else {
        world.state.time += STEP;
      }
    }
    render(ctx, world.state, screen, best);
  }
  requestAnimationFrame(frame);
}
