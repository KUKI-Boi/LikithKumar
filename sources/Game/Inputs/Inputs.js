import { Events } from '../Events.js';
import { Gamepad } from './Gamepad.js';
import Keyboard from './Keyboard.js';

const keyboardActions = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'reverse', ArrowDown: 'reverse',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'brake', ShiftLeft: 'boost', ShiftRight: 'boost',
  KeyE: 'visit', KeyR: 'recover', Escape: 'close', KeyM: 'map', KeyL: 'sound'
};
const gamepadActions = {
  r2: 'forward', l2: 'reverse', up: 'forward', down: 'reverse',
  left: 'left', right: 'right', stickLeft: 'left', stickRight: 'right',
  stickUp: 'forward', stickDown: 'reverse', r1: 'boost', square: 'brake',
  cross: 'visit', circle: 'close', triangle: 'recover', start: 'map', select: 'sound'
};

export class Inputs {
  constructor(ticker) {
    this.events = new Events();
    this.mode = 'keyboard';
    this._enabled = true;
    this.actions = new Map();
    for (const name of new Set(Object.values(keyboardActions))) {
      this.actions.set(name, { name, activeKeys: new Map(), value: 0 });
    }

    this.keyboard = new Keyboard();
    this.keyboard.events.on('down', (code, event, control) => {
      if (this.enabled && (control || code.startsWith('Arrow') || code === 'Space')) event.preventDefault();
      this.change('keyboard', code, control || keyboardActions[code], 1);
    });
    this.keyboard.events.on('up', (code, control) => this.change('keyboard', code, control || keyboardActions[code], 0));

    this.gamepad = new Gamepad();
    this.gamepad.events.on('change', (key, value) => this.change('gamepad', key, gamepadActions[key], value));
    ticker.events.on('tick', () => {
      if (document.hasFocus()) this.gamepad.update();
    }, 0);

    this.setTouchButtons();
    window.addEventListener('blur', () => this.clear());
  }

  setTouchButtons() {
    document.addEventListener('pointerdown', event => {
      const button = event.target.closest?.('[data-drive]');
      if (!button || event.button !== 0 || !this.enabled) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      this.change('touch', event.pointerId, button.dataset.drive, 1);
    });
    const release = event => {
      const button = event.target.closest?.('[data-drive]');
      if (button) this.change('touch', event.pointerId, button.dataset.drive, 0);
    };
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
    document.addEventListener('lostpointercapture', release);
  }

  change(mode, key, name, value) {
    const action = this.actions.get(name);
    if (!action || (!this.enabled && name !== 'close')) return;
    const source = mode + '.' + key;
    const active = action.activeKeys.size > 0;
    if (value) {
      this.mode = mode;
      action.activeKeys.set(source, value);
    } else {
      action.activeKeys.delete(source);
    }
    // Each physical key or finger can release independently.
    action.value = Math.max(0, ...action.activeKeys.values());
    if (!active && action.value > 0) this.events.trigger(name, [action]);
  }

  clear() {
    this.gamepad.clear();
    for (const action of this.actions.values()) {
      action.activeKeys.clear();
      action.value = 0;
    }
  }

  set enabled(value) {
    if (this._enabled !== value) this.clear();
    this._enabled = value;
  }

  get enabled() { return this._enabled; }
  get drive() { return this.actions.get('forward').value - this.actions.get('reverse').value; }
  get turn() { return this.actions.get('left').value - this.actions.get('right').value; }
  get brake() { return this.actions.get('brake').value > 0; }
  get boost() { return this.actions.get('boost').value > 0; }
}
