export class InputManager {
  constructor() {
    this.keys = new Set();
    this.pressedButtons = new Set();
    this.inputs = { steer: 0, throttle: 0, brake: 0, drift: 0, nitro: 0 };
    this.setupTouch();
    this.setupKeyboard();

    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  bindButton(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;

    el.addEventListener('pointerdown', event => {
      event.preventDefault();
      this.pressedButtons.add(elementId);
      el.classList.add('active');
      el.setPointerCapture?.(event.pointerId);
      this.updateState();
    });

    const release = event => {
      if (event) event.preventDefault();
      this.pressedButtons.delete(elementId);
      el.classList.remove('active');
      this.updateState();
    };

    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  setupTouch() {
    ['btn-left', 'btn-right', 'btn-gas', 'btn-brake', 'btn-drift', 'btn-nitro'].forEach(id => this.bindButton(id));
  }

  setupKeyboard() {
    const keyFor = key => {
      const normalized = key.toLowerCase();
      if (key === 'ArrowUp' || normalized === 'w') return 'throttle';
      if (key === 'ArrowDown' || normalized === 's') return 'brake';
      if (key === 'ArrowLeft' || normalized === 'a') return 'left';
      if (key === 'ArrowRight' || normalized === 'd') return 'right';
      if (key === ' ' || normalized === 'shift') return 'drift';
      if (normalized === 'x' || normalized === 'control') return 'nitro';
      return null;
    };

    window.addEventListener('keydown', event => {
      const action = keyFor(event.key);
      if (!action) return;
      event.preventDefault();
      this.keys.add(action);
      this.updateState();
    });

    window.addEventListener('keyup', event => {
      const action = keyFor(event.key);
      if (!action) return;
      event.preventDefault();
      this.keys.delete(action);
      this.updateState();
    });
  }

  updateState() {
    const down = (key, buttonId) => this.keys.has(key) || this.pressedButtons.has(buttonId);
    const left = down('left', 'btn-left');
    const right = down('right', 'btn-right');

    this.inputs.steer = Number(left) - Number(right);
    this.inputs.throttle = Number(down('throttle', 'btn-gas'));
    this.inputs.brake = Number(down('brake', 'btn-brake'));
    this.inputs.drift = Number(down('drift', 'btn-drift'));
    this.inputs.nitro = Number(down('nitro', 'btn-nitro'));
  }

  reset() {
    this.keys.clear();
    this.pressedButtons.clear();
    document.querySelectorAll('.touch-btn.active').forEach(button => button.classList.remove('active'));
    this.updateState();
  }

  getState() {
    return { ...this.inputs };
  }
}
