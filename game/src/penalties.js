// Golden Boot Shootout — the penalty shootout: drag to aim, power and
// curve past an animated keeper, then swap gloves and dive to save.
// Best of five rounds, then sudden death. One job: the shootout scenes.

import { TEAM_GOLD, TEAM_AZURE, PENALTY_ROUNDS, clamp } from './config.js';
import { sfx } from './audio.js';

// The penalty scene geometry (behind the striker, big and readable).
export const PEN = {
  goal: { x: 340, y: 148, w: 600, h: 218 },   // the goal mouth, front-on
  ball: { x: 640, y: 586 },
  keeper: { x: 640, y: 352 },
  striker: { x: 520, y: 612 },
};

export function makeShootout() {
  return {
    kicks: [],            // {team, result}
    turn: 'gold',         // gold shoots first; 'gold' = you shoot, 'azure' = you save
    phase: 'aim',         // aim | flight | result | done
    aim: null,            // {x,y,power,curve}
    flight: null,         // animated ball flight
    keeperDive: 0, keeperX: PEN.keeper.x, keeperY: PEN.keeper.y,
    resultText: '', resultT: 0, winner: null, sudden: false,
    aiAim: null, message: 'Your penalty — drag back from the ball and release to shoot!',
  };
}

export function shootoutScore(s) {
  return {
    gold: s.kicks.filter((k) => k.team === 'gold' && k.result === 'goal').length,
    azure: s.kicks.filter((k) => k.team === 'azure' && k.result === 'goal').length,
  };
}

function decided(s) {
  const sc = shootoutScore(s);
  const goldTaken = s.kicks.filter((k) => k.team === 'gold').length;
  const azureTaken = s.kicks.filter((k) => k.team === 'azure').length;
  if (goldTaken >= 3 && azureTaken >= 3) {
    const gLeft = PENALTY_ROUNDS - goldTaken, aLeft = PENALTY_ROUNDS - azureTaken;
    if (sc.gold > sc.azure + aLeft) return TEAM_GOLD;
    if (sc.azure > sc.gold + gLeft) return TEAM_AZURE;
  }
  if (goldTaken >= PENALTY_ROUNDS && azureTaken >= PENALTY_ROUNDS) {
    if (sc.gold !== sc.azure) return sc.gold > sc.azure ? TEAM_GOLD : TEAM_AZURE;
    s.sudden = true;
  }
  if (s.sudden && goldTaken === azureTaken && goldTaken > PENALTY_ROUNDS) {
    if (sc.gold !== sc.azure) return sc.gold > sc.azure ? TEAM_GOLD : TEAM_AZURE;
  }
  return null;
}

export function startPlayerShot(s, aim) {
  // The keeper reads some shots: the better placed and harder, the safer.
  const g = PEN.goal;
  const corner = Math.max(Math.abs(aim.x - 640) / (g.w / 2), Math.abs(aim.y - (g.y + g.h / 2)) / (g.h / 2));
  const readChance = clamp(0.62 - corner * 0.38 - aim.power * 0.18, 0.10, 0.60);
  const keeperReads = Math.random() < readChance;
  const diveX = keeperReads ? aim.x : 640 + (Math.random() * 2 - 1) * 240;
  const diveY = keeperReads ? aim.y : g.y + g.h * (0.3 + Math.random() * 0.4);
  beginFlight(s, aim, diveX, diveY, true);
}

export function startAiShot(s) {
  // The opponent picks a spot; a faint lean gives you a split second to read it.
  const g = PEN.goal;
  const aim = {
    x: g.x + 30 + Math.random() * (g.w - 60),
    y: g.y + 24 + Math.random() * (g.h - 48),
    power: 0.55 + Math.random() * 0.4, curve: (Math.random() - 0.5) * 0.8,
  };
  s.aiAim = aim;
  s.message = 'Azure shoot — move your keeper, click (or press ◀ ▶) to dive!';
  return aim;
}

export function startPlayerSave(s, diveX) {
  const aim = s.aiAim || startAiShot(s);
  beginFlight(s, aim, clamp(diveX, PEN.goal.x, PEN.goal.x + PEN.goal.w), aim.y, false);
}

function beginFlight(s, aim, keeperX, keeperY, playerShooting) {
  s.phase = 'flight';
  s.flight = {
    t: 0, dur: 0.62, from: { ...PEN.ball }, aim,
    keeperFrom: { x: PEN.keeper.x, y: PEN.keeper.y },
    keeperTo: { x: keeperX, y: keeperY }, playerShooting,
    curve: aim.curve || 0,
  };
  sfx.kick();
}

export function updateShootout(s, dt) {
  if (s.phase === 'result') {
    s.resultT -= dt;
    if (s.resultT <= 0) nextKick(s);
    return;
  }
  if (s.phase !== 'flight' || !s.flight) return;
  const f = s.flight;
  f.t += dt;
  const t = clamp(f.t / f.dur, 0, 1);
  s.keeperX = f.keeperFrom.x + (f.keeperTo.x - f.keeperFrom.x) * Math.min(1, t * 1.5);
  s.keeperY = f.keeperFrom.y + (f.keeperTo.y - f.keeperFrom.y) * Math.min(1, t * 1.5);
  s.keeperDive = (f.keeperTo.x - 640) / 260;
  if (t >= 1) resolveKick(s);
}

export function flightBallPos(s) {
  const f = s.flight;
  if (!f) return { ...PEN.ball, scale: 1 };
  const t = clamp(f.t / f.dur, 0, 1);
  const bend = Math.sin(t * 3.14) * f.curve * 46;
  return {
    x: f.from.x + (f.aim.x - f.from.x) * t + bend,
    y: f.from.y + (f.aim.y - f.from.y) * t,
    scale: 1.3 - t * 0.4,
  };
}

function resolveKick(s) {
  const f = s.flight;
  const g = PEN.goal;
  const saved = Math.hypot(f.aim.x - f.keeperTo.x, f.aim.y - f.keeperTo.y) < 74;
  const offTarget = f.aim.x < g.x || f.aim.x > g.x + g.w || f.aim.y < g.y || f.aim.y > g.y + g.h;
  const goal = !saved && !offTarget;
  s.kicks.push({ team: s.turn, result: goal ? 'goal' : 'miss' });
  s.phase = 'result'; s.resultT = 1.9;
  if (goal) { s.resultText = s.turn === 'gold' ? 'GOAL!' : 'CONCEDED'; sfx.roar(); }
  else if (offTarget) { s.resultText = 'WIDE!'; sfx.groan(); }
  else { s.resultText = s.turn === 'gold' ? 'SAVED!' : 'YOU SAVED IT!'; sfx.groan(); if (s.turn === 'azure') sfx.roar(); }
  const w = decided(s);
  if (w) { s.winner = w; }
}

function nextKick(s) {
  s.flight = null; s.keeperX = PEN.keeper.x; s.keeperY = PEN.keeper.y; s.keeperDive = 0;
  if (s.winner) { s.phase = 'done'; return; }
  s.turn = s.turn === 'gold' ? 'azure' : 'gold';
  s.phase = 'aim';
  if (s.turn === 'azure') startAiShot(s);
  else s.message = s.sudden ? 'SUDDEN DEATH — your penalty. Drag and release!' : 'Your penalty — drag back from the ball and release to shoot!';
}

// Pips data for the HUD: played kicks plus the next one highlighted.
export function pipsFor(s) {
  const list = s.kicks.map((k) => ({ ...k }));
  if (s.phase !== 'done') list.push({ team: s.turn, result: 'next' });
  const total = Math.max(PENALTY_ROUNDS * 2, list.length);
  return list.slice(0, total + 2);
}
