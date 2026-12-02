// STARFALL VOID renderer (v3): brighter parallax nebula arena, bigger neon sprites,
// crowned-elite markers, kill-feed HUD, wave banners, medal game-over panel.
import { ARENA, COMBO, ENEMY, MEDALS, PALETTE, PLAYER, RANKS, UPGRADES, VIEW } from './config.js';

export const SCREEN = { title: 'title', play: 'play', pause: 'pause', over: 'over' };

const ENEMY_COLORS = {
  chaser: PALETTE.chaser, weaver: PALETTE.weaver, spinner: PALETTE.spinner,
  splitter: PALETTE.splitter, mite: PALETTE.mite, lancer: PALETTE.lancer,
  halo: PALETTE.halo, herald: PALETTE.herald, boss: PALETTE.boss,
};

function glowCircle(ctx, x, y, r, color) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function polygon(ctx, x, y, r, sides, angle) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = angle + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const grad = ctx.createRadialGradient(640, 380, 80, 640, 380, 780);
  grad.addColorStop(0, PALETTE.bgGlow);
  grad.addColorStop(1, PALETTE.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Drifting nebula clouds behind the arena grid.
  for (const neb of state.nebulae) {
    const nx = neb.x + Math.sin(state.time * 0.05 + neb.phase) * neb.drift * 4;
    const ny = neb.y + Math.cos(state.time * 0.04 + neb.phase) * neb.drift * 3;
    const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
    ng.addColorStop(0, `rgba(${neb.rgb}, 0.34)`);
    ng.addColorStop(0.55, `rgba(${neb.rgb}, 0.16)`);
    ng.addColorStop(1, `rgba(${neb.rgb}, 0)`);
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(nx, ny, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two parallax star layers: near stars drift slowly downward.
  for (const star of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + star.tw));
    const sy = (star.y + state.time * 6 * star.depth) % VIEW.height;
    ctx.fillStyle = `rgba(190, 220, 255, ${0.55 * tw * star.depth})`;
    ctx.beginPath();
    ctx.arc(star.x, sy, star.r * star.depth + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.left; x <= ARENA.right; x += 60) {
    ctx.moveTo(x, ARENA.top);
    ctx.lineTo(x, ARENA.bottom);
  }
  for (let y = ARENA.top; y <= ARENA.bottom; y += 60) {
    ctx.moveTo(ARENA.left, y);
    ctx.lineTo(ARENA.right, y);
  }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.gridBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  // Arena corner brackets + a faint centre emblem so the field reads as a designed arena.
  ctx.strokeStyle = 'rgba(63, 242, 255, 0.55)';
  ctx.lineWidth = 3;
  const cl = 26;
  const corners = [
    [ARENA.left, ARENA.top, 1, 1], [ARENA.right, ARENA.top, -1, 1],
    [ARENA.left, ARENA.bottom, 1, -1], [ARENA.right, ARENA.bottom, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * cl, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * cl);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120, 140, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(640, 396, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 396, 88, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (!p.alive) return;
  if (p.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(1.4, 1.4);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 26;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-13, 12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-13, -12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0a2a3a';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Twin-cannon side pods appear as the upgrade stacks.
  for (let g = 0; g < p.extraGuns; g += 1) {
    const side = g === 0 ? -11 : 11;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(14, side);
    ctx.lineTo(-6, side + 4);
    ctx.lineTo(-6, side - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Engine flame.
  const flame = 10 + Math.sin(state.time * 30) * 3.5;
  ctx.fillStyle = 'rgba(255, 160, 60, 0.95)';
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (p.shield) {
    // Double shield ring (v3): solid inner ring + rotating dashed outer ring.
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 3;
    ctx.shadowColor = PALETTE.shield;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.time * 30;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 43, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.magnet) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.20)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.magnetRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Dash cooldown arc.
  if (p.dashCooldown > 0) {
    ctx.strokeStyle = 'rgba(63, 242, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + (1 - p.dashCooldown / (PLAYER.dashCooldown * p.dashCdMul)) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, e, state) {
  const base = ENEMY_COLORS[e.kind];
  const color = e.flash > 0 ? '#ffffff' : base;

  // Lancer telegraph: a dashed aim line warns of the coming dash.
  if (e.kind === 'lancer' && e.mode === 'telegraph') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 94, 120, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 7]);
    ctx.shadowColor = PALETTE.lancer;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.lockAngle) * 260, e.y + Math.sin(e.lockAngle) * 260);
    ctx.stroke();
    ctx.restore();
  }

  const scale = (e.spawnAnim > 0 ? 1 - e.spawnAnim / 0.35 : 1) * (e.radius / ENEMY[e.kind].radius);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(scale, scale);
  ctx.shadowColor = base;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  if (e.kind === 'chaser') {
    ctx.rotate(e.angle + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 5);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.rotate(e.angle);
    polygon(ctx, 0, 0, 15, 4, 0);
    ctx.fill();
    ctx.fillStyle = '#1a0b00';
    polygon(ctx, 0, 0, 6, 4, 0);
    ctx.fill();
  } else if (e.kind === 'spinner') {
    ctx.rotate(e.angle);
    polygon(ctx, 0, 0, 18, 5, 0);
    ctx.stroke();
    polygon(ctx, 0, 0, 10, 5, 0.6);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.rotate(e.angle);
    polygon(ctx, 0, 0, 21, 6, 0);
    ctx.fill();
    ctx.fillStyle = '#06240f';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'mite') {
    glowCircle(ctx, 0, 0, 8, color);
  } else if (e.kind === 'lancer') {
    const heading = e.mode === 'stalk' ? Math.atan2(state.player.y - e.y, state.player.x - e.x) : e.lockAngle;
    ctx.rotate(heading);
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, 8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b0214';
    ctx.beginPath();
    ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'halo') {
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'herald') {
    ctx.rotate(e.angle);
    polygon(ctx, 0, 0, 40, 6, 0);
    ctx.stroke();
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
      ctx.lineTo(Math.cos(a + 0.18) * 50, Math.sin(a + 0.18) * 50);
      ctx.lineTo(Math.cos(a + 0.36) * 40, Math.sin(a + 0.36) * 40);
      ctx.stroke();
    }
    polygon(ctx, 0, 0, 28, 6, 0.5);
    ctx.fill();
    ctx.fillStyle = '#2b0e02';
    polygon(ctx, 0, 0, 15, 6, 0.2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'boss') {
    ctx.rotate(e.angle);
    polygon(ctx, 0, 0, 62, 6, 0);
    ctx.stroke();
    polygon(ctx, 0, 0, 46, 6, 0.5);
    ctx.fill();
    ctx.fillStyle = '#2b0214';
    polygon(ctx, 0, 0, 26, 6, 0.2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crowned elite marker (v3): gold crown, double ring, ELITE tag — readable at a glance.
  if (e.elite && e.spawnAnim <= 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = state.time * 22;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Crown: three spikes over the hull.
    ctx.fillStyle = PALETTE.gold;
    const cy = e.y - e.radius - 16;
    ctx.beginPath();
    ctx.moveTo(e.x - 11, cy + 8);
    ctx.lineTo(e.x - 11, cy - 2);
    ctx.lineTo(e.x - 5, cy + 3);
    ctx.lineTo(e.x, cy - 5);
    ctx.lineTo(e.x + 5, cy + 3);
    ctx.lineTo(e.x + 11, cy - 2);
    ctx.lineTo(e.x + 11, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ELITE', e.x, e.y + e.radius + 22);
    ctx.restore();
  }

  // HP pips for sturdy non-boss enemies; bosses get the wide top bar instead.
  if (e.kind !== 'boss' && e.kind !== 'herald' && e.maxHp >= 3 && e.spawnAnim <= 0) {
    const w = e.elite ? 48 : 36;
    const frac = Math.max(0, e.hp / e.maxHp);
    const barY = e.y - e.radius - (e.elite ? 30 : 14);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, barY, w, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(e.x - w / 2, barY, w * frac, 6);
  }
}

function drawPickup(ctx, pk) {
  const styles = {
    rapid: { color: '#ffe45e', label: 'R' },
    spread: { color: '#ff8a3d', label: 'S' },
    shield: { color: '#4dc9ff', label: 'O' },
    bomb: { color: '#ff2e88', label: 'B' },
    life: { color: '#3dff8a', label: '+' },
  };
  const st = styles[pk.kind];
  const bob = Math.sin(pk.phase) * 3;
  ctx.save();
  ctx.translate(pk.x, pk.y + bob);
  ctx.shadowColor = st.color;
  ctx.shadowBlur = 20;
  ctx.fillStyle = 'rgba(5, 8, 24, 0.92)';
  ctx.strokeStyle = st.color;
  ctx.lineWidth = 3;
  polygon(ctx, 0, 0, 18, 4, Math.PI / 4);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = st.color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.label, 0, 1);
  ctx.restore();
}

function drawBossBar(ctx, state) {
  const boss = state.enemies.find((e) => e.kind === 'boss' || e.kind === 'herald');
  if (!boss || boss.spawnAnim > 0) return;
  const name = boss.kind === 'boss' ? 'VOID WARDEN' : 'VOID HERALD';
  const color = ENEMY_COLORS[boss.kind];
  const w = 560;
  const x = 640 - w / 2;
  const y = 100;
  ctx.save();
  ctx.textAlign = 'center';
  const enraged = boss.hp < boss.maxHp * 0.35;
  ctx.fillStyle = color;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fillText(enraged ? `${name} — ENRAGED!` : name, 640, y - 6);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 2, y + 2, w + 4, 14);
  const frac = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 4, w * frac, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 10) * i, y + 4);
    ctx.lineTo(x + (w / 10) * i, y + 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, state, best) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.strokeStyle = PALETTE.gridBright;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.lineTo(VIEW.width, 84);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', 640, 14);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score).padStart(6, '0'), 640, 42);
  ctx.shadowBlur = 0;

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 44, 16);
  for (let i = 0; i < Math.min(state.lives, 8); i += 1) {
    ctx.save();
    ctx.translate(56 + i * 30, 46);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = PALETTE.player;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`BOMBS ${state.player.bombs}  [E]`, 44, 72);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', 1236, 16);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(Math.max(1, state.wave)), 1236, 46);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  const remaining = state.enemies.length + state.spawnQueue.length;
  ctx.fillText(`HOSTILES ${remaining}`, 1236, 72);

  // Combo meter with a decay bar under the score.
  if (state.combo > 1.01) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo.toFixed(2).replace(/\.?0+$/, '')}`, 640, 68);
    const frac = Math.max(0, state.comboTimer / COMBO.window);
    ctx.fillStyle = 'rgba(255,210,63,0.25)';
    ctx.fillRect(560, 79, 160, 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(560, 79, 160 * frac, 3);
  }

  // Active power-up timers.
  const p = state.player;
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  let py = 110;
  if (p.rapidTimer > 0) {
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(`RAPID ${p.rapidTimer.toFixed(0)}s`, 48, py);
    py += 20;
  }
  if (p.spreadTimer > 0) {
    ctx.fillStyle = '#ff8a3d';
    ctx.fillText(`SPREAD ${p.spreadTimer.toFixed(0)}s`, 48, py);
    py += 20;
  }
  if (p.shield) {
    ctx.fillStyle = PALETTE.shield;
    ctx.fillText('SHIELD READY', 48, py);
  }
  if (best > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`BEST ${best}`, 1236, 110);
  }

  // Run counters + kill-feed (v3) down the right edge.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`KILLS ${state.kills}`, 1236, 132);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`ELITES DOWN ${state.eliteKills}`, 1236, 152);
  ctx.font = 'bold 12px system-ui, sans-serif';
  let fy = 178;
  for (const f of state.feed) {
    ctx.globalAlpha = Math.min(1, f.life / 1.2);
    ctx.fillStyle = f.color;
    ctx.fillText(`${f.text} +${f.pts}`, 1236, fy);
    fy += 19;
  }
  ctx.globalAlpha = 1;

  // Installed upgrade chips along the bottom-left.
  if (state.upgradesTaken.length > 0) {
    const counts = new Map();
    for (const id of state.upgradesTaken) counts.set(id, (counts.get(id) ?? 0) + 1);
    let ux = 48;
    ctx.textAlign = 'center';
    for (const [id, n] of counts) {
      const up = UPGRADES.find((u) => u.id === id);
      if (!up) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(5, 8, 24, 0.88)';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.5;
      ctx.fillRect(ux, 656, 34, 30);
      ctx.strokeRect(ux, 656, 34, 30);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(up.tag, ux + 17, 672);
      if (n > 1) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText(`x${n}`, ux + 17, 682);
      }
      ctx.restore();
      ux += 42;
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('UPGRADES', 48, 648);
  }
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0) return;
  const alpha = Math.min(1, state.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  // Backing band so the banner reads over any battle density.
  ctx.fillStyle = 'rgba(4, 6, 20, 0.55)';
  ctx.fillRect(240, 272, 800, 104);
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(240, 272, 800, 104);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 26;
  ctx.fillText(state.banner, 640, 322);
  ctx.shadowBlur = 0;
  if (state.bannerSub) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.bannerSub, 640, 354);
  }
  ctx.restore();
}

function drawDraft(ctx, state) {
  if (!state.draft) return;
  ctx.fillStyle = 'rgba(3, 4, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 24;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('WAVE CLEARED', 640, 190);
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Choose one upgrade — press 1, 2, 3 or click a card', 640, 232);

  const cardW = 300;
  const cardH = 190;
  const gap = 28;
  const totalW = cardW * 3 + gap * 2;
  const startX = 640 - totalW / 2;
  const cardY = 290;
  state.draft.choices.forEach((up, i) => {
    const x = startX + i * (cardW + gap);
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 34, 0.95)';
    ctx.strokeStyle = PALETTE.player;
    ctx.lineWidth = 2;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 14;
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeRect(x, cardY, cardW, cardH);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(up.tag, x + cardW / 2, cardY + 48);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(up.name, x + cardW / 2, cardY + 92);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '16px system-ui, sans-serif';
    const words = up.desc.split(' ');
    let line = '';
    let ly = cardY + 124;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > cardW - 36) {
        ctx.fillText(line, x + cardW / 2, ly);
        ly += 22;
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) ctx.fillText(line, x + cardW / 2, ly);
    ctx.fillStyle = PALETTE.player;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`[ ${i + 1} ]`, x + cardW / 2, cardY + cardH - 22);
    ctx.restore();
  });
}

function drawTitle(ctx, state, best) {
  // Light veil only: the live battle behind the title is part of the cover (v3).
  ctx.fillStyle = 'rgba(3, 4, 16, 0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 38;
  const tg = ctx.createLinearGradient(240, 0, 1040, 0);
  tg.addColorStop(0, '#3ff2ff');
  tg.addColorStop(0.5, '#eaffff');
  tg.addColorStop(1, '#c44dff');
  ctx.fillStyle = tg;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('STARFALL VOID', 640, 190);
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('DRAFT AN UPGRADE AFTER EVERY WAVE · HUNT THE CROWNED ELITES', 640, 232);

  // Feature chips: the whole game on one row.
  const chips = ['9 HOSTILES', 'CROWNED ELITES 5x', '2 BOSSES', '6 UPGRADES', 'COMBO x8', 'DASH + NOVA BOMBS'];
  ctx.font = 'bold 14px system-ui, sans-serif';
  const widths = chips.map((c) => ctx.measureText(c).width + 26);
  const totalW = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 10;
  let cx = 640 - totalW / 2;
  chips.forEach((chip, i) => {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.85)';
    ctx.strokeStyle = i === 1 ? PALETTE.gold : PALETTE.player;
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx, 254, widths[i], 30);
    ctx.strokeRect(cx, 254, widths[i], 30);
    ctx.fillStyle = i === 1 ? PALETTE.gold : PALETTE.text;
    ctx.fillText(chip, cx + widths[i] / 2, 270);
    cx += widths[i] + 10;
  });

  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Twin-stick arena survival: clear the wave, pick 1 of 3 upgrades, chain kills for combo score.', 640, 322);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD — move · Mouse — aim · Hold mouse / Z — fire · Shift — dash · E — nova bomb · 1-3 — draft', 640, 350);

  // Enemy roster strip: real colours and names, elites crowned.
  const roster = [
    ['chaser', 'CHASER'], ['weaver', 'WEAVER'], ['spinner', 'SPINNER'], ['splitter', 'SPLITTER'],
    ['lancer', 'LANCER'], ['halo', 'HALO'], ['herald', 'HERALD'], ['boss', 'WARDEN'],
  ];
  ctx.font = 'bold 11px system-ui, sans-serif';
  roster.forEach(([kind, label], i) => {
    const rx = 290 + i * 100;
    const ry = 392;
    ctx.save();
    ctx.shadowColor = ENEMY_COLORS[kind];
    ctx.shadowBlur = 12;
    ctx.fillStyle = ENEMY_COLORS[kind];
    polygon(ctx, rx, ry, kind === 'boss' ? 17 : kind === 'herald' ? 15 : 12, kind === 'weaver' ? 4 : 6, i * 0.4);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(label, rx, ry + 28);
  });
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('♛ = CROWNED ELITE · 5x SCORE · ALWAYS DROPS A POWER-UP', 640, 442);

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 560);
  }
  if (best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, 640, 598);
  }
}

function drawGameOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 2, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.boss;
  ctx.shadowBlur = 32;
  ctx.fillStyle = PALETTE.boss;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 640, 158);
  ctx.restore();

  // Debrief panel (v3): rank, stat grid, kill breakdown, medals — all real run data.
  const px = 240;
  const py = 182;
  const pw = 800;
  const ph = 440;
  ctx.fillStyle = 'rgba(6, 8, 26, 0.92)';
  ctx.strokeStyle = PALETTE.player;
  ctx.lineWidth = 2;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);

  const rank = RANKS.find((r) => state.score >= r.min) ?? RANKS[RANKS.length - 1];
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('PILOT RANK', 640, py + 26);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(rank.title, 640, py + 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(String(state.score), 640, py + 104);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(state.score >= best && best > 0 ? '★ NEW BEST SCORE ★' : `FINAL SCORE · BEST ${best}`, 640, py + 128);

  const accuracy = state.shotsFired > 0 ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
  const survived = `${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`;
  const stats = [
    ['WAVE REACHED', String(state.wave)],
    ['WAVES CLEARED', String(state.wavesCleared)],
    ['KILLS', String(state.kills)],
    ['ELITES DOWN', String(state.eliteKills)],
    ['BEST COMBO', `x${state.bestCombo}`],
    ['SURVIVED', survived],
    ['SHOTS FIRED', String(state.shotsFired)],
    ['ACCURACY', `${accuracy}%`],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const sx = px + 110 + col * 195;
    const sy = py + 166 + row * 52;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(label, sx, sy);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(value, sx, sy + 24);
  });
  // Accuracy bar under the grid.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(px + 60, py + 258, pw - 120, 8);
  ctx.fillStyle = PALETTE.player;
  ctx.fillRect(px + 60, py + 258, ((pw - 120) * Math.min(100, accuracy)) / 100, 8);

  // Kill breakdown: top hostiles by kills, with bars.
  const breakdown = Object.entries(state.killsByKind).sort((a, b) => b[1] - a[1]).slice(0, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('KILLS BY HOSTILE', px + 60, py + 284);
  const maxKills = Math.max(1, ...breakdown.map(([, n]) => n));
  breakdown.forEach(([kind, n], i) => {
    const by = py + 296 + i * 16;
    ctx.fillStyle = ENEMY_COLORS[kind];
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(ENEMY[kind].label, px + 60, by + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px + 170, by - 3, 150, 8);
    ctx.fillStyle = ENEMY_COLORS[kind];
    ctx.fillRect(px + 170, by - 3, (150 * n) / maxKills, 8);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(n), px + 330, by + 4);
  });

  // Medals: earned shine gold, locked stay dim with their requirement.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('MEDALS', px + 430, py + 284);
  MEDALS.forEach((medal, i) => {
    const earned = medal.test(state);
    const my = py + 296 + i * 16;
    ctx.fillStyle = earned ? PALETTE.gold : 'rgba(157, 178, 216, 0.45)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`${earned ? '★' : '☆'} ${medal.name}`, px + 430, my + 4);
    ctx.fillStyle = earned ? PALETTE.text : 'rgba(157, 178, 216, 0.45)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(medal.req, px + 590, my + 4);
  });

  ctx.textAlign = 'center';
  if (state.upgradesTaken.length > 0) {
    const names = state.upgradesTaken.map((id) => (UPGRADES.find((u) => u.id === id) ?? {}).name ?? id);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const buildLine = `BUILD: ${names.join(' · ')}`;
    if (ctx.measureText(buildLine).width <= pw - 60) {
      ctx.fillText(buildLine, 640, py + ph - 22);
    } else {
      // Long builds wrap onto two centred lines inside the panel.
      const half = Math.ceil(names.length / 2);
      ctx.fillText(`BUILD: ${names.slice(0, half).join(' · ')}`, 640, py + ph - 40);
      ctx.fillText(names.slice(half).join(' · '), 640, py + ph - 20);
    }
  }
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 640, py + ph + 44);
  }
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3, 4, 16, 0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume · R to restart', 640, 376);
}

export function render(ctx, state, screen, best) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  for (const rg of state.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife) * 0.8;
    ctx.strokeStyle = rg.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = rg.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const pk of state.pickups) drawPickup(ctx, pk);
  // Player bullets as glowing streaks (v3): direction and density read instantly.
  ctx.save();
  ctx.strokeStyle = PALETTE.bullet;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (const b of state.bullets) {
    ctx.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  ctx.restore();
  for (const b of state.enemyBullets) {
    glowCircle(ctx, b.x, b.y, 5.5, PALETTE.enemyBullet);
    glowCircle(ctx, b.x, b.y, 2, '#ffffff');
  }
  for (const e of state.enemies) drawEnemy(ctx, e, state);
  drawPlayer(ctx, state);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    if (pt.shard) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - Math.cos(pt.angle) * pt.r, pt.y - Math.sin(pt.angle) * pt.r);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const pp of state.popups) {
    ctx.globalAlpha = Math.min(1, pp.life);
    if (pp.big) {
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 18;
    } else {
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
    }
    // Dark outline keeps score popups readable over bright explosions (v3).
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(5, 5, 20, 0.85)';
    ctx.strokeText(pp.text, pp.x, pp.y);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.restore();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${state.flash * 0.45})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, state, best);
  drawBossBar(ctx, state);
  drawBanner(ctx, state);
  if (screen === SCREEN.title) drawTitle(ctx, state, best);
  if (screen === SCREEN.over) drawGameOver(ctx, state, best);
  if (screen === SCREEN.pause) drawPause(ctx);
  if (screen === SCREEN.play) drawDraft(ctx, state);
}
