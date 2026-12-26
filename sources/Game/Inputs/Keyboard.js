import { Events } from '../Events.js';

export default class Keyboard {
  constructor() {
    this.events = new Events();
    this.pressed = new Map();

    window.addEventListener('blur', () => {
      for (const [code, control] of this.pressed) this.events.trigger('up', [code, control]);
      this.pressed.clear();
    });

    window.addEventListener('keydown', event => {
      const { code, target } = event;
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
      if (code !== 'Escape' && target.matches?.('input, textarea, select, [contenteditable]')) return;
      const activatesButton = code === 'Space' || code === 'Enter';
      const control = activatesButton && target.closest?.('[data-drive]')?.dataset?.drive;
      if (activatesButton && !control && target.closest?.('button, a, [role="button"]')) return;
      if (event.repeat || this.pressed.has(code)) return;

      // Keep the original binding through keyup, even when focus moves.
      this.pressed.set(code, control);
      this.events.trigger('down', [code, event, control]);
    });

    window.addEventListener('keyup', event => {
      const control = this.pressed.get(event.code);
      if (this.pressed.delete(event.code)) this.events.trigger('up', [event.code, control]);
    });
  }
}
