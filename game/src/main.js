// Golden Boot Shootout — the boot and the stage: title screen, the cup
// final match, the penalty shootout scenes, the trophy screen, and the
// staged ?shot= scenes the screenshots are taken from.
// One job: wire the engines together and draw each mode.

import { VIEW_W, VIEW_H, PITCH, CENTRE, TEAM_GOLD, TEAM_AZURE, PAINT, clamp } from './config.js';
import { drawStands, drawPitch, drawGoal, drawVignette } from './stadium.js';
import { drawPlayer, drawBigFigure } from './players.js';
import { drawBall } from './ball.js';
import { makeMatch, updateMatch } from './match.js';
import { PEN, makeShootout, startPlayerShot, startAiShot, startPlayerSave, updateShootout, flightBallPos, shootoutScore, pipsFor } from './penalties.js';
import { drawScoreboard, drawShootoutPips, drawPowerMeter, drawBanner, makeConfetti, drawConfetti, drawTrophy, fmtClock } from './render.js';
import { makeInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);

let mode = 'title';
let match = makeMatch();
let shoot = makeShootout();
let confetti = makeConfetti(0);
let finalLine = '';
let time = 0, last = performance.now();
let stagedAim = null;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// ---------- mode changes ----------
function toTrophy(winner, line) {
  mode = 'trophy'; finalLine = line;
  confetti = makeConfetti(170);
  sfx.roar();
}
function startMatch() { ensureAudio(); match = makeMatch(); mode = 'match'; sfx.whistle(1); }
function startShootout() { ensureAudio(); shoot = makeShootout(); mode = 'shootout'; }

// ---------- title ----------
const BTNS = [
  { id: 'match', x: 390, y: 470, w: 500, h: 62, label: '▶  PLAY THE CUP FINAL' },
  { id: 'pens', x: 390, y: 548, w: 500, h: 62, label: '⚽  STRAIGHT TO PENALTIES' },
];
function drawTitle(dt) {
  drawStands(ctx, time, 0.25); drawPitch(ctx); drawGoal(ctx, 0); drawGoal(ctx, 1);
  for (const p of match.players) drawPlayer(ctx, p, false);
  drawBall(ctx, match.ball);
  ctx.fillStyle = 'rgba(8,13,28,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAINT.gold; ctx.font = '900 84px Georgia, serif';
  ctx.fillText('GOLDEN BOOT', 640, 218);
  ctx.fillStyle = '#fff6dd'; ctx.font = '900 64px Georgia, serif';
  ctx.fillText('SHOOTOUT', 640, 292);
  ctx.font = '600 23px Arial'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('You are the striker in the cup final. Win the match — or settle it from the spot.', 640, 342);
  ctx.font = '600 19px Arial'; ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.fillText('Move WASD · Pass J · Shoot K · Sprint Shift · Press J to tackle', 640, 382);
  ctx.fillText('Penalties: drag to aim, release to shoot — then dive to save theirs.', 640, 412);
  for (const b of BTNS) {
    const hover = input.mouse.x > b.x && input.mouse.x < b.x + b.w && input.mouse.y > b.y && input.mouse.y < b.y + b.h;
    ctx.fillStyle = hover ? '#ffd34d' : PAINT.gold;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill();
    ctx.fillStyle = '#14213d'; ctx.font = '800 25px Arial';
    ctx.fillText(b.label, 640, b.y + 40);
  }
  drawVignette(ctx);
}

// ---------- match ----------
function drawMatch(dt) {
  const controlled = match.players.find((p) => p._controlled);
  drawStands(ctx, time, match.excitement);
  drawPitch(ctx); drawGoal(ctx, 0); drawGoal(ctx, 1);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === controlled);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match.score.gold, match.score.azure, fmtClock(match.clock), 'CUP FINAL · 1ST TO THE TROPHY');
  ctx.fillStyle = 'rgba(255,246,221,0.9)'; ctx.font = '600 15px Arial'; ctx.textAlign = 'left';
  ctx.fillText('WASD move · J pass / tackle · K shoot · Shift sprint', 66, 692);
  if (match.bannerT > 0) drawBanner(ctx, match.banner, `GOLD ${match.score.gold} – ${match.score.azure} AZURE`, '#f6b41c', 1);
  drawVignette(ctx);
}

// ---------- penalty scenes ----------
function drawPenaltyGoal() {
  const g = PEN.goal;
  // Net box behind the frame.
  ctx.fillStyle = 'rgba(235,245,255,0.28)'; ctx.fillRect(g.x - 14, g.y - 14, g.w + 28, g.h + 28);
  ctx.strokeStyle = 'rgba(230,240,250,0.5)'; ctx.lineWidth = 1;
  for (let x = g.x; x <= g.x + g.w; x += 30) { ctx.beginPath(); ctx.moveTo(x, g.y); ctx.lineTo(x - 8, g.y + g.h); ctx.stroke(); }
  for (let y = g.y; y <= g.y + g.h; y += 27) { ctx.beginPath(); ctx.moveTo(g.x, y); ctx.lineTo(g.x + g.w, y); ctx.stroke(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.strokeRect(g.x, g.y, g.w, g.h);
}

function drawPenaltyScene(dt) {
  drawStands(ctx, time, shoot.phase === 'result' && shoot.resultText.includes('GOAL') ? 0.9 : 0.3);
  // Perspective grass.
  const grad = ctx.createLinearGradient(0, 330, 0, 720);
  grad.addColorStop(0, '#35913d'); grad.addColorStop(1, '#46a84e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(210, 330); ctx.lineTo(1070, 330); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(120, 720); ctx.lineTo(330, 380); ctx.lineTo(950, 380); ctx.lineTo(1160, 720); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 640, 210, 42, 0, 0, 6.29); ctx.stroke();
  drawPenaltyGoal();

  const playerShooting = shoot.turn === 'gold';
  const keeperKit = playerShooting ? TEAM_AZURE : TEAM_GOLD;
  const fpos = shoot.phase === 'flight' || shoot.phase === 'result' ? flightBallPos(shoot) : { ...PEN.ball, scale: 1 };

  // Keeper (big, animated dive).
  ctx.save();
  ctx.translate(shoot.keeperX, shoot.keeperY + 58);
  ctx.rotate(clamp(shoot.keeperDive, -1, 1) * 0.85);
  ctx.translate(-shoot.keeperX, -(shoot.keeperY + 58));
  drawBigFigure(ctx, shoot.keeperX, shoot.keeperY + 58, 1.55, keeperKit, { gloves: true, reach: Math.abs(shoot.keeperDive), skin: '#c98d5a' });
  ctx.restore();

  // Striker at the ball.
  const strikerKit = playerShooting ? TEAM_GOLD : TEAM_AZURE;
  const kicking = shoot.phase === 'flight' && shoot.flight && shoot.flight.t < 0.3;
  drawBigFigure(ctx, PEN.striker.x, PEN.striker.y, 1.25, strikerKit, { kick: kicking ? 1 : 0.25, skin: '#8a5a33' });

  // Ball (with net ripple when it lands in the goal).
  if (shoot.phase === 'result' && shoot.resultText === 'GOAL!') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fpos.x, fpos.y, 26 + Math.sin(time * 9) * 4, 0, 6.29); ctx.stroke();
  }
  const fakeBall = { x: fpos.x, y: fpos.y, z: 0, spin: time * 6 };
  ctx.save(); ctx.translate(fpos.x, fpos.y); ctx.scale(fpos.scale, fpos.scale); ctx.translate(-fpos.x, -fpos.y);
  drawBall(ctx, fakeBall); ctx.restore();

  // Scoreboard + pips + message.
  const sc = shootoutScore(shoot);
  drawScoreboard(ctx, sc.gold, sc.azure, shoot.sudden ? 'SUDDEN DEATH' : `ROUND ${Math.min(5, shoot.kicks.filter((k) => k.team === 'gold').length + 1)} / 5`, '');
  drawShootoutPips(ctx, pipsFor(shoot));
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff6dd'; ctx.font = '700 21px Arial';
  ctx.fillText(shoot.phase === 'result' ? '' : shoot.message, 640, 690);

  // Aiming: dashed guide, target ring and power meter while dragging.
  const aim = stagedAim || currentDragAim();
  if (shoot.phase === 'aim' && playerShooting && aim) {
    ctx.save();
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4; ctx.setLineDash([13, 10]);
    ctx.beginPath(); ctx.moveTo(PEN.ball.x, PEN.ball.y); ctx.quadraticCurveTo((PEN.ball.x + aim.x) / 2 + aim.curve * 60, (PEN.ball.y + aim.y) / 2, aim.x, aim.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(aim.x, aim.y, 24, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(aim.x, aim.y, 5, 0, 6.29); ctx.fillStyle = '#ff5252'; ctx.fill();
    ctx.restore();
    drawPowerMeter(ctx, aim.power, aim.curve);
  }
  if (shoot.phase === 'aim' && !playerShooting) {
    ctx.fillStyle = 'rgba(255,246,221,0.95)'; ctx.font = '700 19px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Your keeper follows the mouse — CLICK to dive!', 640, 668);
  }
  if (shoot.phase === 'result') {
    const good = shoot.resultText === 'GOAL!' || shoot.resultText === 'YOU SAVED IT!';
    drawBanner(ctx, shoot.resultText, `GOLD ${sc.gold} – ${sc.azure} AZURE`, good ? '#57d95e' : '#ff7b7b', 0.92);
  }
  drawVignette(ctx);
}

function currentDragAim() {
  const m = input.mouse;
  if (!m.down || !m.dragNow || shoot.turn !== 'gold') return null;
  const g = PEN.goal;
  const x = clamp(m.dragNow.x, g.x - 30, g.x + g.w + 30);
  const y = clamp(m.dragNow.y, g.y - 20, g.y + g.h + 20);
  const power = clamp(Math.hypot(m.dragNow.x - m.dragStart.x, m.dragNow.y - m.dragStart.y) / 300 + 0.3, 0.25, 1);
  return { x, y, power, curve: clamp((x - 640) / 320, -1, 1) * 0.7 };
}

// ---------- trophy ----------
function drawTrophyScene(dt) {
  drawStands(ctx, time, 1);
  const grad = ctx.createLinearGradient(0, 300, 0, 720);
  grad.addColorStop(0, '#35913d'); grad.addColorStop(1, '#46a84e');
  ctx.fillStyle = grad; ctx.fillRect(0, 300, 1280, 420);
  ctx.fillStyle = 'rgba(10,17,36,0.88)';
  ctx.beginPath(); ctx.roundRect(290, 128, 700, 118, 16); ctx.fill();
  ctx.strokeStyle = PAINT.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = PAINT.gold; ctx.font = '900 44px Georgia, serif';
  ctx.fillText('🏆  FULL TIME  🏆', 640, 178);
  ctx.fillStyle = '#fff6dd';
  let fs = 27; ctx.font = `700 ${fs}px Arial`;
  while (ctx.measureText(finalLine).width > 660 && fs > 15) { fs -= 2; ctx.font = `700 ${fs}px Arial`; }
  ctx.fillText(finalLine, 640, 222);
  // Podium and the cup.
  ctx.fillStyle = '#26355e'; ctx.fillRect(440, 520, 400, 60);
  ctx.fillStyle = '#31487c'; ctx.fillRect(490, 478, 300, 44);
  drawTrophy(ctx, 640, 452, 1.5);
  // The winning team celebrating either side of the cup.
  const bounce = Math.abs(Math.sin(time * 5)) * 14;
  drawBigFigure(ctx, 452, 560 - bounce, 1.3, TEAM_GOLD, { reach: 1, skin: '#8a5a33' });
  drawBigFigure(ctx, 828, 560 - bounce * 0.7, 1.3, TEAM_GOLD, { reach: 1, skin: '#c98d5a' });
  drawBigFigure(ctx, 560, 586 - bounce * 0.5, 1.05, TEAM_GOLD, { reach: 0.6, skin: '#6e4423' });
  drawBigFigure(ctx, 724, 586 - bounce * 0.9, 1.05, TEAM_GOLD, { reach: 0.6, skin: '#e0aa72' });
  ctx.fillStyle = '#fff6dd'; ctx.font = '800 30px Arial';
  ctx.fillText('GOLDEN BOOT WINNERS!', 640, 636);
  ctx.font = '600 19px Arial';
  ctx.fillText('Click anywhere — or press Enter — to play again', 640, 672);
  drawConfetti(ctx, confetti, dt);
  drawVignette(ctx);
}

// ---------- updates ----------
function update(dt) {
  const click = input.takeClick();
  if (mode === 'title') {
    if (click) for (const b of BTNS) {
      if (click.end && click.end.x > b.x && click.end.x < b.x + b.w && click.end.y > b.y && click.end.y < b.y + b.h) {
        if (b.id === 'match') startMatch(); else startShootout();
      }
    }
    if (input.pressed('Enter')) startMatch();
    if (input.pressed('KeyP')) startShootout();
  } else if (mode === 'match') {
    const before = match.ball.owner;
    const controlled = updateMatch(match, input, dt);
    // Mark the controlled player for the ring (nearest gold outfield player).
    let best = null, bd = 1e9;
    for (const p of match.gold) { if (p.role === 'keeper') continue; const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y); if (d < bd) { bd = d; best = p; } }
    for (const p of match.players) p._controlled = p === best;
    if (match.over) {
      if (match.winner) toTrophy(match.winner, `GOLD ${match.score.gold} – ${match.score.azure} AZURE · THE CUP GOES TO ${match.winner.full.toUpperCase()}`);
      else { startShootout(); shoot.message = 'Level at full time — penalties decide the cup! Your penalty first.'; }
    }
  } else if (mode === 'shootout') {
    if (shoot.phase === 'aim' && shoot.turn === 'gold' && click && click.start) {
      const aim = { x: clamp(click.end.x, PEN.goal.x - 30, PEN.goal.x + PEN.goal.w + 30), y: clamp(click.end.y, PEN.goal.y - 20, PEN.goal.y + PEN.goal.h + 20), power: clamp(Math.hypot(click.end.x - click.start.x, click.end.y - click.start.y) / 300 + 0.35, 0.3, 1), curve: clamp((click.end.x - 640) / 320, -1, 1) * 0.7 };
      if (Math.hypot(click.end.x - click.start.x, click.end.y - click.start.y) > 24) startPlayerShot(shoot, aim);
    }
    if (shoot.phase === 'aim' && shoot.turn === 'azure') {
      shoot.keeperX = clamp(input.mouse.x, PEN.goal.x + 20, PEN.goal.x + PEN.goal.w - 20);
      shoot.keeperY = PEN.keeper.y + clamp((input.mouse.y - PEN.keeper.y) * 0.25, -30, 50);
      shoot.keeperDive = (shoot.keeperX - 640) / 300;
      if (click) startPlayerSave(shoot, input.mouse.x);
      if (input.pressed('ArrowLeft')) startPlayerSave(shoot, PEN.goal.x + 90);
      if (input.pressed('ArrowRight')) startPlayerSave(shoot, PEN.goal.x + PEN.goal.w - 90);
    }
    updateShootout(shoot, dt);
    if (shoot.phase === 'done' && shoot.winner) {
      const sc = shootoutScore(shoot);
      toTrophy(shoot.winner, `PENALTIES: GOLD ${sc.gold} – ${sc.azure} AZURE · THE CUP GOES TO ${shoot.winner.full.toUpperCase()}`);
    }
  } else if (mode === 'trophy') {
    if (click || input.pressed('Enter')) { mode = 'title'; match = makeMatch(); }
  }
}

// ---------- staged screenshot scenes ----------
function stage(name) {
  if (name === 'match') {
    mode = 'match';
    match.score.gold = 2; match.score.azure = 1; match.clock = 67;
    match.banner = 'GOAL!  GOLD SCORES'; match.bannerT = 99; match.excitement = 1;
    const pos = [[300, 300], [430, 480], [560, 340], [700, 470], [820, 300], [950, 430], [1080, 350], [640, 250], [500, 580], [760, 580], [180, 388], [1100, 388]];
    match.players.forEach((p, i) => { if (pos[i]) { p.x = pos[i][0]; p.y = pos[i][1]; } p._controlled = i === 4; });
    match.ball.x = PITCH.x + PITCH.w + 12; match.ball.y = CENTRE.y; match.ball.owner = null;
  } else if (name === 'aim') {
    mode = 'shootout';
    shoot.kicks = [{ team: 'gold', result: 'goal' }, { team: 'azure', result: 'miss' }, { team: 'gold', result: 'goal' }, { team: 'azure', result: 'goal' }];
    shoot.turn = 'gold';
    stagedAim = { x: 880, y: 196, power: 0.82, curve: 0.5 };
    shoot.message = 'Your penalty — drag back from the ball and release to shoot!';
  } else if (name === 'save') {
    mode = 'shootout';
    shoot.kicks = [{ team: 'gold', result: 'goal' }, { team: 'azure', result: 'goal' }, { team: 'gold', result: 'miss' }];
    shoot.turn = 'azure'; shoot.phase = 'flight';
    shoot.resultText = '';
    shoot.keeperX = 806; shoot.keeperY = 322; shoot.keeperDive = 0.8;
    shoot.flight = { t: 0.56, dur: 0.62, from: { ...PEN.ball }, aim: { x: 838, y: 252, power: 0.8, curve: 0 }, keeperFrom: { x: 640, y: 352 }, keeperTo: { x: 806, y: 292 }, playerShooting: false, curve: 0 };
    shoot.message = 'YOU ARE THE KEEPER — DIVING TO SAVE IT!';
  } else if (name === 'trophy') {
    toTrophy(TEAM_GOLD, 'PENALTIES: GOLD 4 – 2 AZURE · THE CUP GOES TO GOLDEN BOOT FC');
    confetti = makeConfetti(170);
  }
  // Freeze a rich frame, then signal the screenshot tool.
  time = 2.4;
  draw(0.016);
  window.__shotReady = true;
}

function draw(dt) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (mode === 'title') drawTitle(dt);
  else if (mode === 'match') drawMatch(dt);
  else if (mode === 'shootout') drawPenaltyScene(dt);
  else if (mode === 'trophy') drawTrophyScene(dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  time += dt;
  if (!shot) { update(dt); draw(dt); }
  requestAnimationFrame(frame);
}

if (shot) stage(shot);
requestAnimationFrame(frame);
