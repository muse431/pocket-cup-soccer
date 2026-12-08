// Keyboard and mouse: a held-keys state the world reads each step, plus one-shot action
// flags (shoot, pass, switch, confirm) that a press sets and the reader clears.

export function createInput(canvas) {
  const held = new Set();
  const state = {
    mx: 0,
    my: 0,
    sprint: false,
    shootPressed: false,
    passPressed: false,
    switchPressed: false,
    confirmPressed: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  window.addEventListener('keydown', (event) => {
    const name = KEYMAP[event.code];
    if (name !== undefined) {
      held.add(name);
      event.preventDefault();
    }
    if (event.code === 'Space') {
      state.shootPressed = true;
      state.confirmPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyX' || event.code === 'KeyK') state.passPressed = true;
    if (event.code === 'KeyQ' || event.code === 'KeyC' || event.code === 'Tab') {
      state.switchPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') state.confirmPressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const name = KEYMAP[event.code];
    if (name !== undefined) held.delete(name);
    if (event.code === 'Space') state.shootPressed = false;
  });
  canvas.addEventListener('pointerdown', () => {
    state.confirmPressed = true;
  });
  window.addEventListener('blur', () => held.clear());

  return {
    /** The current input state; one-shot flags are cleared as they are read. */
    read() {
      state.mx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      state.my = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      if (state.mx !== 0 && state.my !== 0) {
        state.mx *= Math.SQRT1_2;
        state.my *= Math.SQRT1_2;
      }
      state.sprint = held.has('sprint');
      const out = { ...state };
      state.passPressed = false;
      state.switchPressed = false;
      state.confirmPressed = false;
      // shootPressed is level-like while held but the world treats a held key as repeat
      // shots only when the carrier's cooldown allows; keep it until keyup.
      return out;
    },
  };
}
