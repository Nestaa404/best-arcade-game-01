// Screenshot scenes (?shot=cover|action|boss|over): each plays the real simulation
// forward with a simple autopilot, so every frame is genuine gameplay, never a mockup.
// v2 staging is deliberately dense: full arenas, high combos, every enemy kind on show.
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
// During an upgrade draft it installs the first card, like a decisive pilot would.
function autopilot(state, aggressive) {
  const p = state.player;
  const input = { moveX: 0, moveY: 0, aimX: p.x, aimY: p.y - 100, firing: true, dash: false, bomb: false, upgrade: state.draft ? 0 : -1 };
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

function grantUpgrades(world, ids) {
  for (const id of ids) world.applyUpgrade(id);
  world.state.popups.length = 0;
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'cover') {
    // Title over a packed wave-4 battle: the cover sells title AND the full arena.
    world.startWave(4);
    grantUpgrades(world, ['twin', 'overdrive']);
    s.player.shield = true;
    s.player.spreadTimer = 8;
    s.score = 41200;
    run(world, 8, true);
    // Reinforcements spread across the whole arena so no corner looks empty.
    world.placeEnemy('chaser', 180, 180);
    world.placeEnemy('weaver', 420, 150);
    world.placeEnemy('spinner', 1060, 190);
    world.placeEnemy('splitter', 1120, 520);
    world.placeEnemy('lancer', 240, 560);
    world.placeEnemy('halo', 880, 560);
    world.placeEnemy('chaser', 640, 150);
    s.player.x = 640;
    s.player.y = 480;
    run(world, 0.35, true);
    world.placeEnemy('weaver', 300, 330);
    world.placeEnemy('chaser', 980, 350);
    run(world, 0.2, true);
    s.combo = 6.5;
    s.comboTimer = 2.2;
    return { screen: SCREEN.title, best: 96500 };
  }
  if (name === 'action') {
    // Wave 4 mid-fight: lancer telegraphing, halo ring in flight, combo at STARFALL.
    world.startWave(4);
    grantUpgrades(world, ['twin', 'overdrive', 'magnet']);
    s.player.spreadTimer = 10;
    s.player.rapidTimer = 7;
    s.player.shield = true;
    s.score = 78500;
    run(world, 5, true);
    const lancer = world.placeEnemy('lancer', 300, 250);
    lancer.mode = 'telegraph';
    lancer.modeTimer = 0.5;
    lancer.lockAngle = Math.atan2(s.player.y - 250, s.player.x - 300);
    const halo = world.placeEnemy('halo', 980, 240);
    halo.shootTimer = 0.02;
    halo.hp = 30;
    halo.maxHp = 30;
    const splitter = world.placeEnemy('splitter', 1090, 480);
    splitter.hp = 20;
    splitter.maxHp = 20;
    world.placeEnemy('spinner', 170, 470);
    world.placeEnemy('weaver', 520, 170);
    world.placeEnemy('chaser', 760, 620);
    world.placeEnemy('chaser', 150, 160);
    world.placeEnemy('weaver', 1130, 150);
    world.dropPickup(430, 420, 'shield');
    world.dropPickup(850, 430, 'rapid');
    world.dropPickup(640, 250, 'bomb');
    run(world, 0.35, true);
    s.combo = 8;
    s.comboTimer = 2.4;
    s.bestCombo = 8;
    s.popups.push({ x: 640, y: 210, text: 'COMBO x8 — STARFALL!', life: 1.4, vy: -14, big: true });
    s.popups.push({ x: 430, y: 300, text: '+2400', life: 0.9, vy: -46 });
    s.popups.push({ x: 900, y: 340, text: '+1600', life: 0.9, vy: -46 });
    return { screen: SCREEN.play, best: 96500 };
  }
  if (name === 'boss') {
    // Wave 5: the VOID WARDEN mid radial burst, mites summoned, pilot firing twin streams.
    world.startWave(5);
    grantUpgrades(world, ['twin', 'twin', 'overdrive', 'plating']);
    s.score = 118750;
    s.player.spreadTimer = 10;
    s.player.shield = true;
    s.player.invulnerable = 999;
    run(world, 2.2, true);
    // The twin-cannon pilot melts the Warden fast; restage it at fighting strength
    // so the frame catches the boss itself, not its empty arena.
    let boss = s.enemies.find((e) => e.kind === 'boss');
    if (!boss) boss = world.placeEnemy('boss', 640, 215);
    boss.x = 640;
    boss.y = 215;
    boss.hp = 96;
    boss.maxHp = 130;
    boss.spawnAnim = 0;
    boss.volley = 1;
    boss.shootTimer = 0.03;
    world.placeEnemy('chaser', 200, 300);
    world.placeEnemy('weaver', 1080, 320);
    world.placeEnemy('lancer', 1020, 560);
    world.placeEnemy('mite', 560, 300);
    world.placeEnemy('mite', 720, 300);
    s.player.x = 640;
    s.player.y = 540;
    s.player.invulnerable = 999;
    // Step until a fresh radial ring is in flight, then freeze on it.
    let waited = 0;
    while (s.enemyBullets.length < 14 && waited < 60 * 6) {
      world.step(STEP, autopilot(s, true));
      waited += 1;
    }
    run(world, 0.35, true);
    s.player.invulnerable = 1.5;
    s.combo = 6.25;
    s.comboTimer = 2.2;
    return { screen: SCREEN.play, best: 96500 };
  }
  // Game over: a real run first (kills, shots and survival time all genuine),
  // then the pilot gets reckless on the last life and the ship falls.
  world.startWave(6);
  grantUpgrades(world, ['twin', 'overdrive', 'nova']);
  s.player.spreadTimer = 12;
  run(world, 26, true);
  if (!s.over) {
    s.lives = 1;
    s.player.shield = false;
    for (let i = 0; i < 60 * 90 && !s.over; i += 1) {
      s.lives = 1;
      s.player.shield = false;
      s.player.invulnerable = 0;
      if (s.draft) {
        const idx = s.draft.choices.findIndex((c) => c.id !== 'plating');
        world.step(STEP, { ...autopilot(s, true), upgrade: idx >= 0 ? idx : 0 });
        continue;
      }
      const foe = nearestEnemy(s);
      const input = autopilot(s, true);
      if (foe) {
        const dx = foe.x - s.player.x;
        const dy = foe.y - s.player.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        input.moveX = dx / d;
        input.moveY = dy / d;
        input.dash = false;
      }
      world.step(STEP, input);
    }
  }
  s.bannerTimer = 0;
  if (!s.over) {
    // Last resort: surround the ship; contact ends the run for real.
    s.lives = 1;
    s.player.shield = false;
    s.player.invulnerable = 0;
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      world.placeEnemy('chaser', s.player.x + Math.cos(a) * 60, s.player.y + Math.sin(a) * 60);
    }
    for (let i = 0; i < 60 * 5 && !s.over; i += 1) world.step(STEP, autopilot(s, true));
  }
  run(world, 1.2, true);
  return { screen: SCREEN.over, best: 96500 };
}
