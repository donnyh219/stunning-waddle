export class InputManager {
  constructor() {
    this.inputs = { steer: 0, throttle: 0, brake: 0 };
    this.setupTouch();
    this.setupKeyboard();
  }

  bindButton(elementId, onPress, onRelease) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const start = (e) => {
      e.preventDefault();
      onPress();
      el.classList.add('active');
    };
    const end = (e) => {
      e.preventDefault();
      onRelease();
      el.classList.remove('active');
    };

    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchend', end, { passive: false });
    el.addEventListener('mousedown', start);
    el.addEventListener('mouseup', end);
    el.addEventListener('mouseleave', end);
  }

  setupTouch() {
    this.bindButton('btn-left',  () => this.inputs.steer = 1,  () => this.inputs.steer = 0);
    this.bindButton('btn-right', () => this.inputs.steer = -1, () => this.inputs.steer = 0);
    this.bindButton('btn-gas',   () => this.inputs.throttle = 1, () => this.inputs.throttle = 0);
    this.bindButton('btn-brake', () => this.inputs.brake = 1,    () => this.inputs.brake = 0);
  }

  setupKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') this.inputs.throttle = 1;
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') this.inputs.brake = 1;
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') this.inputs.steer = 1;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') this.inputs.steer = -1;
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') this.inputs.throttle = 0;
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') this.inputs.brake = 0;
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') this.inputs.steer = 0;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') this.inputs.steer = 0;
    });
  }

  getState() {
    return this.inputs;
  }
}
