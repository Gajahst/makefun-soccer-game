// Golden Boot Shootout — the ball: dribbling, a pass that travels, a shot
// that rises (height, shadow and spin), curve, and the painted ball itself.
// One job: ball physics and ball drawing.

import { clamp, PITCH } from './config.js';

export function makeBall() {
  return { x: 640, y: 388, vx: 0, vy: 0, z: 0, vz: 0, curve: 0, owner: null, spin: 0, loose: 0 };
}

export function kickBall(ball, dx, dy, power, lift = 0, curve = 0) {
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power; ball.vy = (dy / d) * power;
  ball.vz = lift; ball.curve = curve; ball.owner = null; ball.loose = 0.25;
}

export function passBall(ball, from, to, speed = 7.2) {
  // A pass that travels: it leads the receiver a touch and stays on the deck.
  kickBall(ball, to.x - from.x, to.y - from.y, speed, 0, 0);
  ball.passTarget = to;
}

export function updateBall(ball, dt) {
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.face * 15; ball.y = o.y + 12;
    ball.vx = 0; ball.vy = 0; ball.z = 0;
    ball.spin += dt * 4;
    return;
  }
  if (ball.loose > 0) ball.loose -= dt;
  ball.vx += ball.curve * dt * 9;               // curve bends the flight
  ball.x += ball.vx * dt * 60 * 0.16;
  ball.y += ball.vy * dt * 60 * 0.16;
  ball.z += ball.vz * dt * 60 * 0.16;
  if (ball.z > 0) ball.vz -= dt * 26; else { ball.z = 0; ball.vz = 0; }
  const fr = ball.z > 2 ? 0.995 : 0.965;        // shots fly, ground balls roll out
  ball.vx *= fr; ball.vy *= fr;
  ball.spin += (Math.abs(ball.vx) + Math.abs(ball.vy)) * dt * 1.4;
  // Pitch walls above and below (the goal lines are the match's business).
  if (ball.y < PITCH.y + 10) { ball.y = PITCH.y + 10; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > PITCH.y + PITCH.h - 10) { ball.y = PITCH.y + PITCH.h - 10; ball.vy = -Math.abs(ball.vy) * 0.6; }
  ball.x = clamp(ball.x, PITCH.x - 26, PITCH.x + PITCH.w + 26);
}

export function drawBall(ctx, ball) {
  const r = 10 + ball.z * 0.12;
  ctx.fillStyle = 'rgba(10,40,14,0.35)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 8, 11 - ball.z * 0.05, 4, 0, 0, 6.29); ctx.fill();
  const y = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#20242c'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#20242c';
  const a = ball.spin;
  for (let i = 0; i < 5; i++) {
    const px = ball.x + Math.cos(a + i * 1.256) * r * 0.58;
    const py = y + Math.sin(a + i * 1.256) * r * 0.58;
    ctx.beginPath(); ctx.arc(px, py, r * 0.24, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, y, r * 0.3, 0, 6.29); ctx.fill();
}
