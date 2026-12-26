import ObservableSet from './utilities/ObservableSet.js';
import {stations} from '../data/portfolio.js';

const badges = new Map([
  ['First mile','Drive 100 meters in one session'],
  ['Observatory','Visit About at the observatory'],
  ['Boathouse','Visit Projects at the boathouse'],
  ['Signal tower','Visit Contact at the lighthouse'],
  ['Harbor survey','Visit all three stops'],
  ['Shared waters','Share the harbor with another driver']
]);

export class Achievements {
  constructor() {
    this.earned = new ObservableSet(() => this.save());
    this.load();
    window.addEventListener('storage', event => {
      if (event.key !== 'tideBadges') return;
      this.load();
      this.render();
    });
    this.render();
  }

  load() {
    // Merge progress from other tabs without triggering another save.
    try {
      const previouslySaved = JSON.parse(localStorage.getItem('tideBadges') || '[]');
      if (Array.isArray(previouslySaved)) {
        for (const name of previouslySaved) if (badges.has(name)) Set.prototype.add.call(this.earned,name);
      }
    } catch {}
  }

  save() {
    this.load();
    try {
      const previous=JSON.parse(localStorage.getItem('tideBadges') || '[]');
      localStorage.setItem('tideBadges', JSON.stringify([...new Set([...previous,...this.earned])]));
    } catch {}
    this.render();
  }

  render() {
    document.querySelector('#progress').textContent = this.earned.size + ' / ' + badges.size;
    const list = document.querySelector('#badges');
    list.replaceChildren();
    for (const [name,description] of badges) {
      const item = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = name === 'First mile' ? 'First 100 meters' : name;
      const done = this.earned.has(name);
      item.classList.toggle('earned', done);
      item.setAttribute('aria-label', (done ? 'Completed' : 'Locked') + ' · ' + label.textContent + ' · ' + description);
      item.append(label,description);
      list.append(item);
    }
  }

  unlock(name) {
    if (this.earned.has(name)) return;
    this.earned.add(name);
    if (stations.every(s => this.earned.has(s.name))) this.earned.add('Harbor survey');
    const notice = document.querySelector('#notice');
    notice.textContent = 'Unlocked · ' + (name === 'First mile' ? 'First 100 meters' : name);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => notice.textContent = '', 3200);
  }
}
