// Golden Boot Shootout — the cup-final match: two teams, passing, pressing,
// shooting, stamina, keepers, goals, a clock and a whistle that ends it.
// One job: run the match (the penalty shootout lives in penalties.js).

import { PITCH, CENTRE, GOAL_H, MATCH_SECONDS, TEAM_GOLD, TEAM_AZURE, FORMATION, pitchPoint, clamp, dist } from './config.js';
import { makePlayer, movePlayer } from './players.js';
import { makeBall, kickBall, passBall, updateBall } from './ball.js';
import { sfx } from './audio.js';

export function makeMatch() {
  const gold = FORMATION.map((s, i) => makePlayer(TEAM_GOLD, s, i));
  const azure = FORMATION.map((s, i) => makePlayer(TEAM_AZURE, s, i));
  const m = {
    players: [...gold, ...azure], gold, azure,
    ball: makeBall(), score: { gold: 0, azure: 0 },
    clock: MATCH_SECONDS, state: 'play', bannerT: 0, banner: '',
    excitement: 0, over: false, winner: null, kickoffCool: 0,
  };
  resetKickoff(m, TEAM_GOLD);
  return m;
}

export function resetKickoff(m, conceding) {
  for (const p of m.players) {
    const home = pitchPoint(p.team, p.spot, CENTRE.x);
    p.x = home.x; p.y = home.y; p.vx = 0; p.vy = 0;
  }
  m.ball.x = CENTRE.x; m.ball.y = CENTRE.y; m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0;
  const taker = (conceding.id === 'gold' ? m.gold : m.azure).find((p) => p.role === 'mid');
  m.ball.owner = taker; taker.hasBall = true;
  m.kickoffCool = 0.7;
}

function nearest(players, point, teamId = null) {
  let best = null, bd = 1e9;
  for (const p of players) {
    if (teamId && p.team.id !== teamId) continue;
    const d = dist(p, point);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function goalAt(ball) {
  const cy = CENTRE.y;
  if (ball.x <= PITCH.x - 8 && Math.abs(ball.y - cy) < GOAL_H / 2) return 'azure'; // in the left net: azure attacked? no—
  if (ball.x >= PITCH.x + PITCH.w + 8 && Math.abs(ball.y - cy) < GOAL_H / 2) return 'gold';
  return null;
}

export function updateMatch(m, input, dt) {
  if (m.over) return;
  if (m.bannerT > 0) { m.bannerT -= dt; updateBall(m.ball, dt); return; }
  m.clock -= dt;
  if (m.clock <= 0) {
    m.clock = 0; m.over = true;
    m.winner = m.score.gold === m.score.azure ? null : (m.score.gold > m.score.azure ? TEAM_GOLD : TEAM_AZURE);
    sfx.whistle(3);
    return;
  }
  if (m.kickoffCool > 0) m.kickoffCool -= dt;
  m.excitement = Math.max(0, m.excitement - dt * 0.5);

  const ball = m.ball;
  const controlled = nearest(m.gold.filter((p) => p.role !== 'keeper'), ball);
  const axis = input.axis();
  const sprint = input.pressed('ShiftLeft') || input.pressed('ShiftRight');

  // Possession pickup.
  if (!ball.owner && ball.loose <= 0 && Math.hypot(ball.vx, ball.vy) < 9) {
    const p = nearest(m.players, ball);
    if (p && dist(p, ball) < 20) { ball.owner = p; p.hasBall = true; }
  }

  for (const p of m.players) {
    const isGold = p.team.id === 'gold';
    const attackDir = isGold ? 1 : -1;
    const targetGoal = { x: isGold ? PITCH.x + PITCH.w : PITCH.x, y: CENTRE.y };
    const ownGoal = { x: isGold ? PITCH.x : PITCH.x + PITCH.w, y: CENTRE.y };
    let tx, ty, wantSprint = false;

    if (p.role === 'keeper') {
      // Keeper holds the line, tracks the ball, and dives in updateGoalkeeping.
      tx = ownGoal.x + (isGold ? 16 : -16);
      ty = clamp(ball.y, CENTRE.y - GOAL_H / 2 + 12, CENTRE.y + GOAL_H / 2 - 12);
      if (ball.owner === p) {
        const mate = nearest(m.players, { x: p.x + attackDir * 300, y: CENTRE.y }, p.team.id);
        if (mate && p.cool <= 0) { passBall(ball, p, mate, 8.6); p.hasBall = false; p.cool = 1; sfx.pass(); }
      }
    } else if (p === controlled) {
      if (axis.moving) { tx = p.x + axis.x * 60; ty = p.y + axis.y * 60; wantSprint = sprint; p.face = axis.x !== 0 ? Math.sign(axis.x) : p.face; }
      else { tx = p.x; ty = p.y; }
      if (ball.owner === p) {
        if (input.pressed('KeyJ') || input.pressed('Space')) tryPass(m, p);
        if (input.pressed('KeyK') || input.pressed('KeyX')) tryShoot(m, p);
      } else if ((input.pressed('KeyJ') || input.pressed('Space')) && dist(p, ball) < 30 && ball.owner && ball.owner.team.id !== 'gold' && p.cool <= 0) {
        // Pressing tackle: a fair shoulder, then the ball is yours.
        ball.owner.hasBall = false; ball.owner = p; p.hasBall = true; p.cool = 0.8; sfx.kick();
      }
    } else {
      // Teammates and opponents: shape a move, support, press, chase.
      const home = pitchPoint(p.team, p.spot, ball.x);
      const weHave = ball.owner && ball.owner.team.id === p.team.id;
      if (ball.owner === p) {
        tx = targetGoal.x; ty = targetGoal.y + (p.index % 2 ? 40 : -40);
        wantSprint = dist(p, targetGoal) < 320;
        if (p.cool <= 0) aiDecide(m, p, targetGoal);
      } else if (weHave) { tx = home.x + attackDir * 46; ty = home.y; }
      else if (!ball.owner || ball.owner.team.id !== p.team.id) {
        const chaser = nearest(m.players.filter((q) => q.team.id === p.team.id && q.role !== 'keeper'), ball);
        if (p === chaser) { tx = ball.x; ty = ball.y; wantSprint = dist(p, ball) > 90; if (dist(p, ball) < 24 && ball.owner && p.cool <= 0) { ball.owner.hasBall = false; ball.owner = p; p.hasBall = true; p.cool = 0.9; } }
        else { tx = home.x - attackDir * 20; ty = home.y; }
      } else { tx = home.x; ty = home.y; }
    }
    movePlayer(p, tx, ty, dt, wantSprint);
    // Keep everyone on the grass and out of the nets.
    p.x = clamp(p.x, PITCH.x + 12, PITCH.x + PITCH.w - 12);
    p.y = clamp(p.y, PITCH.y + 14, PITCH.y + PITCH.h - 14);
  }

  updateBall(ball, dt);
  updateGoalkeeping(m, dt);

  const scorer = goalAt(ball);
  if (scorer) {
    m.score[scorer]++;
    m.banner = scorer === 'gold' ? 'GOAL!  GOLD SCORES' : 'GOAL!  AZURE SCORES';
    m.bannerT = 2.4; m.excitement = 1;
    if (scorer === 'gold') sfx.roar(); else sfx.groan();
    resetKickoff(m, scorer === 'gold' ? TEAM_AZURE : TEAM_GOLD);
    m.ball.owner = null;
    // Ball placed in the net for the celebration frame, then kickoff resumes.
    m.ball.x = scorer === 'gold' ? PITCH.x + PITCH.w + 14 : PITCH.x - 14;
    m.ball.y = CENTRE.y; m.celebrationBall = true;
    setTimeout(() => {}, 0);
  }
  if (m.celebrationBall && m.bannerT <= 0) { m.celebrationBall = false; resetKickoff(m, TEAM_GOLD); }
  if ((ball.x < PITCH.x - 20 || ball.x > PITCH.x + PITCH.w + 20) && !scorer) {
    // Wide of the post: goal kick from the keeper.
    const goldBall = ball.x > PITCH.x + PITCH.w / 2;
    const keeper = (goldBall ? m.azure : m.gold).find((p) => p.role === 'keeper');
    ball.x = keeper.x; ball.y = keeper.y; ball.vx = 0; ball.vy = 0; ball.owner = keeper; keeper.hasBall = true;
  }
  return controlled;
}

function aiDecide(m, p, targetGoal) {
  const dGoal = dist(p, targetGoal);
  const presser = nearest(m.players.filter((q) => q.team.id !== p.team.id), p);
  const underPress = presser && dist(presser, p) < 64;
  if (dGoal < 215) { tryShoot(m, p); return; }
  if (underPress || Math.random() < 0.012) { tryPass(m, p); return; }
  p.cool = 0.35;
}

export function tryPass(m, p) {
  if (p.cool > 0 || m.ball.owner !== p) return;
  const attackDir = p.team.id === 'gold' ? 1 : -1;
  let best = null, bestScore = -1e9;
  for (const mate of m.players) {
    if (mate.team.id !== p.team.id || mate === p || mate.role === 'keeper') continue;
    const forward = (mate.x - p.x) * attackDir;
    const score = forward * 1.4 - Math.abs(mate.y - p.y) * 0.3 - dist(p, mate) * 0.25 + Math.random() * 30;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (best) { passBall(m.ball, p, best, 7.6); p.hasBall = false; p.cool = 0.55; sfx.pass(); }
}

export function tryShoot(m, p) {
  if (p.cool > 0 || m.ball.owner !== p) return;
  const attackDir = p.team.id === 'gold' ? 1 : -1;
  const gx = attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x;
  const aimY = CENTRE.y + (Math.random() * 2 - 1) * (GOAL_H / 2 - 16);
  kickBall(m.ball, gx - p.x, aimY - p.y, 11.5, 2.6, (Math.random() - 0.5) * 0.7);
  p.hasBall = false; p.cool = 0.8; sfx.kick();
}

function updateGoalkeeping(m, ballDt) {
  const ball = m.ball;
  if (ball.owner) return;
  for (const keeper of m.players.filter((p) => p.role === 'keeper')) {
    const ownX = keeper.team.id === 'gold' ? PITCH.x : PITCH.x + PITCH.w;
    const toward = keeper.team.id === 'gold' ? ball.vx < -2.5 : ball.vx > 2.5;
    const close = Math.abs(ball.x - ownX) < 130 && Math.abs(ball.y - CENTRE.y) < GOAL_H;
    if (toward && close && dist(keeper, ball) < 34) {
      // The dive: keeper throws himself at the ball and parries it wide.
      keeper.dive = 1; keeper.diveDir = Math.sign(ball.y - keeper.y) || 1;
      kickBall(ball, -Math.sign(ball.vx) * 4, keeper.diveDir * 5, 6.5, 2);
      sfx.kick();
    }
  }
}

// fix the left-goal comment above at runtime of reading: a ball in the LEFT
// net was shot by AZURE (they attack left), in the RIGHT net by GOLD.
export function scorerOf(ball) { return goalAt(ball); }
