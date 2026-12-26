import {makeTruck} from '../../pickup.js';
import {createChassis} from './Player.js';

export class Server {
  constructor(game) {
    this.game = game;
    this.peers = new Map();
    this.lastSent = 0;
    this.label = document.querySelector('#online');
    this.connect();
    game.ticker.events.on('tick', () => this.movePeers(), 1);
    game.ticker.events.on('tick', () => this.update(), 14);
  }

  connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(protocol + '//' + location.host + '/harbor?traffic=1');
    this.socket = socket;
    socket.onmessage = event => {
      const {id,peers} = JSON.parse(event.data);
      this.sync(id,peers);
    };
    socket.onclose = () => {
      this.sync(null,[]);
      this.label.textContent = 'Offline';
      setTimeout(() => this.connect(), 2500);
    };
  }

  // All spawn points face along the causeway. Try the opposite lane, then
  // nearby spaces within the same station, before moving farther down the road.
  availablePosition(origin) {
    const candidate = origin.clone();
    for (let distance=0; distance<55; distance+=4.1) {
      for (const dx of distance ? [-distance,distance] : [0]) {
        candidate.x = origin.x + dx;
        if (Math.abs(candidate.x)>27) continue;
        for (const dz of [0, -2.15, 2.15]) {
          candidate.z = origin.z + dz;
          let occupied = false;
          for (const {bounds} of this.peers.values()) {
            const {lowerBound:min,upperBound:max} = bounds;
            if (candidate.x < max.x+2 && candidate.x > min.x-2 &&
                candidate.z < max.z+1 && candidate.z > min.z-1) {
              occupied = true;
              break;
            }
          }
          if (!occupied) return candidate;
        }
      }
    }
    return origin;
  }

  sync(localId,poses) {
    const seen = new Set(poses.map(pose => pose[0]));
    for (const [id,peer] of this.peers) {
      if (seen.has(id)) continue;
      this.game.scene.remove(peer.truck);
      if (peer.body.world) this.game.physics.removeBody(peer.body);
      this.peers.delete(id);
    }

    const player = this.game.player;
    player.body.updateAABB();
    let yieldSpawn = false;
    for (const [id,x,y,z,qx,qy,qz,qw] of poses) {
      let peer = this.peers.get(id);
      const joined = !peer;
      if (joined) {
        const body = createChassis(true);
        const truck = makeTruck(true);
        truck.visible = false;
        this.game.scene.add(truck);
        peer = {body,truck,target:body.position.clone(),bounds:body.aabb.clone()};
        this.peers.set(id,peer);
      }
      const {body,target,bounds} = peer;
      target.set(x,y,z);
      body.quaternion.set(qx,qy,qz,qw);
      body.quaternion.normalize();
      body.shapes[0].calculateWorldAABB(target,body.quaternion,bounds.lowerBound,bounds.upperBound);

      // Never sweep through the road or insert a solid collider inside the
      // driver during a network join, map jump, or recovery.
      if (joined || body.position.distanceTo(target)>4) {
        if (body.world) this.game.physics.removeBody(body);
        body.position.copy(target);
        if (player.spawn && id < localId && bounds.overlaps(player.body.aabb)) yieldSpawn = true;
      }
    }
    // For simultaneous joins both clients see the overlap. Only one moves.
    if (yieldSpawn) player.respawn(player.spawn);
    const label = (1 + this.peers.size) + ' in harbor';
    if (this.label.textContent !== label) this.label.textContent = label;
    if (this.peers.size) this.game.achievements.unlock('Shared waters');
  }

  movePeers() {
    if (!this.peers.size) return;
    const {physics,player,ticker} = this.game;
    const blend = 1 - Math.exp(-ticker.delta * 24);
    player.body.updateAABB();
    for (const {body,target,truck} of this.peers.values()) {
      body.position.lerp(target,blend,body.position);
      body.updateAABB();
      if (!body.world) {
        truck.visible = !body.aabb.overlaps(player.body.aabb);
        if (!truck.visible) continue;
        physics.addBody(body);
      }
      truck.position.copy(body.position);
      truck.quaternion.copy(body.quaternion);
    }
  }

  update() {
    const now = this.game.ticker.elapsed;
    if (now - this.lastSent < .09 || this.socket.readyState !== WebSocket.OPEN) return;
    if (document.hidden || this.game.inspecting) return;
    this.lastSent = now;
    const truck = this.game.player.truck;
    this.socket.send(JSON.stringify([...truck.position.toArray(), ...truck.quaternion.toArray()]));
  }
}
