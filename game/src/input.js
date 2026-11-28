// Keyboard, mouse and pointer-lock plumbing. It only reports intent: movement
// axes, a queued jump, look deltas, hotbar picks and break/place clicks. The game
// loop decides what those mean.

export const SLOT_KEYS = 5;

export class Input {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.keys = new Set();
    this.jumpQueued = false;
    this.pointerLocked = false;
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space') event.preventDefault();

      if (event.code.startsWith('Digit')) {
        const slot = Number(event.code.slice(5)) - 1;
        if (slot >= 0 && slot < SLOT_KEYS) this.handlers.onSlot(slot);
      }
      if (event.code === 'Space' && !event.repeat) this.jumpQueued = true;
      this.keys.add(event.code);
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    this.canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      if (event.button === 0) this.handlers.onBreak();
      if (event.button === 2) this.handlers.onPlace();
      if (event.button === 0) this.handlers.onCanvasPress();
    });

    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    document.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement === this.canvas) {
        this.handlers.onLook(event.movementX, event.movementY);
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this.handlers.onLockChange(this.pointerLocked);
    });
  }

  readMove() {
    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const jump = this.jumpQueued;
    this.jumpQueued = false;
    return { forward, strafe, jump };
  }

  clearJump() {
    this.jumpQueued = false;
  }

  requestLock() {
    if (document.pointerLockElement !== this.canvas) {
      this.canvas.requestPointerLock?.();
    }
  }

  isLocked() {
    return document.pointerLockElement === this.canvas;
  }
}
