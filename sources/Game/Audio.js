export class Audio {
  constructor(game) {
    this.toggleButton = document.querySelector('#sound');
    this.toggleButton.onclick = () => this.toggle();
    game.inputs.events.on('sound', () => this.toggle());
    game.ticker.events.on('tick', () => {
      if (!this.context || this.context.state !== 'running') return;
      const pitch = 40 + Math.min(game.player.speed,28)*4 + Math.abs(game.inputs.drive)*9;
      this.engine.frequency.setTargetAtTime(pitch,this.context.currentTime,.06);
    },14);
  }

  init() {
    const audio = this.context = new AudioContext();
    this.engine = audio.createOscillator();
    const volume = audio.createGain();
    this.engine.type = 'triangle';
    volume.gain.value = .055;
    this.engine.connect(volume).connect(audio.destination);
    this.engine.start();
    const buffer = audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
    const data = buffer.getChannelData(0);
    let v = 0;
    for (let i=0; i<data.length; i++) {
      v = v*.97 + (Math.random()-.5)*.035;
      data[i] = v;
    }
    const sea = audio.createBufferSource();
    sea.buffer = buffer;
    sea.loop = true;
    sea.connect(audio.destination);
    sea.start();
  }

  async toggle() {
    if (!this.context) {
      this.init();
      await this.context.resume();
    } else if (this.context.state === 'running') {
      await this.context.suspend();
    } else {
      await this.context.resume();
    }
    const on = this.context.state === 'running';
    this.toggleButton.setAttribute('aria-pressed',String(on));
    this.toggleButton.title = on ? 'Mute sound' : 'Enable sound';
  }
}
