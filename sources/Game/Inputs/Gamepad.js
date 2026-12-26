import { Events } from '../Events.js';
import { remapClamp } from '../utilities/maths.js';

// Standard layout followed by the two raw layouts exposed by Firefox.
const standard = {
  cross: 0, circle: 1, square: 2, triangle: 3, r1: 5, l2: 6, r2: 7,
  select: 8, start: 9, up: 12, down: 13, left: 14, right: 15
};
const raw = { cross: 1, circle: 2, square: 0, triangle: 3, r1: 5, select: 8, start: 9 };
const rawMappings = {
  10: { l2: 3, r2: 4, arrows: 9 },
  7: { l2: 4, r2: 5, arrows: 6 }
};
const arrowAngles = {
  up: [-1, -5/7, 1],
  right: [-5/7, -3/7, -1/7],
  down: [-1/7, 1/7, 3/7],
  left: [3/7, 5/7, 1]
};

export class Gamepad {
  constructor() {
    this.events = new Events();
    this.values = new Map();
    this.blocked = new Set();
  }

  // A held pedal must return to neutral before it can drive after a modal.
  clear() {
    for (const key of this.values.keys()) this.blocked.add(key);
  }

  change(key, value) {
    const previous = this.values.get(key) ?? 0;
    if (value === previous) return;
    if (value > 0) this.values.set(key, value);
    else this.values.delete(key);
    if (this.blocked.has(key)) {
      if (!value) this.blocked.delete(key);
      return;
    }
    this.events.trigger('change', [key, value]);
  }

  update() {
    if (!navigator.getGamepads) return;
    let pad;
    // An embedded browser can disallow gamepad access via Permissions Policy.
    try {
      pad = Array.from(navigator.getGamepads()).find(device => device?.connected);
    } catch {
      return;
    }
    if (!pad) {
      for (const key of this.values.keys()) this.change(key, 0);
      return;
    }

    const mapping = pad.mapping === 'standard' ? null : rawMappings[pad.axes.length];
    for (const [key, index] of Object.entries(mapping ? raw : standard)) {
      const value = pad.buttons[index]?.value ?? 0;
      this.change(key, value > .2 ? value : 0);
    }
    if (mapping) {
      for (const key of ['l2', 'r2']) {
        const value = pad.axes[mapping[key]] * .5 + .5;
        this.change(key, value > .2 ? value : 0);
      }
      const angle = pad.axes[mapping.arrows];
      for (const [key, angles] of Object.entries(arrowAngles)) {
        this.change(key, Number(angles.some(target => Math.abs(angle - target) < .1)));
      }
    }

    const [x = 0, y = 0] = pad.axes;
    this.change('stickLeft', remapClamp(-x, .2, 1, 0, 1));
    this.change('stickRight', remapClamp(x, .2, 1, 0, 1));
    this.change('stickUp', remapClamp(-y, .2, 1, 0, 1));
    this.change('stickDown', remapClamp(y, .2, 1, 0, 1));
  }
}
