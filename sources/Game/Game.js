import * as T from 'three';
import * as C from 'cannon-es';
import {Ticker} from './Ticker.js';
import {Inputs} from './Inputs/Inputs.js';
import {Viewport} from './Viewport.js';
import {View} from './View.js';
import {Zones} from './Zones.js';
import {Player, HarborPhysics} from './Player.js';
import {Respawns} from './Respawns.js';
import {Audio} from './Audio.js';
import {Server} from './Server.js';
import {Achievements} from './Achievements.js';
import {buildHarbor} from './World.js';
import {Portfolio} from './Portfolio.js';
import {stations} from '../data/portfolio.js';

export class Game {
  constructor() {
    this.canvasElement = document.querySelector('canvas');
    this.scene = new T.Scene();
    this.ticker = new Ticker();
    this.viewport = new Viewport(this.canvasElement);
    this.inputs = new Inputs(this.ticker);
    this.respawns = new Respawns(stations);
    this.renderer = new T.WebGLRenderer({canvas:this.canvasElement, antialias:true});
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.physics = new HarborPhysics({gravity:new C.Vec3(0,-16,0)});
    this.ticker.events.on('tick', () => this.physics.step(1/60,this.ticker.delta,5),3);
    this.achievements = new Achievements();
    this.player = new Player(this);
    this.view = new View(this);
    this.zones = new Zones(this);
    this.audio = new Audio(this);
    buildHarbor(this,stations);
    this.server = new Server(this);
    this.portfolio = new Portfolio(this,stations);
    this.ticker.events.on('tick', () => {
      if (this.inspecting) this.inspection.render(this.renderer);
      else this.renderer.render(this.scene,this.view.activeCamera);
    },998);
    this.renderer.setAnimationLoop(time => this.ticker.update(time));
  }
}
