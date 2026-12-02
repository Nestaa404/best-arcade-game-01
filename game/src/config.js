// STARFALL VOID — draft upgrades every wave, crowned elites, 2 bosses, combo x8.
// Every tuning number and colour in one place (v3: elites, medals, ranks, brighter arena).
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const ARENA = { left: 40, top: 92, right: 1240, bottom: 700 };

export const PLAYER = {
  radius: 16,
  speed: 340,
  dashSpeed: 1010,
  dashTime: 0.16,
  dashCooldown: 1.05,
  fireRate: 8,
  rapidRate: 15,
  bulletSpeed: 800,
  invulnerableTime: 2.2,
  startLives: 3,
  extraLifeEvery: 50000,
  pickupRadius: 38,
  magnetRadius: 100,
  magnetPull: 280,
};

export const ENEMY = {
  chaser: { radius: 16, speed: 132, hp: 1, score: 100, label: 'CHASER' },
  weaver: { radius: 15, speed: 154, hp: 2, score: 200, label: 'WEAVER' },
  spinner: { radius: 18, speed: 64, hp: 4, score: 350, shootEvery: 2.1, label: 'SPINNER' },
  splitter: { radius: 21, speed: 90, hp: 3, score: 250, label: 'SPLITTER' },
  mite: { radius: 9, speed: 214, hp: 1, score: 50, label: 'MITE' },
  lancer: { radius: 14, speed: 98, hp: 2, score: 300, telegraphTime: 0.55, dashTime: 0.38, dashSpeed: 660, dashCooldown: 2.2, dashRange: 360, label: 'LANCER' },
  halo: { radius: 19, speed: 34, hp: 5, score: 400, shootEvery: 2.6, ringCount: 10, label: 'HALO' },
  herald: { radius: 42, speed: 54, hp: 55, score: 2500, shootEvery: 0.16, label: 'VOID HERALD' },
  boss: { radius: 64, speed: 46, hp: 130, score: 5000, shootEvery: 1.3, label: 'VOID WARDEN' },
};

// Crowned elites (v3): from wave 3, some hostiles spawn as elites — triple HP,
// 5x score, gold crown + double ring, and they always drop a power-up.
export const ELITE = { fromWave: 3, chance: 0.15, hpMul: 3, scoreMul: 5, radiusMul: 1.28 };

export const POWER = {
  dropChance: 0.17,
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

// End-of-run medals (v3): every medal is earned from real run statistics.
export const MEDALS = [
  { id: 'sharpshooter', name: 'SHARPSHOOTER', req: 'Accuracy 25%+', test: (s) => s.shotsFired > 200 && s.shotsHit / s.shotsFired >= 0.25 },
  { id: 'combo', name: 'STARFALL COMBO', req: 'Reach combo x8', test: (s) => s.bestCombo >= 8 },
  { id: 'elite', name: 'ELITE HUNTER', req: 'Down 3+ crowned elites', test: (s) => s.eliteKills >= 3 },
  { id: 'survivor', name: 'VOID SURVIVOR', req: 'Reach wave 8+', test: (s) => s.wave >= 8 },
  { id: 'slayer', name: 'CENTURY SLAYER', req: '100+ kills', test: (s) => s.kills >= 100 },
  { id: 'builder', name: 'SHIPWRIGHT', req: 'Draft 4+ upgrades', test: (s) => s.upgradesTaken.length >= 4 },
];

// Pilot rank titles by final score (v3 game-over panel).
export const RANKS = [
  { min: 150000, title: 'VOID LEGEND' },
  { min: 100000, title: 'STARFALL ACE' },
  { min: 60000, title: 'VOID PILOT' },
  { min: 30000, title: 'NEON CADET' },
  { min: 0, title: 'ROOKIE PILOT' },
];

export const PALETTE = {
  bgDeep: '#07071a',
  bgGlow: '#161650',
  grid: 'rgba(100, 115, 255, 0.22)',
  gridBright: 'rgba(140, 160, 255, 0.5)',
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
  dim: '#9db2d8',
  gold: '#ffd23f',
  shield: '#4dc9ff',
};

export const WAVE = {
  baseCount: 7,
  perWave: 3,
  spawnGap: 0.5,
  intermission: 2.4,
  bossEvery: 5,
  heraldEvery: 5,
  heraldOffset: 3,
};
