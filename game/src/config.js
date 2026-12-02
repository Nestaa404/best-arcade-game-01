// STARFALL VOID — Neon Arena: every tuning number and colour in one place.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const ARENA = { left: 40, top: 92, right: 1240, bottom: 700 };

export const PLAYER = {
  radius: 14,
  speed: 330,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.1,
  fireRate: 7.5,
  rapidRate: 14,
  bulletSpeed: 760,
  invulnerableTime: 2.2,
  startLives: 3,
  extraLifeEvery: 50000,
  pickupRadius: 34,
  magnetRadius: 95,
  magnetPull: 260,
};

export const ENEMY = {
  chaser: { radius: 15, speed: 128, hp: 1, score: 100 },
  weaver: { radius: 14, speed: 150, hp: 2, score: 200 },
  spinner: { radius: 17, speed: 62, hp: 4, score: 350, shootEvery: 2.1 },
  splitter: { radius: 20, speed: 88, hp: 3, score: 250 },
  mite: { radius: 9, speed: 210, hp: 1, score: 50 },
  lancer: { radius: 13, speed: 96, hp: 2, score: 300, telegraphTime: 0.55, dashTime: 0.38, dashSpeed: 640, dashCooldown: 2.2, dashRange: 350 },
  halo: { radius: 18, speed: 34, hp: 5, score: 400, shootEvery: 2.6, ringCount: 8 },
  herald: { radius: 40, speed: 54, hp: 55, score: 2500, shootEvery: 0.16 },
  boss: { radius: 62, speed: 46, hp: 130, score: 5000, shootEvery: 1.35 },
};

export const POWER = {
  dropChance: 0.16,
  lifetime: 9,
  kinds: ['rapid', 'spread', 'shield', 'bomb', 'life'],
  duration: 12,
};

// Between-wave upgrade draft: clear a wave, pick 1 of 3 permanent upgrades.
export const UPGRADES = [
  { id: 'twin', tag: 'T', name: 'TWIN CANNONS', desc: '+1 parallel bullet stream. Stacks to triple fire.' },
  { id: 'overdrive', tag: 'O', name: 'OVERDRIVE', desc: '+25% fire rate, permanently. Stacks.' },
  { id: 'magnet', tag: 'M', name: 'TRACTOR MAGNET', desc: 'Power-ups drift to your ship from far away.' },
  { id: 'plating', tag: 'P', name: 'VOID PLATING', desc: '+1 life and a fresh shield, right now.' },
  { id: 'nova', tag: 'N', name: 'NOVA CHARGE', desc: '+1 nova bomb; bombs hit bosses twice as hard.' },
  { id: 'thrusters', tag: 'V', name: 'ION THRUSTERS', desc: '+12% ship speed, dash recharges 25% faster.' },
];

export const COMBO = { window: 2.6, maxMultiplier: 8, milestones: [3, 5, 8] };

export const PALETTE = {
  bgDeep: '#050510',
  bgGlow: '#101038',
  grid: 'rgba(80, 90, 220, 0.16)',
  gridBright: 'rgba(120, 140, 255, 0.35)',
  player: '#3ff2ff',
  playerCore: '#eaffff',
  bullet: '#ffe45e',
  chaser: '#ff3b6b',
  weaver: '#ff8a3d',
  spinner: '#c44dff',
  splitter: '#3dff8a',
  mite: '#7dffb0',
  lancer: '#ff5e78',
  halo: '#eeff41',
  herald: '#ff6e40',
  boss: '#ff2e88',
  enemyBullet: '#ff5e3a',
  text: '#eaf6ff',
  dim: '#8fa3c8',
  gold: '#ffd23f',
  shield: '#4dc9ff',
};

export const WAVE = {
  baseCount: 6,
  perWave: 3,
  spawnGap: 0.55,
  intermission: 2.4,
  bossEvery: 5,
  heraldEvery: 5,
  heraldOffset: 3,
};
