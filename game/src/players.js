// Golden Boot Shootout — the footballers: big readable painted figures in
// team kits, running legs, a sprint stamina bar, and the goalkeeper's dive.
// One job: build and draw players (match figures and big penalty figures).

import { clamp } from './config.js';

export function makePlayer(team, spot, index) {
  return {
    team, spot, index, role: spot.role,
    x: 0, y: 0, vx: 0, vy: 0, face: team.id === 'gold' ? 1 : -1,
    speed: spot.role === 'keeper' ? 3.1 : spot.role === 'wing' || spot.role === 'striker' ? 3.6 : 3.25,
    stamina: 1, runPhase: Math.random() * 6.28, hasBall: false, cool: 0,
    skin: team.skin[index % team.skin.length], dive: 0, diveDir: 0,
  };
}

export function movePlayer(p, tx, ty, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  const tired = 0.62 + 0.38 * p.stamina;
  const sp = p.speed * tired * (sprint ? 1.45 : 1);
  if (sprint && d > 4) p.stamina = clamp(p.stamina - dt * 0.22, 0.25, 1);
  else p.stamina = clamp(p.stamina + dt * 0.07, 0, 1);
  if (d > 3) {
    p.vx = (dx / d) * sp; p.vy = (dy / d) * sp;
    p.x += p.vx * dt * 60 * 0.055; p.y += p.vy * dt * 60 * 0.055;
    p.face = dx >= 0 ? 1 : -1;
    p.runPhase += dt * (sprint ? 15 : 10.5);
  } else { p.vx = 0; p.vy = 0; }
  if (p.cool > 0) p.cool -= dt;
}

export function drawPlayer(ctx, p, selected) {
  const bob = Math.abs(Math.sin(p.runPhase)) * (p.vx || p.vy ? 3 : 0.8);
  const x = p.x, y = p.y - bob;
  // Soft shadow, selection ring for the player you control.
  ctx.fillStyle = 'rgba(10,40,14,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 17, 5.5, 0, 0, 6.29); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 22, 8, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - 52 - bob * 0.4); ctx.lineTo(p.x + 7, p.y - 52 - bob * 0.4); ctx.lineTo(p.x, p.y - 42 - bob * 0.4); ctx.fill();
  }
  const legSwing = Math.sin(p.runPhase) * (p.vx || p.vy ? 8 : 2);
  ctx.strokeStyle = p.team.shorts; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 3, y + 2); ctx.lineTo(x - 3 + legSwing * p.face * 0.4, y + 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 2); ctx.lineTo(x + 4 - legSwing * p.face * 0.4, y + 15); ctx.stroke();
  // Kit body with a darker painted shade and a chest stripe.
  ctx.fillStyle = p.team.kit;
  roundRect(ctx, x - 11, y - 22, 22, 26, 7); ctx.fill();
  ctx.fillStyle = p.team.kitDark; ctx.fillRect(x - 11, y - 8, 22, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 10px Arial'; ctx.textAlign = 'center';
  ctx.fillText(String(p.index + 2), x, y - 11);
  // Arms and head.
  ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 10, y - 18); ctx.lineTo(x - 15, y - 6 + legSwing * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, y - 18); ctx.lineTo(x + 15, y - 6 - legSwing * 0.4); ctx.stroke();
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(x, y - 30, 8.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#241708'; ctx.beginPath(); ctx.arc(x, y - 34, 8.2, 3.4, 6.1); ctx.fill();
  // Stamina bar under the controlled player and the strikers.
  if (selected || p.role === 'striker') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 14, y + 22, 28, 4);
    ctx.fillStyle = p.stamina > 0.35 ? '#8be26a' : '#e25555';
    ctx.fillRect(x - 14, y + 22, 28 * p.stamina, 4);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A big penalty-scene footballer (striker or keeper), drawn facing the goal.
export function drawBigFigure(ctx, x, y, scale, kit, opts = {}) {
  const s = scale;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (opts.face || 1), s);
  ctx.fillStyle = 'rgba(8,30,12,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 6, 30, 7, 0, 0, 6.29); ctx.fill();
  const kick = opts.kick || 0;           // 0..1 leg swing
  const dive = opts.dive || 0;           // -1..1 keeper dive tilt handled by caller rotate
  ctx.strokeStyle = '#191919'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(-10 - kick * 6, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -34); ctx.lineTo(10 + kick * 30, -8 - kick * 22); ctx.stroke();
  ctx.fillStyle = kit.kit;
  roundRect(ctx, -17, -78, 34, 48, 10); ctx.fill();
  ctx.fillStyle = kit.kitDark; ctx.fillRect(-17, -52, 34, 8);
  ctx.strokeStyle = opts.skin || '#8a5a33'; ctx.lineWidth = 8;
  const reach = opts.reach || 0;
  ctx.beginPath(); ctx.moveTo(-16, -70); ctx.lineTo(-30 - reach * 16, -58 + reach * 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -70); ctx.lineTo(30 + reach * 16, -58 + reach * 10); ctx.stroke();
  if (opts.gloves) {
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath(); ctx.arc(-32 - reach * 16, -57 + reach * 10, 8, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(32 + reach * 16, -57 + reach * 10, 8, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = opts.skin || '#8a5a33'; ctx.beginPath(); ctx.arc(0, -92, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#241708'; ctx.beginPath(); ctx.arc(0, -98, 12.6, 3.4, 6.1); ctx.fill();
  ctx.restore();
}
