// NEON VOID renderer: neon vector sprites, HUD, title, pause and game-over screens.
import { ARENA, PALETTE, PLAYER, VIEW } from './config.js';

export const SCREEN = { title: 'title', play: 'play', pause: 'pause', over: 'over' };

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
  for (const star of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + star.tw));
    ctx.fillStyle = `rgba(190, 220, 255, ${0.5 * tw})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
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
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (!p.alive) return;
  if (p.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-13, 12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-13, -12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame.
  const flame = 8 + Math.sin(state.time * 30) * 3;
  ctx.fillStyle = 'rgba(255, 160, 60, 0.9)';
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.shield;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Dash cooldown arc.
  if (p.dashCooldown > 0) {
    ctx.strokeStyle = 'rgba(63, 242, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + (1 - p.dashCooldown / PLAYER.dashCooldown) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, e) {
  const colors = { chaser: PALETTE.chaser, weaver: PALETTE.weaver, spinner: PALETTE.spinner, splitter: PALETTE.splitter, mite: PALETTE.mite, boss: PALETTE.boss };
  const color = e.flash > 0 ? '#ffffff' : colors[e.kind];
  const scale = e.spawnAnim > 0 ? 1 - e.spawnAnim / 0.35 : 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(scale, scale);
  ctx.shadowColor = colors[e.kind];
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
  if ((e.kind === 'boss' || e.maxHp >= 3) && e.spawnAnim <= 0) {
    const w = e.kind === 'boss' ? 150 : 36;
    const frac = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 14, w, 6);
    ctx.fillStyle = e.kind === 'boss' ? PALETTE.boss : PALETTE.gold;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 14, w * frac, 6);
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
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(5, 8, 24, 0.9)';
  ctx.strokeStyle = st.color;
  ctx.lineWidth = 2.5;
  polygon(ctx, 0, 0, 15, 4, Math.PI / 4);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = st.color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.label, 0, 1);
  ctx.restore();
}

function drawHud(ctx, state, best) {
  // Top bar: score centre, wave right, lives left corner.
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
  ctx.fillText('SCORE', 640, 16);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score).padStart(6, '0'), 640, 46);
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

  // Combo meter under the score.
  if (state.combo > 1.01) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo.toFixed(2).replace(/\.?0+$/, '')}`, 640, 72);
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
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0) return;
  const alpha = Math.min(1, state.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 26;
  ctx.fillText(state.banner, 640, 330);
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(3, 4, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 34;
  ctx.fillStyle = PALETTE.player;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('NEON VOID', 640, 220);
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('— STARFALL ARENA —', 640, 268);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Twin-stick arena survival. Clear every wave. Chain kills for combo score.', 640, 322);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — move        Mouse — aim        Hold mouse / Z — fire', 640, 372);
  ctx.fillText('Shift / Space / Right-click — dash        E — nova bomb        P — pause', 640, 400);
  ctx.fillText('Grab power-ups: Rapid · Spread · Shield · Bomb · Extra life. Beware the VOID WARDEN every 5 waves.', 640, 428);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 500);
  }
  if (best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, 640, 552);
  }
}

function drawGameOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 2, 10, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = PALETTE.boss;
  ctx.shadowBlur = 30;
  ctx.fillStyle = PALETTE.boss;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 640, 210);
  ctx.restore();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(state.score), 640, 322);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Wave reached ${state.wave}   ·   Kills ${state.kills}   ·   Best combo x${state.bestCombo}   ·   Shots ${state.shotsFired}`, 640, 382);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(state.score >= best && best > 0 ? 'NEW BEST SCORE!' : `BEST ${best}`, 640, 424);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 640, 500);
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
  for (const pk of state.pickups) drawPickup(ctx, pk);
  for (const b of state.bullets) glowCircle(ctx, b.x, b.y, 4, PALETTE.bullet);
  for (const b of state.enemyBullets) glowCircle(ctx, b.x, b.y, 5, PALETTE.enemyBullet);
  for (const e of state.enemies) drawEnemy(ctx, e);
  drawPlayer(ctx, state);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const pp of state.popups) {
    ctx.globalAlpha = Math.min(1, pp.life);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${state.flash * 0.45})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, state, best);
  drawBanner(ctx, state);
  if (screen === SCREEN.title) drawTitle(ctx, state, best);
  if (screen === SCREEN.over) drawGameOver(ctx, state, best);
  if (screen === SCREEN.pause) drawPause(ctx);
}
