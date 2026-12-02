// NEON VOID world simulation: waves, enemies, bullets, power-ups, combo scoring.
// Pure logic with no DOM access, so screenshot scenes can fast-forward real games.
import { ARENA, COMBO, ENEMY, PLAYER, POWER, VIEW, WAVE } from './config.js';
import { makeRandom } from './random.js';

export const EVENT = {
  shoot: 1,
  explosion: 2,
  bigExplosion: 4,
  hurt: 8,
  powerup: 16,
  dash: 32,
  bomb: 64,
  waveStart: 128,
  gameOver: 256,
  extraLife: 512,
};

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const state = {
    time: 0,
    score: 0,
    lives: PLAYER.startLives,
    wave: 0,
    kills: 0,
    shotsFired: 0,
    bestCombo: 1,
    combo: 1,
    comboTimer: 0,
    over: false,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    nextExtraLife: PLAYER.extraLifeEvery,
    spawnQueue: [],
    spawnTimer: 0,
    intermission: 0,
    bossActive: false,
    player: null,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    particles: [],
    popups: [],
    pickups: [],
    stars: [],
  };

  for (let i = 0; i < 130; i += 1) {
    state.stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
    });
  }

  function resetPlayer() {
    state.player = {
      x: VIEW.width / 2,
      y: VIEW.height / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fireTimer: 0,
      invulnerable: 0,
      dashTimer: 0,
      dashCooldown: 0,
      rapidTimer: 0,
      spreadTimer: 0,
      shield: false,
      bombs: 1,
      alive: true,
      respawnTimer: 0,
    };
  }

  function addScore(base, x, y) {
    const gained = Math.round(base * state.combo);
    state.score += gained;
    state.popups.push({ x, y, text: `+${gained}`, life: 0.9, vy: -46 });
    state.combo = Math.min(COMBO.maxMultiplier, state.combo + 0.25);
    state.bestCombo = Math.max(state.bestCombo, Math.floor(state.combo));
    state.comboTimer = COMBO.window;
    if (state.score >= state.nextExtraLife) {
      state.nextExtraLife += PLAYER.extraLifeEvery;
      state.lives += 1;
      state.popups.push({ x: VIEW.width / 2, y: 150, text: 'EXTRA LIFE!', life: 1.6, vy: -20 });
      return EVENT.extraLife;
    }
    return 0;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.25, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rng.range(0.3, 0.85),
        maxLife: 0.85,
        r: rng.range(1.5, 3.6),
        color,
      });
    }
  }

  function spawnEnemy(kind) {
    const spec = ENEMY[kind];
    const side = rng.int(0, 3);
    let x = 0;
    let y = 0;
    if (side === 0) { x = rng.range(ARENA.left, ARENA.right); y = ARENA.top - 10; }
    if (side === 1) { x = rng.range(ARENA.left, ARENA.right); y = ARENA.bottom + 10; }
    if (side === 2) { x = ARENA.left - 10; y = rng.range(ARENA.top, ARENA.bottom); }
    if (side === 3) { x = ARENA.right + 10; y = rng.range(ARENA.top, ARENA.bottom); }
    if (kind === 'boss') { x = VIEW.width / 2; y = ARENA.top + 30; }
    state.enemies.push({
      kind, x, y,
      vx: 0, vy: 0,
      hp: spec.hp + (kind === 'boss' ? state.wave * 6 : 0),
      maxHp: spec.hp + (kind === 'boss' ? state.wave * 6 : 0),
      radius: spec.radius,
      angle: rng.range(0, Math.PI * 2),
      shootTimer: rng.range(0.8, 1.6),
      phase: rng.range(0, Math.PI * 2),
      flash: 0,
      spawnAnim: 0.35,
    });
  }

  function startWave(n) {
    state.wave = n;
    state.banner = n % WAVE.bossEvery === 0 ? `WAVE ${n} — VOID WARDEN` : `WAVE ${n}`;
    state.bannerTimer = 2.2;
    state.spawnQueue = [];
    if (n % WAVE.bossEvery === 0) {
      state.spawnQueue.push('boss');
      for (let i = 0; i < 4 + n; i += 1) state.spawnQueue.push(rng.pick(['chaser', 'weaver', 'mite']));
      state.bossActive = true;
    } else {
      const count = WAVE.baseCount + (n - 1) * WAVE.perWave;
      for (let i = 0; i < count; i += 1) {
        const roll = rng.next();
        if (n >= 3 && roll < 0.14) state.spawnQueue.push('spinner');
        else if (n >= 2 && roll < 0.34) state.spawnQueue.push('splitter');
        else if (roll < 0.58) state.spawnQueue.push('weaver');
        else state.spawnQueue.push('chaser');
      }
      state.bossActive = false;
    }
    state.spawnTimer = 0.4;
    return EVENT.waveStart;
  }

  function killEnemy(enemy, index) {
    let events = enemy.kind === 'boss' ? EVENT.bigExplosion : EVENT.explosion;
    events |= addScore(ENEMY[enemy.kind].score, enemy.x, enemy.y - 14);
    state.kills += 1;
    const colors = { chaser: '#ff3b6b', weaver: '#ff8a3d', spinner: '#c44dff', splitter: '#3dff8a', mite: '#7dffb0', boss: '#ff2e88' };
    burst(enemy.x, enemy.y, colors[enemy.kind], enemy.kind === 'boss' ? 90 : 16, enemy.kind === 'boss' ? 340 : 220);
    if (enemy.kind === 'splitter') {
      for (let i = 0; i < 3; i += 1) {
        const a = rng.range(0, Math.PI * 2);
        state.enemies.push({
          kind: 'mite', x: enemy.x + Math.cos(a) * 14, y: enemy.y + Math.sin(a) * 14,
          vx: Math.cos(a) * 160, vy: Math.sin(a) * 160,
          hp: 1, maxHp: 1, radius: ENEMY.mite.radius,
          angle: a, shootTimer: 0, phase: rng.range(0, 6), flash: 0, spawnAnim: 0,
        });
      }
    }
    if (enemy.kind === 'boss') {
      state.shake = Math.max(state.shake, 16);
      state.flash = 0.5;
      state.bossActive = false;
      dropPickup(enemy.x, enemy.y, 'life');
    } else if (rng.chance(POWER.dropChance)) {
      dropPickup(enemy.x, enemy.y, rng.pick(POWER.kinds));
    }
    state.enemies.splice(index, 1);
    return events;
  }

  function dropPickup(x, y, kind) {
    state.pickups.push({ x, y, kind, life: POWER.lifetime, phase: rng.range(0, 6) });
  }

  function applyPickup(kind) {
    const p = state.player;
    if (kind === 'rapid') p.rapidTimer = POWER.duration;
    if (kind === 'spread') p.spreadTimer = POWER.duration;
    if (kind === 'shield') p.shield = true;
    if (kind === 'bomb') p.bombs = Math.min(3, p.bombs + 1);
    if (kind === 'life') state.lives += 1;
    const labels = { rapid: 'RAPID FIRE!', spread: 'TRIPLE SPREAD!', shield: 'SHIELD UP!', bomb: '+1 NOVA BOMB', life: 'EXTRA LIFE!' };
    state.popups.push({ x: p.x, y: p.y - 34, text: labels[kind], life: 1.4, vy: -30 });
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invulnerable > 0 || !p.alive) return 0;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      burst(p.x, p.y, '#4dc9ff', 22, 260);
      state.popups.push({ x: p.x, y: p.y - 30, text: 'SHIELD DOWN!', life: 1.1, vy: -26 });
      return EVENT.hurt;
    }
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    burst(p.x, p.y, '#3ff2ff', 34, 300);
    state.shake = Math.max(state.shake, 12);
    if (state.lives <= 0) {
      state.over = true;
      p.alive = false;
      return EVENT.hurt | EVENT.gameOver;
    }
    p.alive = false;
    p.respawnTimer = 1.1;
    return EVENT.hurt;
  }

  function step(dt, input) {
    let events = 0;
    state.time += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    state.shake = Math.max(0, state.shake - dt * 42);
    state.flash = Math.max(0, state.flash - dt * 1.8);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (state.over) {
      updateParticles(dt);
      return events;
    }

    // Wave flow.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = WAVE.spawnGap;
      }
    } else if (state.enemies.length === 0) {
      if (state.intermission <= 0) {
        state.intermission = WAVE.intermission;
      } else {
        state.intermission -= dt;
        if (state.intermission <= 0) events |= startWave(state.wave + 1);
      }
    }

    // Player.
    const p = state.player;
    if (!p.alive) {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0 && state.lives > 0) {
        p.alive = true;
        p.x = VIEW.width / 2;
        p.y = VIEW.height / 2 + 60;
        p.invulnerable = PLAYER.invulnerableTime;
      }
    } else {
      p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (input.dash && p.dashCooldown <= 0 && (input.moveX !== 0 || input.moveY !== 0)) {
        p.dashTimer = PLAYER.dashTime;
        p.dashCooldown = PLAYER.dashCooldown;
        p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.08);
        events |= EVENT.dash;
      }
      const dashing = p.dashTimer > 0;
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const speed = dashing ? PLAYER.dashSpeed : PLAYER.speed;
      p.vx = input.moveX * speed;
      p.vy = input.moveY * speed;
      p.x = Math.min(ARENA.right - PLAYER.radius, Math.max(ARENA.left + PLAYER.radius, p.x + p.vx * dt));
      p.y = Math.min(ARENA.bottom - PLAYER.radius, Math.max(ARENA.top + PLAYER.radius, p.y + p.vy * dt));
      if (dashing) burst(p.x, p.y, '#3ff2ff', 2, 60);
      p.invulnerable = Math.max(0, p.invulnerable - dt);
      p.rapidTimer = Math.max(0, p.rapidTimer - dt);
      p.spreadTimer = Math.max(0, p.spreadTimer - dt);

      // Firing.
      p.fireTimer -= dt;
      if (input.firing && p.fireTimer <= 0) {
        const rate = p.rapidTimer > 0 ? PLAYER.rapidRate : PLAYER.fireRate;
        p.fireTimer = 1 / rate;
        const spreadAngles = p.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
        for (const off of spreadAngles) {
          const a = p.angle + off;
          state.bullets.push({
            x: p.x + Math.cos(a) * 18,
            y: p.y + Math.sin(a) * 18,
            vx: Math.cos(a) * PLAYER.bulletSpeed,
            vy: Math.sin(a) * PLAYER.bulletSpeed,
            life: 0.9,
          });
          state.shotsFired += 1;
        }
        events |= EVENT.shoot;
      }

      // Nova bomb.
      if (input.bomb && p.bombs > 0) {
        p.bombs -= 1;
        input.bomb = false;
        state.flash = 0.7;
        state.shake = Math.max(state.shake, 18);
        state.enemyBullets.length = 0;
        for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
          const e = state.enemies[i];
          e.hp -= e.kind === 'boss' ? 12 : 99;
          if (e.hp <= 0) events |= killEnemy(e, i);
        }
        events |= EVENT.bomb;
      }
    }

    // Bullets.
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < ARENA.left - 20 || b.x > ARENA.right + 20 || b.y < ARENA.top - 20 || b.y > ARENA.bottom + 20) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        if (e.spawnAnim > 0) continue;
        const rr = e.radius + 5;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          state.bullets.splice(i, 1);
          e.hp -= 1;
          e.flash = 0.09;
          if (e.hp <= 0) events |= killEnemy(e, j);
          break;
        }
      }
    }

    // Enemies.
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.flash = Math.max(0, e.flash - dt);
      e.spawnAnim = Math.max(0, e.spawnAnim - dt);
      e.phase += dt;
      const spec = ENEMY[e.kind];
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      let vx = (dx / d) * spec.speed;
      let vy = (dy / d) * spec.speed;
      if (e.kind === 'weaver') {
        const sway = Math.sin(e.phase * 4.2) * 120;
        vx += (-dy / d) * sway;
        vy += (dx / d) * sway;
      }
      if (e.kind === 'spinner') {
        const orbit = d < 240 ? 0.55 : 1;
        vx = (dx / d) * spec.speed * orbit + (-dy / d) * 46;
        vy = (dy / d) * spec.speed * orbit + (dx / d) * 46;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.spawnAnim <= 0) {
          e.shootTimer = spec.shootEvery;
          state.enemyBullets.push({ x: e.x, y: e.y, vx: (dx / d) * 240, vy: (dy / d) * 240, life: 3.4 });
        }
      }
      if (e.kind === 'boss') {
        e.angle += dt * 0.7;
        if (d < 260) { vx *= -0.4; vy *= -0.4; }
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.spawnAnim <= 0) {
          e.shootTimer = spec.shootEvery;
          const enraged = e.hp < e.maxHp * 0.35;
          const count = enraged ? 14 : 10;
          for (let k = 0; k < count; k += 1) {
            const a = e.angle + (k / count) * Math.PI * 2;
            state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 4 });
          }
          const aimed = Math.atan2(dy, dx);
          state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(aimed) * 300, vy: Math.sin(aimed) * 300, life: 3 });
        }
      }
      if (e.kind === 'mite' && e.spawnAnim <= 0) {
        vx = (dx / d) * spec.speed;
        vy = (dy / d) * spec.speed;
      }
      e.x = Math.min(ARENA.right - 6, Math.max(ARENA.left + 6, e.x + vx * dt));
      e.y = Math.min(ARENA.bottom - 6, Math.max(ARENA.top + 6, e.y + vy * dt));
      e.angle += dt * (e.kind === 'spinner' ? 3.2 : 1.1);

      if (p.alive && e.spawnAnim <= 0) {
        const rr = e.radius + PLAYER.radius - 4;
        if (dist2(e.x, e.y, p.x, p.y) < rr * rr) {
          events |= hurtPlayer();
          if (e.kind !== 'boss') events |= killEnemy(e, i);
        }
      }
    }

    // Enemy bullets.
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < ARENA.left - 16 || b.x > ARENA.right + 16 || b.y < ARENA.top - 16 || b.y > ARENA.bottom + 16) {
        state.enemyBullets.splice(i, 1);
        continue;
      }
      if (p.alive) {
        const rr = PLAYER.radius - 3;
        if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
          state.enemyBullets.splice(i, 1);
          events |= hurtPlayer();
        }
      }
    }

    // Pickups.
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.life -= dt;
      pk.phase += dt * 3;
      if (pk.life <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (p.alive && dist2(pk.x, pk.y, p.x, p.y) < 34 * 34) {
        applyPickup(pk.kind);
        burst(pk.x, pk.y, '#ffd23f', 14, 180);
        state.pickups.splice(i, 1);
        events |= EVENT.powerup;
      }
    }

    updateParticles(dt);
    return events;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pp = state.popups[i];
      pp.y += pp.vy * dt;
      pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = PLAYER.startLives;
    state.wave = 0;
    state.kills = 0;
    state.shotsFired = 0;
    state.bestCombo = 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.over = false;
    state.shake = 0;
    state.flash = 0;
    state.nextExtraLife = PLAYER.extraLifeEvery;
    state.spawnQueue = [];
    state.enemies = [];
    state.bullets = [];
    state.enemyBullets = [];
    state.particles = [];
    state.popups = [];
    state.pickups = [];
    state.intermission = 0.6;
    resetPlayer();
  }

  resetPlayer();
  return { state, step, reset, startWave, spawnEnemy, dropPickup };
}
