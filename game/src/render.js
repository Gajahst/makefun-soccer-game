// Golden Boot Shootout — everything drawn over the play: the scoreboard
// with its clock, shootout round pips, power meter, banners, confetti and
// the trophy screen. One job: HUD and celebration drawing.

import { PAINT, TEAM_GOLD, TEAM_AZURE } from './config.js';
import { roundRect } from './players.js';

export function fmtClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, gold, azure, clockText, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,17,36,0.90)';
  roundRect(ctx, 330, 30, 620, 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(246,180,28,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAM_GOLD.kit; ctx.font = '800 25px Arial';
  ctx.fillText('GOLD', 428, 70);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 31px Arial';
  ctx.fillText(`${gold} – ${azure}`, 565, 71);
  ctx.fillStyle = '#6db3ff';
  ctx.font = '800 25px Arial'; ctx.fillText('AZURE', 702, 70);
  ctx.strokeStyle = 'rgba(255,246,221,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(782, 40); ctx.lineTo(782, 82); ctx.stroke();
  ctx.fillStyle = PAINT.cream;
  ctx.font = clockText.length > 7 ? '700 17px Arial' : '800 23px Arial';
  ctx.fillText(clockText.length > 7 ? clockText : `⏱ ${clockText}`, 866, 69);
  if (label) {
    ctx.fillStyle = 'rgba(10,17,36,0.78)';
    const w = ctx.measureText(label).width + 30;
    ctx.font = '600 13px Arial';
    const lw = ctx.measureText(label).width + 30;
    roundRect(ctx, 640 - lw / 2, 98, lw, 24, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,221,0.92)';
    ctx.fillText(label, 640, 114);
  }
  ctx.restore();
}

export function drawShootoutPips(ctx, kicks) {
  // kicks: [{team:'gold'|'azure', result:'goal'|'miss'|'next'|''}]
  ctx.save();
  ctx.fillStyle = 'rgba(10,17,36,0.85)';
  roundRect(ctx, 415, 104, 450, 40, 10); ctx.fill();
  ctx.font = '700 14px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = TEAM_GOLD.kit; ctx.fillText('GOLD', 432, 130);
  ctx.fillStyle = '#6db3ff'; ctx.fillText('AZURE', 700, 130);
  kicks.forEach((k, i) => {
    const baseX = k.team === 'gold' ? 505 : 773;
    const idx = kicks.slice(0, i).filter((o) => o.team === k.team).length;
    const x = baseX + idx * 26, y = 124;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.29);
    if (k.result === 'goal') { ctx.fillStyle = '#57d95e'; ctx.fill(); }
    else if (k.result === 'miss') { ctx.fillStyle = '#e25555'; ctx.fill(); }
    else if (k.result === 'next') { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke(); }
    if (k.result === 'miss') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
      ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke();
    }
  });
  ctx.restore();
}

export function drawPowerMeter(ctx, power, curve) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,17,36,0.85)';
  roundRect(ctx, 70, 596, 300, 58, 10); ctx.fill();
  ctx.fillStyle = PAINT.cream; ctx.font = '700 15px Arial'; ctx.textAlign = 'left';
  ctx.fillText('POWER', 88, 620);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(88, 628, 264, 13);
  const grad = ctx.createLinearGradient(88, 0, 352, 0);
  grad.addColorStop(0, '#57d95e'); grad.addColorStop(0.7, '#f6b41c'); grad.addColorStop(1, '#e25555');
  ctx.fillStyle = grad; ctx.fillRect(88, 628, 264 * Math.min(1, power), 13);
  ctx.fillStyle = PAINT.cream; ctx.font = '600 13px Arial';
  ctx.fillText(curve < -0.15 ? 'CURVE ◀ LEFT' : curve > 0.15 ? 'CURVE RIGHT ▶' : 'STRAIGHT', 250, 620);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, colour = '#f6b41c', scale = 1) {
  ctx.save();
  ctx.translate(640, 300); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(10,17,36,0.82)';
  roundRect(ctx, -330, -62, 660, 124, 18); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = colour; ctx.textAlign = 'center';
  const fit = Math.min(62, 600 / (0.60 * Math.max(1, text.length)));
  ctx.font = `900 ${fit}px Arial`;
  ctx.fillText(text, 0, 16);
  if (sub) { ctx.fillStyle = '#fff6dd'; ctx.font = '600 21px Arial'; ctx.fillText(sub, 0, 48); }
  ctx.restore();
}

export function makeConfetti(n = 160) {
  const colours = ['#f6b41c', '#57d95e', '#6db3ff', '#ff82b9', '#fff6dd', '#e25555'];
  const out = [];
  let s = 424242;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < n; i++) out.push({ x: rnd() * 1280, y: rnd() * 720 - 200, w: 6 + rnd() * 7, h: 9 + rnd() * 8, c: colours[(rnd() * colours.length) | 0], vy: 60 + rnd() * 130, vx: -25 + rnd() * 50, rot: rnd() * 6.28, vr: -3 + rnd() * 6 });
  return out;
}

export function drawConfetti(ctx, pieces, dt) {
  for (const p of pieces) {
    p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt;
    if (p.y > 730) { p.y = -12; p.x = Math.random() * 1280; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}

export function drawTrophy(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const gold = ctx.createLinearGradient(-40, -90, 40, 60);
  gold.addColorStop(0, '#ffe98a'); gold.addColorStop(0.5, '#f6b41c'); gold.addColorStop(1, '#b97e06');
  ctx.fillStyle = gold;
  ctx.beginPath(); // cup bowl
  ctx.moveTo(-42, -88); ctx.lineTo(42, -88); ctx.lineTo(34, -28);
  ctx.quadraticCurveTo(30, 2, 0, 4); ctx.quadraticCurveTo(-30, 2, -34, -28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-52, -62, 20, 1.4, 4.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(52, -62, 20, -1.0, 1.8); ctx.stroke();
  ctx.fillStyle = gold; ctx.fillRect(-7, 2, 14, 26);
  ctx.fillRect(-30, 28, 60, 10); ctx.fillRect(-38, 38, 76, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-14, -58, 9, 20, 0.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a5200'; ctx.font = '900 21px Arial'; ctx.textAlign = 'center';
  ctx.fillText('★', 0, -38);
  ctx.restore();
}
