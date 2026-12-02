// Keyboard + mouse twin-stick input: WASD/arrows move, mouse aims, hold to fire.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: 640,
    aimY: 300,
    firing: false,
    dash: false,
    bomb: false,
    upgrade: -1,
    pressed: new Set(),
  };

  function refreshMove() {
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const up = keys.has('arrowup') || keys.has('w');
    const down = keys.has('arrowdown') || keys.has('s');
    state.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    state.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(state.moveX, state.moveY);
    if (len > 0) {
      state.moveX /= len;
      state.moveY /= len;
    }
    state.dash = keys.has('shift') || keys.has(' ');
    state.firing = state.firing || keys.has('z');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) state.pressed.add(key);
    keys.add(key);
    if (key === 'e') state.bomb = true;
    refreshMove();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refreshMove();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.aimX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.aimY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) state.firing = true;
    if (event.button === 2) state.dash = true;
    state.pressed.add('click');
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) state.firing = keys.has('z');
    if (event.button === 2) refreshMove();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    state,
    consumePressed() {
      const out = new Set(state.pressed);
      state.pressed.clear();
      return out;
    },
    // Screenshot staging drives the ship without real devices.
    override(patch) {
      Object.assign(state, patch);
    },
  };
}
