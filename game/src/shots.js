// Screenshot scenes (?shot=cover|action|boss|over): each plays the real simulation
// forward with a simple autopilot, so every frame is genuine gameplay, never a mockup.
import { STEP, VIEW } from './config.js';
import { SCREEN } from './render.js';

function nearestEnemy(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

// Autopilot: kite away from the nearest threat, drift toward pickups, aim and fire.
function autopilot(state, aggressive) {
  const p = state.player;
  const input = { moveX: 0, moveY: 0, aimX: p.x, aimY: p.y - 100, firing: true, dash: false, bomb: false };
  const foe = nearestEnemy(state);
  if (foe) {
    input.aimX = foe.x;
    input.aimY = foe.y;
    const dx = p.x - foe.x;
    const dy = p.y - foe.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const keep = aggressive ? 190 : 250;
    if (d < keep) {
      input.moveX = dx / d;
      input.moveY = dy / d;
    } else {
      input.moveX = -dy / d * 0.7;
      input.moveY = dx / d * 0.7;
    }
    if (d < 90) input.dash = true;
  }
  if (state.pickups.length > 0) {
    const pk = state.pickups[0];
    const dx = pk.x - p.x;
    const dy = pk.y - p.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    input.moveX = dx / d;
    input.moveY = dy / d;
  }
  // Stay off the walls.
  if (p.x < 180) input.moveX = Math.abs(input.moveX) * 0.6 + 0.5;
  if (p.x > VIEW.width - 180) input.moveX = -Math.abs(input.moveX) * 0.6 - 0.5;
  if (p.y < 200) input.moveY = Math.abs(input.moveY) * 0.6 + 0.5;
  if (p.y > VIEW.height - 160) input.moveY = -Math.abs(input.moveY) * 0.6 - 0.5;
  const len = Math.hypot(input.moveX, input.moveY) || 1;
  input.moveX /= len;
  input.moveY /= len;
  return input;
}

function run(world, seconds, aggressive) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilot(world.state, aggressive));
    if (world.state.over) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'cover') {
    // Title over a live wave-2 arena: the cover shows title AND real gameplay.
    world.startWave(2);
    run(world, 7, true);
    s.player.shield = true;
    return { screen: SCREEN.title, best: 48250 };
  }
  if (name === 'action') {
    world.startWave(3);
    s.player.spreadTimer = 9;
    s.player.rapidTimer = 6;
    s.score = 21400;
    run(world, 6, true);
    // Fresh reinforcements mid-fight so the frame is full of live threats.
    for (const kind of ['chaser', 'weaver', 'spinner', 'splitter', 'chaser', 'weaver']) world.spawnEnemy(kind);
    run(world, 1.6, true);
    world.dropPickup(s.player.x + 130, s.player.y - 70, 'shield');
    world.dropPickup(s.player.x - 160, s.player.y + 60, 'rapid');
    run(world, 0.3, true);
    return { screen: SCREEN.play, best: 48250 };
  }
  if (name === 'boss') {
    world.startWave(5);
    s.score = 58750;
    s.player.spreadTimer = 10;
    s.player.shield = true;
    s.player.invulnerable = 999;
    run(world, 5, true);
    for (const kind of ['chaser', 'weaver', 'mite', 'chaser']) world.spawnEnemy(kind);
    run(world, 2.2, true);
    s.player.invulnerable = 0;
    s.player.x = 640;
    s.player.y = 520;
    run(world, 0.35, true);
    return { screen: SCREEN.play, best: 48250 };
  }
  // Game over: fight badly on a high wave until the ship falls, then show the score.
  world.startWave(6);
  s.score = 73120;
  s.lives = 1;
  for (let i = 0; i < 60 * 90 && !s.over; i += 1) {
    const foe = nearestEnemy(s);
    const input = autopilot(s, true);
    if (foe) {
      // A reckless pilot: charges the nearest enemy instead of kiting.
      const dx = foe.x - s.player.x;
      const dy = foe.y - s.player.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      input.moveX = dx / d;
      input.moveY = dy / d;
      input.dash = false;
    }
    world.step(STEP, input);
  }
  run(world, 1.2, true);
  return { screen: SCREEN.over, best: 48250 };
}
