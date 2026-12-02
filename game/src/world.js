// STARFALL VOID world simulation (v3): 9 enemy kinds, crowned elites, upgrade drafts,
// combo scoring, kill-feed, run statistics for medals. Pure logic, no DOM access,
// so screenshot scenes can fast-forward real games.
import { ARENA, COMBO, ELITE, ENEMY, PLAYER, POWER, UPGRADES, VIEW, WAVE } from './config.js';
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
  upgrade: 1024,
  milestone: 2048,
  draft: 4096,
};

const ENEMY_COLORS = {
  chaser: '#ff3b6b', weaver: '#ff8a3d', spinner: '#c44dff', splitter: '#3dff8a',
  mite: '#7dffb0', lancer: '#ff5e78', halo: '#eeff41', herald: '#ff6e40', boss: '#ff2e88',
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
    shotsHit: 0,
    bestCombo: 1,
    combo: 1,
    comboTimer: 0,
    over: false,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    // v3 run statistics: every game-over number and medal comes from these.
    killsByKind: {},
    eliteKills: 0,
    wavesCleared: 0,
    bombsUsed: 0,
    dashesUsed: 0,
    shieldBreaks: 0,
    pickupsTaken: 0,
    feed: [],
    shake: 0,
    flash: 0,
    nextExtraLife: PLAYER.extraLifeEvery,
    spawnQueue: [],
    spawnTimer: 0,
    intermission: 0,
    bossActive: false,
    draft: null,
    upgradesTaken: [],
    player: null,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    particles: [],
    rings: [],
    popups: [],
    pickups: [],
    stars: [],
    nebulae: [],
  };

  for (let i = 0; i < 170; i += 1) {
    state.stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      depth: rng.range(0.3, 1),
    });
  }
  const nebulaHues = ['124,58,237', '14,116,144', '190,24,93', '29,78,216', '8,145,178', '162,28,175'];
  for (let i = 0; i < 7; i += 1) {
    state.nebulae.push({
      x: rng.range(80, VIEW.width - 80),
      y: rng.range(120, VIEW.height - 60),
      r: rng.range(130, 300),
      rgb: nebulaHues[i % nebulaHues.length],
      drift: rng.range(2, 7),
      phase: rng.range(0, Math.PI * 2),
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
      extraGuns: 0,
      rateMul: 1,
      magnet: false,
      speedMul: 1,
      dashCdMul: 1,
      bombBossDamage: 12,
    };
  }

  function addScore(base, x, y) {
    const gained = Math.round(base * state.combo);
    state.score += gained;
    state.popups.push({ x, y, text: `+${gained}`, life: 0.9, vy: -46 });
    const before = Math.floor(state.combo);
    state.combo = Math.min(COMBO.maxMultiplier, state.combo + 0.25);
    const after = Math.floor(state.combo);
    state.bestCombo = Math.max(state.bestCombo, after);
    state.comboTimer = COMBO.window;
    let events = 0;
    if (after > before && COMBO.milestones.includes(after)) {
      const labels = { 3: 'COMBO x3 — HEATING UP!', 5: 'COMBO x5 — RAMPAGE!', 8: 'COMBO x8 — STARFALL!' };
      state.popups.push({ x: VIEW.width / 2, y: 210, text: labels[after], life: 1.5, vy: -14, big: true });
      events |= EVENT.milestone;
    }
    if (state.score >= state.nextExtraLife) {
      state.nextExtraLife += PLAYER.extraLifeEvery;
      state.lives += 1;
      state.popups.push({ x: VIEW.width / 2, y: 150, text: 'EXTRA LIFE!', life: 1.6, vy: -20 });
      events |= EVENT.extraLife;
    }
    return { events, gained };
  }

  // Layered explosion: glowing debris, fast shards, and an expanding shockwave ring.
  function burst(x, y, color, count, speed, big = false) {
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
        shard: false,
      });
    }
    const shards = big ? 14 : 5;
    for (let i = 0; i < shards; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.9, speed * 1.7);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rng.range(0.25, 0.5),
        maxLife: 0.5,
        r: rng.range(5, 10),
        color,
        shard: true,
        angle: a,
      });
    }
    state.rings.push({ x, y, r: 6, maxR: big ? 150 : 52, life: big ? 0.55 : 0.34, maxLife: big ? 0.55 : 0.34, color });
  }

  function makeEnemy(kind, x, y, forceElite = false) {
    const spec = ENEMY[kind];
    const scaled = kind === 'boss' ? state.wave * 6 : kind === 'herald' ? state.wave * 4 : 0;
    // Crowned elites (v3): tougher, bigger, worth 5x — never bosses or mites.
    const canElite = kind !== 'boss' && kind !== 'herald' && kind !== 'mite';
    const elite = canElite && (forceElite || (state.wave >= ELITE.fromWave && rng.chance(ELITE.chance)));
    const hp = (spec.hp + scaled) * (elite ? ELITE.hpMul : 1);
    return {
      kind, x, y,
      elite,
      vx: 0, vy: 0,
      hp,
      maxHp: hp,
      radius: spec.radius * (elite ? ELITE.radiusMul : 1),
      angle: rng.range(0, Math.PI * 2),
      shootTimer: rng.range(0.8, 1.6),
      phase: rng.range(0, Math.PI * 2),
      flash: 0,
      spawnAnim: 0.35,
      mode: 'stalk',
      modeTimer: rng.range(0.4, 1.2),
      lockAngle: 0,
      volley: 0,
      summonTimer: 4,
      anchorX: x,
      anchorY: y,
    };
  }

  function spawnEnemy(kind) {
    const side = rng.int(0, 3);
    let x = 0;
    let y = 0;
    if (side === 0) { x = rng.range(ARENA.left, ARENA.right); y = ARENA.top - 10; }
    if (side === 1) { x = rng.range(ARENA.left, ARENA.right); y = ARENA.bottom + 10; }
    if (side === 2) { x = ARENA.left - 10; y = rng.range(ARENA.top, ARENA.bottom); }
    if (side === 3) { x = ARENA.right + 10; y = rng.range(ARENA.top, ARENA.bottom); }
    if (kind === 'boss' || kind === 'herald') { x = VIEW.width / 2; y = ARENA.top + 40; }
    if (kind === 'halo') {
      x = rng.range(ARENA.left + 150, ARENA.right - 150);
      y = rng.range(ARENA.top + 90, ARENA.bottom - 90);
    }
    state.enemies.push(makeEnemy(kind, x, y));
  }

  // Direct placement for screenshot staging: real enemies, exact positions.
  function placeEnemy(kind, x, y, elite = false) {
    const e = makeEnemy(kind, x, y, elite);
    e.spawnAnim = 0;
    state.enemies.push(e);
    return e;
  }

  function isBossWave(n) {
    return n % WAVE.bossEvery === 0;
  }

  function isHeraldWave(n) {
    return n % WAVE.heraldEvery === WAVE.heraldOffset;
  }

  function startWave(n) {
    state.wave = n;
    state.spawnQueue = [];
    if (isBossWave(n)) {
      state.banner = `WAVE ${n} — VOID WARDEN`;
      state.bannerSub = 'BOSS INBOUND · RADIAL BURSTS + SPIRAL VOLLEYS · BREAK IT FOR A LIFE';
      state.spawnQueue.push('boss');
      for (let i = 0; i < 4 + n; i += 1) state.spawnQueue.push(rng.pick(['chaser', 'weaver', 'mite', 'lancer']));
      state.bossActive = true;
    } else if (isHeraldWave(n)) {
      state.banner = `WAVE ${n} — VOID HERALD`;
      state.bannerSub = 'MINI-BOSS · TWIN-ARM SPIRAL FIRE · IT SUMMONS MITES';
      state.spawnQueue.push('herald');
      for (let i = 0; i < 3 + n; i += 1) state.spawnQueue.push(rng.pick(['chaser', 'weaver', 'splitter', 'lancer']));
      state.bossActive = true;
    } else {
      state.banner = `WAVE ${n}`;
      state.bannerSub = n >= ELITE.fromWave
        ? 'CROWNED ELITES INBOUND — 5x SCORE, GUARANTEED POWER-UP'
        : 'CHAIN KILLS TO RAISE THE COMBO · CLEAR THE WAVE TO DRAFT AN UPGRADE';
      const count = WAVE.baseCount + (n - 1) * WAVE.perWave;
      for (let i = 0; i < count; i += 1) {
        const roll = rng.next();
        if (n >= 3 && roll < 0.12) state.spawnQueue.push('halo');
        else if (n >= 3 && roll < 0.24) state.spawnQueue.push('spinner');
        else if (n >= 2 && roll < 0.38) state.spawnQueue.push('lancer');
        else if (n >= 2 && roll < 0.52) state.spawnQueue.push('splitter');
        else if (roll < 0.72) state.spawnQueue.push('weaver');
        else state.spawnQueue.push('chaser');
      }
      state.bossActive = false;
    }
    state.bannerTimer = 2.2;
    state.spawnTimer = 0.4;
    return EVENT.waveStart;
  }

  function openDraft() {
    state.wavesCleared += 1;
    const pool = [...UPGRADES];
    const choices = [];
    while (choices.length < 3 && pool.length > 0) {
      const idx = rng.int(0, pool.length - 1);
      choices.push(pool.splice(idx, 1)[0]);
    }
    state.draft = { choices };
    return EVENT.draft;
  }

  function applyUpgrade(id) {
    const p = state.player;
    if (id === 'twin') p.extraGuns = Math.min(2, p.extraGuns + 1);
    if (id === 'overdrive') p.rateMul *= 1.25;
    if (id === 'magnet') p.magnet = true;
    if (id === 'plating') { state.lives += 1; p.shield = true; }
    if (id === 'nova') { p.bombs = Math.min(4, p.bombs + 1); p.bombBossDamage = 25; }
    if (id === 'thrusters') { p.speedMul *= 1.12; p.dashCdMul *= 0.75; }
    const up = UPGRADES.find((u) => u.id === id);
    state.upgradesTaken.push(id);
    state.popups.push({ x: VIEW.width / 2, y: 250, text: `${up ? up.name : id} INSTALLED!`, life: 1.6, vy: -16, big: true });
    burst(p.x, p.y, '#ffd23f', 26, 240, true);
  }

  function killEnemy(enemy, index) {
    const big = enemy.kind === 'boss' || enemy.kind === 'herald';
    let events = big ? EVENT.bigExplosion : EVENT.explosion;
    const base = ENEMY[enemy.kind].score * (enemy.elite ? ELITE.scoreMul : 1);
    const scored = addScore(base, enemy.x, enemy.y - 14);
    events |= scored.events;
    state.kills += 1;
    state.killsByKind[enemy.kind] = (state.killsByKind[enemy.kind] ?? 0) + 1;
    if (enemy.elite) {
      state.eliteKills += 1;
      state.popups.push({ x: enemy.x, y: enemy.y - 36, text: `ELITE DOWN +${scored.gained}`, life: 1.3, vy: -30, big: true });
    }
    // Kill-feed (v3): the last five kills scroll on the right edge of the HUD.
    state.feed.unshift({
      text: `${enemy.elite ? 'ELITE ' : ''}${ENEMY[enemy.kind].label}`,
      pts: scored.gained,
      color: ENEMY_COLORS[enemy.kind],
      life: 4,
    });
    if (state.feed.length > 5) state.feed.length = 5;
    burst(enemy.x, enemy.y, ENEMY_COLORS[enemy.kind], big ? 90 : enemy.elite ? 44 : 16, big ? 340 : 220, big || enemy.elite);
    if (enemy.kind === 'splitter') {
      for (let i = 0; i < 3; i += 1) {
        const a = rng.range(0, Math.PI * 2);
        const mite = makeEnemy('mite', enemy.x + Math.cos(a) * 14, enemy.y + Math.sin(a) * 14);
        mite.vx = Math.cos(a) * 160;
        mite.vy = Math.sin(a) * 160;
        mite.spawnAnim = 0;
        state.enemies.push(mite);
      }
    }
    if (big) {
      state.shake = Math.max(state.shake, enemy.kind === 'boss' ? 16 : 11);
      state.flash = 0.5;
      state.bossActive = false;
      dropPickup(enemy.x, enemy.y, 'life');
    } else if (enemy.elite) {
      // Elites always pay out: a guaranteed power-up where the crown fell.
      dropPickup(enemy.x, enemy.y, rng.pick(POWER.kinds));
      state.shake = Math.max(state.shake, 6);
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
    state.pickupsTaken += 1;
    const p = state.player;
    if (kind === 'rapid') p.rapidTimer = POWER.duration;
    if (kind === 'spread') p.spreadTimer = POWER.duration;
    if (kind === 'shield') p.shield = true;
    if (kind === 'bomb') p.bombs = Math.min(4, p.bombs + 1);
    if (kind === 'life') state.lives += 1;
    const labels = { rapid: 'RAPID FIRE!', spread: 'TRIPLE SPREAD!', shield: 'SHIELD UP!', bomb: '+1 NOVA BOMB', life: 'EXTRA LIFE!' };
    state.popups.push({ x: p.x, y: p.y - 34, text: labels[kind], life: 1.4, vy: -30 });
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invulnerable > 0 || !p.alive) return 0;
    if (p.shield) {
      p.shield = false;
      state.shieldBreaks += 1;
      p.invulnerable = 1.2;
      burst(p.x, p.y, '#4dc9ff', 22, 260);
      state.popups.push({ x: p.x, y: p.y - 30, text: 'SHIELD DOWN!', life: 1.1, vy: -26 });
      return EVENT.hurt;
    }
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    burst(p.x, p.y, '#3ff2ff', 34, 300, true);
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

    // Upgrade draft: combat freezes until the pilot picks 1 of 3.
    if (state.draft) {
      updateParticles(dt);
      const pick = input.upgrade;
      if (typeof pick === 'number' && pick >= 0 && pick < state.draft.choices.length) {
        applyUpgrade(state.draft.choices[pick].id);
        state.draft = null;
        input.upgrade = -1;
        events |= EVENT.upgrade | startWave(state.wave + 1);
      }
      return events;
    }

    // Wave flow: clear the arena, draft an upgrade, then the next wave begins.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = WAVE.spawnGap;
      }
    } else if (state.enemies.length === 0 && state.wave > 0) {
      if (state.intermission <= 0) {
        state.intermission = WAVE.intermission;
      } else {
        state.intermission -= dt;
        if (state.intermission <= 0) events |= openDraft();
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
        state.dashesUsed += 1;
        p.dashTimer = PLAYER.dashTime;
        p.dashCooldown = PLAYER.dashCooldown * p.dashCdMul;
        p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.08);
        events |= EVENT.dash;
      }
      const dashing = p.dashTimer > 0;
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const speed = (dashing ? PLAYER.dashSpeed : PLAYER.speed) * p.speedMul;
      p.vx = input.moveX * speed;
      p.vy = input.moveY * speed;
      p.x = Math.min(ARENA.right - PLAYER.radius, Math.max(ARENA.left + PLAYER.radius, p.x + p.vx * dt));
      p.y = Math.min(ARENA.bottom - PLAYER.radius, Math.max(ARENA.top + PLAYER.radius, p.y + p.vy * dt));
      if (dashing) burst(p.x, p.y, '#3ff2ff', 2, 60);
      // Engine trail (v3): a fading cyan wake whenever the ship is moving.
      if ((input.moveX !== 0 || input.moveY !== 0) && rng.chance(0.75)) {
        state.particles.push({
          x: p.x - Math.cos(p.angle) * 16 + rng.range(-4, 4),
          y: p.y - Math.sin(p.angle) * 16 + rng.range(-4, 4),
          vx: -p.vx * 0.12, vy: -p.vy * 0.12,
          life: 0.4, maxLife: 0.4, r: rng.range(2.5, 5), color: '#3ff2ff', shard: false, trail: true,
        });
      }
      p.invulnerable = Math.max(0, p.invulnerable - dt);
      p.rapidTimer = Math.max(0, p.rapidTimer - dt);
      p.spreadTimer = Math.max(0, p.spreadTimer - dt);

      // Firing: base gun + twin-cannon streams + optional triple spread.
      p.fireTimer -= dt;
      if (input.firing && p.fireTimer <= 0) {
        const baseRate = p.rapidTimer > 0 ? PLAYER.rapidRate : PLAYER.fireRate;
        p.fireTimer = 1 / (baseRate * p.rateMul);
        const spreadAngles = p.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
        const guns = [];
        for (let g = 0; g <= p.extraGuns; g += 1) guns.push((g - p.extraGuns / 2) * 11);
        for (const off of spreadAngles) {
          for (const side of guns) {
            const a = p.angle + off;
            const px = -Math.sin(p.angle) * side;
            const py = Math.cos(p.angle) * side;
            state.bullets.push({
              x: p.x + Math.cos(a) * 18 + px,
              y: p.y + Math.sin(a) * 18 + py,
              vx: Math.cos(a) * PLAYER.bulletSpeed,
              vy: Math.sin(a) * PLAYER.bulletSpeed,
              life: 0.9,
            });
            state.shotsFired += 1;
          }
        }
        events |= EVENT.shoot;
      }

      // Nova bomb.
      if (input.bomb && p.bombs > 0) {
        p.bombs -= 1;
        state.bombsUsed += 1;
        input.bomb = false;
        state.flash = 0.7;
        state.shake = Math.max(state.shake, 18);
        state.enemyBullets.length = 0;
        state.rings.push({ x: p.x, y: p.y, r: 10, maxR: 420, life: 0.6, maxLife: 0.6, color: '#ffd23f' });
        for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
          const e = state.enemies[i];
          e.hp -= (e.kind === 'boss' || e.kind === 'herald') ? p.bombBossDamage : 99;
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
          state.shotsHit += 1;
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
      if (e.kind === 'lancer') {
        e.modeTimer -= dt;
        if (e.mode === 'stalk') {
          if (d < spec.dashRange && e.modeTimer <= 0 && e.spawnAnim <= 0) {
            e.mode = 'telegraph';
            e.modeTimer = spec.telegraphTime;
            e.lockAngle = Math.atan2(dy, dx);
          }
        } else if (e.mode === 'telegraph') {
          vx = 0;
          vy = 0;
          e.lockAngle = Math.atan2(dy, dx);
          if (e.modeTimer <= 0) {
            e.mode = 'dash';
            e.modeTimer = spec.dashTime;
          }
        } else if (e.mode === 'dash') {
          vx = Math.cos(e.lockAngle) * spec.dashSpeed;
          vy = Math.sin(e.lockAngle) * spec.dashSpeed;
          if (e.modeTimer <= 0) {
            e.mode = 'stalk';
            e.modeTimer = spec.dashCooldown;
          }
        }
      }
      if (e.kind === 'halo') {
        // Drift to its anchor, then hold position and pulse radial rings.
        const ax = e.anchorX - e.x;
        const ay = e.anchorY - e.y;
        const ad = Math.max(1, Math.hypot(ax, ay));
        vx = ad > 8 ? (ax / ad) * spec.speed : Math.cos(e.phase * 0.7) * 12;
        vy = ad > 8 ? (ay / ad) * spec.speed : Math.sin(e.phase * 0.7) * 12;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.spawnAnim <= 0) {
          e.shootTimer = spec.shootEvery;
          for (let k = 0; k < spec.ringCount; k += 1) {
            const a = e.angle + (k / spec.ringCount) * Math.PI * 2;
            state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, life: 3.6 });
          }
          state.rings.push({ x: e.x, y: e.y, r: 8, maxR: 46, life: 0.3, maxLife: 0.3, color: ENEMY_COLORS.halo });
        }
      }
      if (e.kind === 'herald') {
        e.angle += dt * 1.6;
        if (d < 240) { vx *= -0.35; vy *= -0.35; }
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.spawnAnim <= 0) {
          const enraged = e.hp < e.maxHp * 0.35;
          e.shootTimer = enraged ? spec.shootEvery * 0.65 : spec.shootEvery;
          for (const arm of [0, Math.PI]) {
            const a = e.angle + arm;
            state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, life: 3.6 });
          }
        }
        e.summonTimer -= dt;
        if (e.summonTimer <= 0 && e.spawnAnim <= 0) {
          e.summonTimer = 5;
          const mite = makeEnemy('mite', e.x, e.y);
          mite.spawnAnim = 0;
          state.enemies.push(mite);
        }
      }
      if (e.kind === 'boss') {
        e.angle += dt * 0.7;
        if (d < 260) { vx *= -0.4; vy *= -0.4; }
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.spawnAnim <= 0) {
          e.shootTimer = spec.shootEvery;
          e.volley += 1;
          const enraged = e.hp < e.maxHp * 0.35;
          if (e.volley % 3 === 0) {
            // Spiral volley between the radial bursts.
            for (let k = 0; k < 6; k += 1) {
              const a = e.angle * 2 + k * 0.5;
              state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 3.6 });
            }
          } else {
            const count = enraged ? 16 : 12;
            for (let k = 0; k < count; k += 1) {
              const a = e.angle + (k / count) * Math.PI * 2;
              state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 4 });
            }
          }
          const aimed = Math.atan2(dy, dx);
          state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(aimed) * 300, vy: Math.sin(aimed) * 300, life: 3 });
          state.rings.push({ x: e.x, y: e.y, r: 12, maxR: 90, life: 0.35, maxLife: 0.35, color: ENEMY_COLORS.boss });
        }
        e.summonTimer -= dt;
        if (e.summonTimer <= 0 && e.spawnAnim <= 0) {
          e.summonTimer = 4.5;
          for (let k = 0; k < 2; k += 1) {
            const mite = makeEnemy('mite', e.x + (k === 0 ? -50 : 50), e.y + 30);
            mite.spawnAnim = 0;
            state.enemies.push(mite);
          }
        }
      }
      if (e.kind === 'mite' && e.spawnAnim <= 0) {
        vx = (dx / d) * spec.speed;
        vy = (dy / d) * spec.speed;
      }
      e.x = Math.min(ARENA.right - 6, Math.max(ARENA.left + 6, e.x + vx * dt));
      e.y = Math.min(ARENA.bottom - 6, Math.max(ARENA.top + 6, e.y + vy * dt));
      e.angle += dt * (e.kind === 'spinner' ? 3.2 : e.kind === 'halo' ? 1.8 : 1.1);

      if (p.alive && e.spawnAnim <= 0) {
        const rr = e.radius + PLAYER.radius - 4;
        if (dist2(e.x, e.y, p.x, p.y) < rr * rr) {
          events |= hurtPlayer();
          if (e.kind !== 'boss' && e.kind !== 'herald') events |= killEnemy(e, i);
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

    // Pickups (tractor magnet pulls them in from magnetRadius).
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.life -= dt;
      pk.phase += dt * 3;
      if (pk.life <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (p.alive) {
        const d2 = dist2(pk.x, pk.y, p.x, p.y);
        const reach = p.magnet ? PLAYER.magnetRadius : PLAYER.pickupRadius;
        if (p.magnet && d2 < PLAYER.magnetPull * PLAYER.magnetPull && d2 > reach * reach) {
          const d = Math.max(1, Math.sqrt(d2));
          pk.x += ((p.x - pk.x) / d) * 320 * dt;
          pk.y += ((p.y - pk.y) / d) * 320 * dt;
        }
        if (d2 < reach * reach) {
          applyPickup(pk.kind);
          burst(pk.x, pk.y, '#ffd23f', 14, 180);
          state.pickups.splice(i, 1);
          events |= EVENT.powerup;
        }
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
    for (let i = state.rings.length - 1; i >= 0; i -= 1) {
      const rg = state.rings[i];
      rg.life -= dt;
      rg.r += (rg.maxR - rg.r) * dt * 7;
      if (rg.life <= 0) state.rings.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pp = state.popups[i];
      pp.y += pp.vy * dt;
      pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }
    for (let i = state.feed.length - 1; i >= 0; i -= 1) {
      state.feed[i].life -= dt;
      if (state.feed[i].life <= 0) state.feed.splice(i, 1);
    }
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = PLAYER.startLives;
    state.wave = 0;
    state.kills = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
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
    state.rings = [];
    state.popups = [];
    state.pickups = [];
    state.draft = null;
    state.upgradesTaken = [];
    state.killsByKind = {};
    state.eliteKills = 0;
    state.wavesCleared = 0;
    state.bombsUsed = 0;
    state.dashesUsed = 0;
    state.shieldBreaks = 0;
    state.pickupsTaken = 0;
    state.feed = [];
    state.banner = '';
    state.bannerSub = '';
    state.bannerTimer = 0;
    state.intermission = 0.6;
    resetPlayer();
  }

  resetPlayer();
  return { state, step, reset, startWave, spawnEnemy, placeEnemy, dropPickup, applyUpgrade };
}
