import * as T from 'three';
import {clamp} from './utilities/maths.js';

export class View {
  constructor(game) {
    this.game = game;
    this.camera = new T.PerspectiveCamera(38, 1, .2, 420);
    this.mapCamera = new T.OrthographicCamera(-34, 34, 20, -20, .1, 400);
    this.mapCamera.position.set(0, 95, 14);
    this.mapCamera.lookAt(0, 0, -4);
    this.mapOpen = false;
    this.offset = new T.Vector3();
    this.zoom = 1.24;
    this.targetZoom = this.zoom;
    this.setFocusPoint();
    this.setZoom();
    game.viewport.events.on('change', () => this.resize());
    this.resize();
    game.ticker.events.on('tick', () => this.update(), 7);
  }

  setFocusPoint() {
    const spawn = this.game.respawns.getDefault();
    this.focusPoint = {
      position: new T.Vector3(spawn.position.x, 0, spawn.position.z - 3.2),
      smoothedPosition: new T.Vector3()
    };
    this.focusPoint.smoothedPosition.copy(this.focusPoint.position);
  }

  setZoom() {
    this.game.canvasElement.addEventListener('wheel', event => {
      if (this.mapOpen || this.game.inspecting || event.ctrlKey) return;
      this.targetZoom = clamp(this.targetZoom * Math.exp(event.deltaY * .001), .57, 1.6);
    }, {passive: true});
  }

  resize() {
    const {width, height, ratio, pixelRatio} = this.game.viewport;
    this.camera.aspect = ratio;
    this.camera.updateProjectionMatrix();
    const halfWidth = Math.max(34, 17 * ratio);
    const halfHeight = halfWidth / ratio;
    Object.assign(this.mapCamera, {
      left:-halfWidth, right:halfWidth, bottom:-halfHeight, top:halfHeight
    });
    this.mapCamera.updateProjectionMatrix();
    const renderer = this.game.renderer;
    renderer.setPixelRatio(Math.min(pixelRatio,1.7));
    renderer.setSize(width,height,false);
  }

  update() {
    const player = this.game.player.position;
    const focus = this.focusPoint;
    const ease = 1 - Math.exp(-this.game.ticker.delta * 6);
    focus.position.set(player.x * .94, 0, player.z * .83 - 3.3);
    focus.smoothedPosition.lerp(focus.position, ease);
    this.zoom += (this.targetZoom - this.zoom) * ease;
    const distance = this.zoom * clamp(1 / this.camera.aspect, 1, 1.23);
    this.offset.set(10, 15, 20).multiplyScalar(distance);
    this.camera.position.copy(focus.smoothedPosition).add(this.offset);
    this.camera.lookAt(focus.smoothedPosition);
  }

  get activeCamera() {
    return this.mapOpen ? this.mapCamera : this.camera;
  }
}
