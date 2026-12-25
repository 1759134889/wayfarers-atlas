// Input: keyboard state, mouse aim, click and wheel zoom. One listener set,
// read by the main loop each frame; edge-triggered keys queue as events.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = [];
  const mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.push(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.down = true; mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    keys, mouse,
    /** Movement vector from WASD / arrows, normalised. */
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprinting() { return keys.has('shift'); },
    /** Drain edge-triggered key presses since last frame. */
    drainPressed() { return pressed.splice(0, pressed.length); },
    takeClick() { const c = mouse.clicked; mouse.clicked = false; return c; },
    takeWheel() { const w = mouse.wheel; mouse.wheel = 0; return w; },
  };
}
