// Golden Boot Shootout — keyboard and mouse: movement keys, pass, shoot,
// sprint, tackle, and the penalty drag (aim, power and curve in one pull).
// One job: turn devices into a small state the engines read.

export function makeInput(canvas) {
  const keys = new Set();
  const recent = new Map();
  const mouse = { x: 640, y: 360, down: false, dragStart: null, dragNow: null, clicked: null };
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
  };
  addEventListener('keydown', (e) => {
    keys.add(e.code); recent.set(e.code, performance.now());
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; if (mouse.down) mouse.dragNow = p; });
  canvas.addEventListener('mousedown', (e) => { const p = toGame(e); mouse.down = true; mouse.dragStart = p; mouse.dragNow = p; });
  addEventListener('mouseup', (e) => {
    if (!mouse.down) return;
    mouse.down = false;
    mouse.clicked = { start: mouse.dragStart, end: toGame(e) };
    mouse.dragStart = null; mouse.dragNow = null;
  });
  canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; const p = toGame(t); mouse.down = true; mouse.dragStart = p; mouse.dragNow = p; mouse.x = p.x; mouse.y = p.y; }, { passive: true });
  canvas.addEventListener('touchend', () => { mouse.down = false; mouse.clicked = { start: mouse.dragStart, end: mouse.dragNow }; mouse.dragStart = null; mouse.dragNow = null; }, { passive: true });

  return {
    keys, mouse,
    axis() {
      let x = 0, y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      const d = Math.hypot(x, y) || 1;
      return { x: x / d, y: y / d, moving: x !== 0 || y !== 0 };
    },
    pressed(code) { return keys.has(code) || (recent.has(code) && performance.now() - recent.get(code) < 180); },
    takeClick() { const c = mouse.clicked; mouse.clicked = null; return c; },
  };
}
