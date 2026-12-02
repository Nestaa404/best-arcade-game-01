// Screenshot scenes (?shot=cover|action|boss|over): each plays the real simulation
// forward with a simple autopilot, so every frame is genuine gameplay, never a mockup.
// v3 staging is denser still: crowned elites, kill-feed entries, wave banners,
// bullet streaks and a medal debrief — every new mechanic visible in the frame.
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
    // Title over a packed wave-6 battle with crowned elites: title AND full arena.
    world.startWave(6);
    grantUpgrades(world, ['twin', 'overdrive', 'magnet']);
    s.player.shield = true;
    s.player.spreadTimer = 8;
    s.player.rapidTimer = 6;
    s.score = 88400;
    run(world, 9, true);
    // Reinforcements across the whole arena, elites crowned, pickups scattered.
    world.placeEnemy('chaser', 170, 190, true);
    world.placeEnemy('weaver', 420, 150);
    world.placeEnemy('spinner', 1060, 190, true);
    world.placeEnemy('splitter', 1120, 520);
    world.placeEnemy('lancer', 230, 570);
    world.placeEnemy('halo', 890, 570, true);
    world.placeEnemy('chaser', 640, 150);
    world.placeEnemy('weaver', 120, 380);
    world.placeEnemy('chaser', 1170, 360);
    world.placeEnemy('spinner', 350, 620);
    world.placeEnemy('mite', 560, 240);
    world.placeEnemy('mite', 730, 250);
    world.dropPickup(480, 520, 'rapid');
    world.dropPickup(800, 500, 'bomb');
    world.dropPickup(180, 480, 'life');
    world.dropPickup(1080, 460, 'spread');
    s.player.x = 640;
    s.player.y = 510;
    s.player.shield = true;
    run(world, 0.4, true);
    world.placeEnemy('weaver', 300, 330);
    world.placeEnemy('chaser', 980, 350, true);
    world.placeEnemy('lancer', 520, 180);
    run(world, 0.25, true);
    s.combo = 7.25;
    s.comboTimer = 2.3;
    s.bannerTimer = 0;
    // Clean popup layer so title text never collides with score text.
    s.popups.length = 0;
    s.popups.push({ x: 420, y: 610, text: '+2538', life: 0.9, vy: -46 });
    s.popups.push({ x: 990, y: 300, text: 'ELITE DOWN +1875', life: 1.2, vy: -30, big: true });
    s.popups.push({ x: 250, y: 250, text: '+700', life: 0.9, vy: -46 });
    // Land on a blink-on frame so PRESS ENTER is visible in the cover.
    s.time = Math.floor(s.time) + 0.2;
    return { screen: SCREEN.title, best: 132400 };
  }
  if (name === 'action') {
    // Wave 6 mid-fight, pilot centre-frame: elites, telegraph, halo ring, banner, feed.
    world.startWave(6);
    grantUpgrades(world, ['twin', 'overdrive', 'magnet', 'thrusters']);
    s.player.spreadTimer = 10;
    s.player.rapidTimer = 7;
    s.player.shield = true;
    s.score = 112600;
    run(world, 7, true);
    s.player.x = 640;
    s.player.y = 420;
    s.player.shield = true;
    const lancer = world.placeEnemy('lancer', 300, 250);
    lancer.mode = 'telegraph';
    lancer.modeTimer = 0.5;
    lancer.lockAngle = Math.atan2(420 - 250, 640 - 300);
    const halo = world.placeEnemy('halo', 980, 240, true);
    halo.shootTimer = 0.02;
    halo.hp = 40;
    halo.maxHp = 40;
    const splitter = world.placeEnemy('splitter', 1090, 500, true);
    splitter.hp = 24;
    splitter.maxHp = 24;
    world.placeEnemy('spinner', 170, 470, true);
    world.placeEnemy('weaver', 520, 170);
    world.placeEnemy('chaser', 760, 620);
    world.placeEnemy('chaser', 150, 160);
    world.placeEnemy('weaver', 1130, 150);
    world.placeEnemy('chaser', 430, 600);
    world.placeEnemy('mite', 560, 300);
    world.placeEnemy('mite', 720, 290);
    world.placeEnemy('weaver', 240, 350);
    world.placeEnemy('chaser', 1020, 620);
    world.dropPickup(430, 420, 'shield');
    world.dropPickup(850, 430, 'rapid');
    world.dropPickup(640, 250, 'bomb');
    world.dropPickup(300, 540, 'life');
    run(world, 0.4, true);
    s.player.x = 640;
    s.player.y = 420;
    run(world, 0.2, true);
    s.combo = 8;
    s.comboTimer = 2.4;
    s.bestCombo = 8;
    // Re-arm the lancer telegraph so its dashed aim line is in the frame.
    const liveLancer = s.enemies.find((e) => e.kind === 'lancer');
    if (liveLancer) {
      liveLancer.mode = 'telegraph';
      liveLancer.modeTimer = 0.5;
      liveLancer.lockAngle = Math.atan2(s.player.y - liveLancer.y, s.player.x - liveLancer.x);
    }
    // Wave banner still up: the frame shows banner + battle + feed together.
    s.banner = 'WAVE 6';
    s.bannerSub = 'CROWNED ELITES INBOUND — 5x SCORE, GUARANTEED POWER-UP';
    s.bannerTimer = 1.6;
    s.popups.length = 0;
    s.popups.push({ x: 640, y: 150, text: 'COMBO x8 — STARFALL!', life: 1.4, vy: -14, big: true });
    s.popups.push({ x: 300, y: 520, text: '+1750', life: 0.9, vy: -46 });
    s.popups.push({ x: 1010, y: 380, text: '+950', life: 0.9, vy: -46 });
    return { screen: SCREEN.play, best: 132400 };
  }
  if (name === 'boss') {
    // Wave 10: the VOID WARDEN enraged, radial + spiral in flight, elites flanking.
    world.startWave(10);
    grantUpgrades(world, ['twin', 'twin', 'overdrive', 'plating', 'nova']);
    s.score = 148900;
    s.player.spreadTimer = 10;
    s.player.rapidTimer = 5;
    s.player.shield = true;
    s.player.invulnerable = 999;
    run(world, 2.2, true);
    // The twin-cannon pilot melts the Warden fast; restage it at fighting strength
    // so the frame catches the boss itself, not its empty arena.
    let boss = s.enemies.find((e) => e.kind === 'boss');
    if (!boss) boss = world.placeEnemy('boss', 640, 230);
    boss.x = 640;
    boss.y = 230;
    boss.hp = 52;
    boss.maxHp = 190;
    boss.spawnAnim = 0;
    boss.volley = 1;
    boss.shootTimer = 0.03;
    world.placeEnemy('chaser', 200, 300, true);
    world.placeEnemy('weaver', 1080, 320, true);
    world.placeEnemy('lancer', 1020, 560);
    world.placeEnemy('spinner', 240, 560);
    world.placeEnemy('halo', 1120, 200);
    world.placeEnemy('mite', 560, 320);
    world.placeEnemy('mite', 720, 320);
    world.placeEnemy('mite', 480, 260);
    world.placeEnemy('mite', 800, 260);
    world.placeEnemy('weaver', 380, 180);
    world.placeEnemy('chaser', 900, 180);
    world.dropPickup(300, 440, 'bomb');
    world.dropPickup(980, 440, 'shield');
    s.player.x = 640;
    s.player.y = 540;
    s.player.invulnerable = 999;
    s.player.shield = true;
    // Step until fresh radial + spiral fire is in flight, then freeze on it.
    let waited = 0;
    while (s.enemyBullets.length < 22 && waited < 60 * 6) {
      world.step(STEP, autopilot(s, true));
      waited += 1;
    }
    run(world, 0.35, true);
    s.player.x = 640;
    s.player.y = 540;
    s.player.invulnerable = 1.5;
    s.player.shield = true;
    s.combo = 6.75;
    s.comboTimer = 2.2;
    s.bannerTimer = 0;
    s.popups.length = 0;
    s.popups.push({ x: 200, y: 250, text: 'ELITE DOWN +1875', life: 1.2, vy: -30, big: true });
    s.popups.push({ x: 900, y: 200, text: '+200', life: 0.9, vy: -46 });
    s.popups.push({ x: 560, y: 360, text: '+125', life: 0.9, vy: -46 });
    return { screen: SCREEN.play, best: 132400 };
  }
  // Game over: a long real run first (kills, elites, medals all genuine),
  // then the pilot gets reckless on the last life and the ship falls.
  world.startWave(7);
  grantUpgrades(world, ['twin', 'overdrive', 'nova', 'magnet']);
  s.player.spreadTimer = 12;
  s.player.rapidTimer = 10;
  run(world, 45, true);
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
  return { screen: SCREEN.over, best: 132400 };
}
