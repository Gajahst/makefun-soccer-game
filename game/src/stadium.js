// Golden Boot Shootout — the painted stadium: stands, crowd, floodlights,
// lush striped pitch with every marking, and both goals with nets.
// One job: draw the world the match is played in (never the players).

import { PITCH, PAINT, GOAL_H, VIEW_W } from './config.js';

// A fixed crowd: thousands of painted dots, seeded so every frame agrees.
const crowd = [];
{
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const colours = ['#e8c07a', '#c94f4f', '#4f7fc9', '#efe9dc', '#7ac98a', '#8a5aa0', '#e07ab0', '#d9d9d9'];
  for (let i = 0; i < 2600; i++) {
    crowd.push({ x: rnd() * VIEW_W, y: 6 + rnd() * 96, r: 1.6 + rnd() * 1.9, c: colours[(rnd() * colours.length) | 0], p: rnd() * 6.28 });
  }
}

export function drawStands(ctx, t, excitement) {
  const sky = ctx.createLinearGradient(0, 0, 0, 130);
  sky.addColorStop(0, '#0a142e'); sky.addColorStop(1, PAINT.stand);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, 132);
  // Roof band and banner.
  ctx.fillStyle = PAINT.standDark; ctx.fillRect(0, 0, VIEW_W, 26);
  ctx.fillStyle = '#f6b41c'; ctx.fillRect(0, 26, VIEW_W, 4);
  ctx.fillStyle = PAINT.cream;
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★  GOLDEN BOOT  CUP FINAL  ★', VIEW_W / 2, 19);
  // The crowd, bouncing harder when excitement is high.
  for (const fan of crowd) {
    const bounce = Math.sin(t * (2 + excitement * 5) + fan.p) * (1 + excitement * 3.2);
    ctx.fillStyle = fan.c;
    ctx.beginPath(); ctx.arc(fan.x, fan.y + 26 + bounce, fan.r, 0, 6.29); ctx.fill();
  }
  // Floodlight glows from four pylons.
  for (const fx of [70, 430, 850, 1210]) {
    const g = ctx.createRadialGradient(fx, 108, 4, fx, 108, 130);
    g.addColorStop(0, 'rgba(255,246,200,0.55)'); g.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = g; ctx.fillRect(fx - 130, 0, 260, 240);
    ctx.fillStyle = '#fff8d8';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(fx - 15 + (i % 3) * 15, 100 + ((i / 3) | 0) * 11, 4.4, 0, 6.29); ctx.fill(); }
  }
}

export function drawPitch(ctx) {
  // Apron, then alternating mowing stripes.
  ctx.fillStyle = PAINT.pitchEdge; ctx.fillRect(0, 106, VIEW_W, 614);
  const stripes = 14, sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? PAINT.pitchA : PAINT.pitchB;
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
  // Painted speckle so the grass feels hand-made, not flat.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  let s = 987654;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 500; i++) ctx.fillRect(PITCH.x + rnd() * PITCH.w, PITCH.y + rnd() * PITCH.h, 3, 1.6);
  ctx.strokeStyle = 'rgba(20,60,25,0.35)'; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x - 8, PITCH.y - 8, PITCH.w + 16, PITCH.h + 16);

  // Markings: boundary, halfway line, centre circle and spot.
  ctx.strokeStyle = PAINT.line; ctx.fillStyle = PAINT.line; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
  ctx.beginPath(); ctx.moveTo(cx, PITCH.y); ctx.lineTo(cx, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 74, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 6.29); ctx.fill();
  // Both penalty boxes, six-yard boxes, penalty spots and corner arcs.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const into = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + into * 150), cy - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + into * 58), cy - 74, 58, 148);
    ctx.beginPath(); ctx.arc(gx + into * 104, cy, 5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + into * 104, cy, 58, side === 0 ? -0.9 : 2.24, side === 0 ? 0.9 : 4.04); ctx.stroke();
    for (const cornerY of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath(); ctx.arc(gx, cornerY, 16, 0, 6.29); ctx.stroke();
    }
  }
}

export function drawGoal(ctx, side) {
  // side 0 = left goal, 1 = right goal. Post, crossbar and a soft net.
  const cy = PITCH.y + PITCH.h / 2;
  const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const out = side === 0 ? -1 : 1;
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.fillRect(Math.min(gx, gx + out * 20), cy - GOAL_H / 2, 20, GOAL_H);
  ctx.strokeStyle = 'rgba(230,240,250,0.55)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = cy - GOAL_H / 2 + (GOAL_H / 5) * i;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + out * 20, y + 5); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx, cy - GOAL_H / 2); ctx.lineTo(gx, cy + GOAL_H / 2); ctx.stroke();
}

export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 360, 320, 640, 360, 820);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,8,20,0.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
}
