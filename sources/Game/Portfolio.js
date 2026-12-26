import * as T from 'three';
import {createInspection} from '../../inspection.js';

const $ = selector => document.querySelector(selector);

export class Portfolio {
  constructor(game,stations) {
    this.game = game;
    this.dialog = $('dialog');
    this.prompt = $('#prompt');
    this.stations = stations;
    this.near = null;
    this.setupStations();
    this.setupNavigation();
    this.setupInspection();
    this.setupMap();
    this.setupContact();
  }

  setupStations() {
    const {zones,inputs,respawns,player} = this.game;
    for (const station of this.stations) {
      const zone = zones.create('cylinder',new T.Vector3(station.x,0,2),6);
      zone.events.on('enter', () => {
        this.near = station;
        this.prompt.hidden = false;
        $('#prompt span').textContent = station.title + ' · ' + station.name;
      });
      zone.events.on('leave', () => {
        if (this.near !== station) return;
        this.near = null;
        this.prompt.hidden = true;
      });
    }
    const visit = () => { if (this.near) this.open(this.near.page); };
    this.prompt.onclick = visit;
    inputs.events.on('visit',visit);
    inputs.events.on('recover', () => player.respawn(respawns.getDefault()));
    $('#recover').onclick = () => {
      this.dialog.close();
      player.respawn(respawns.getDefault());
    };
  }

  setupNavigation() {
    const {inputs,canvasElement} = this.game;
    for (const link of document.querySelectorAll('[data-page]')) {
      link.onclick = () => this.open(link.dataset.page);
    }
    $('#close').onclick = () => this.dialog.close();
    this.dialog.addEventListener('close', () => {
      inputs.enabled = !this.game.inspecting && !this.game.view.mapOpen;
      if (inputs.enabled) canvasElement.focus({preventScroll:true});
    });
    this.dialog.addEventListener('click', e => {
      if (e.target === this.dialog) this.dialog.close();
    });
    inputs.events.on('close', () => {
      if (this.dialog.open) this.dialog.close();
      else if (this.game.inspecting) $('#return').click();
      else if (this.game.view.mapOpen) this.toggleMap(false);
    });
    // Return keyboard control to the road after clicking a toolbar button.
    inputs.events.on('forward', () => canvasElement.focus({preventScroll:true}));
    inputs.events.on('reverse', () => canvasElement.focus({preventScroll:true}));
  }

  open(page) {
    this.game.inputs.enabled = false;
    if (this.near?.page === page) this.game.achievements.unlock(this.near.name);
    for (const section of this.dialog.querySelectorAll('article')) section.hidden = section.id !== page;
    this.dialog.setAttribute('aria-labelledby',page+'-title');
    $('#location').textContent = this.stations.find(s => s.page === page)?.name || 'Tide Station';
    this.dialog.showModal();
    this.dialog.scrollTop = 0;
  }

  setupInspection() {
    const {game} = this;
    const sync = () => {
      if (this.dialog.open) this.dialog.close();
      this.toggleMap(false);
      game.inspecting = location.hash === '#pickup';
      document.body.classList.toggle('inspecting',game.inspecting);
      game.canvasElement.setAttribute('aria-label',game.inspecting ? 'Orange off-road pickup' : '3D coastal harbor');
      game.inputs.enabled = !game.inspecting;
      if (game.inspecting) {
        game.inspection ??= createInspection(game.canvasElement);
        game.inspection.reset();
      }
    };
    for (const link of document.querySelectorAll('[data-pickup]')) {
      link.onclick = () => { location.hash = 'pickup'; };
    }
    $('#return').onclick = () => {
      history.replaceState(null,'',location.pathname+location.search);
      sync();
    };
    window.addEventListener('hashchange',sync);
    sync();
  }

  setupMap() {
    const {game} = this;
    $('#map').onclick = () => this.toggleMap(true);
    $('#leave-map').onclick = () => this.toggleMap(false);
    game.inputs.events.on('map',() => this.toggleMap(true));
    for (const station of this.stations) {
      const button = document.createElement('button');
      button.textContent = station.title;
      button.title = 'Travel to ' + station.name;
      button.onclick = () => {
        const spawn = game.respawns.getByName(station.name);
        game.player.respawn(spawn);
        game.view.focusPoint.smoothedPosition.set(station.x*.94,0,-1.64);
        this.toggleMap(false);
      };
      $('#destinations').append(button);
      const anchor = new T.Vector3();
      const place = () => {
        const camera = game.view.mapCamera;
        camera.updateMatrixWorld();
        anchor.set(station.x,0,9).project(camera);
        button.style.left = (anchor.x+1)*50 + '%';
        button.style.top = (1-anchor.y)*50 + '%';
      };
      game.viewport.events.on('change',place);
      place();
    }
  }

  toggleMap(open) {
    this.game.view.mapOpen = open;
    this.game.scene.fog.density = open ? .002 : .009;
    this.game.inputs.enabled = !open && !this.game.inspecting && !this.dialog.open;
    document.body.classList.toggle('mapping',open);
    if (!open) this.game.canvasElement.focus({preventScroll:true});
  }

  setupContact() {
    const copy = $('#copy');
    copy.onclick = async () => {
      const email = $('#email');
      try {
        await navigator.clipboard.writeText(email.textContent);
        copy.textContent = 'Email copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = 'Email selected';
      }
      clearTimeout(this.copyFeedback);
      this.copyFeedback = setTimeout(() => copy.textContent = 'Copy email',1800);
    };
  }
}
