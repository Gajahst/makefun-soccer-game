// Golden Boot Shootout — shared constants: pitch, teams, timing, colours.
// One job: every number and colour the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The match pitch (side-on, both goals visible at once, as the final deserves).
export const PITCH = { x: 56, y: 128, w: 1168, h: 520 };
export const GOAL_W = 18;          // goal depth drawn outside each line
export const GOAL_H = 150;         // goal mouth height on the pitch plane
export const CENTRE = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// Match timing: a two-minute cup final, clock always on the scoreboard.
export const MATCH_SECONDS = 120;
export const PENALTY_ROUNDS = 5;   // best of five, then sudden death

export const TEAM_GOLD = {
  id: 'gold', name: 'GOLD', full: 'Golden Boot FC',
  kit: '#f6b41c', kitDark: '#c78d08', shorts: '#191919', socks: '#f6b41c',
  skin: ['#8a5a33', '#c98d5a', '#6e4423', '#e0aa72', '#59391f', '#b87c48'],
};
export const TEAM_AZURE = {
  id: 'azure', name: 'AZURE', full: 'Azure United',
  kit: '#2f7fe0', kitDark: '#1d5cb0', shorts: '#ffffff', socks: '#2f7fe0',
  skin: ['#c98d5a', '#8a5a33', '#e0aa72', '#6e4423', '#b87c48', '#59391f'],
};

// Painted stadium palette.
export const PAINT = {
  sky: '#101d3d', stand: '#26355e', standDark: '#1a2747',
  pitchA: '#3f9e46', pitchB: '#35913d', pitchEdge: '#2b7a33',
  line: 'rgba(255,255,255,0.92)', flood: 'rgba(255,244,190,0.20)',
  gold: '#f6b41c', cream: '#fff6dd', ink: '#14213d',
};

// Formation spots as fractions of the pitch (x from own goal, y across).
export const FORMATION = [
  { role: 'keeper',  x: 0.035, y: 0.50 },
  { role: 'defend',  x: 0.22,  y: 0.28 },
  { role: 'defend',  x: 0.22,  y: 0.72 },
  { role: 'mid',     x: 0.42,  y: 0.50 },
  { role: 'wing',    x: 0.55,  y: 0.18 },
  { role: 'striker', x: 0.58,  y: 0.82 },
];

export function pitchPoint(team, spot, ballX) {
  // Teams mirror: gold attacks right, azure attacks left. Spots drift a
  // little toward the ball so the shape follows play instead of standing.
  const dir = team.id === 'gold' ? 1 : -1;
  const fx = team.id === 'gold' ? spot.x : 1 - spot.x;
  const pull = 0.10 * ((ballX - CENTRE.x) / PITCH.w) * dir;
  const x = PITCH.x + PITCH.w * Math.min(0.97, Math.max(0.03, fx + pull));
  const y = PITCH.y + PITCH.h * spot.y;
  return { x, y };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return Math.hypot(dx, dy); }
export function lerp(a, b, t) { return a + (b - a) * t; }
