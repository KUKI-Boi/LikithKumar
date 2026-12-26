import * as C from 'cannon-es';
import {makeTruck, makeWheel, wheelLocations} from '../../pickup.js';

const ROAD = 1;
const DRIVER = 2;
const TRAFFIC = 4;

// RaycastVehicle uses World.rayTest for suspension. Another vehicle must
// block the chassis without becoming a surface underneath the wheels.
export class HarborPhysics extends C.World {
  rayTest(from, to, result) {
    if (!(result instanceof C.RaycastResult)) return super.rayTest(from,to,result);
    return this.raycastClosest(from,to,{skipBackfaces:true, collisionFilterMask:ROAD},result);
  }
}

export function createChassis(remote = false) {
  return new C.Body({
    mass: remote ? 0 : 160,
    type: remote ? C.Body.KINEMATIC : C.Body.DYNAMIC,
    collisionFilterGroup: remote ? TRAFFIC : DRIVER,
    collisionFilterMask: remote ? DRIVER : ROAD | TRAFFIC,
    shape: new C.Box(new C.Vec3(.87,.29,1.81)),
    angularDamping:.42
  });
}

export class Player {
  constructor(game) {
    this.game = game;
    this.truck = makeTruck();
    game.scene.add(this.truck);
    this.body = createChassis();
    game.physics.addBody(this.body);
    this.vehicle = new C.RaycastVehicle({
      chassisBody:this.body, indexRightAxis:0, indexUpAxis:1, indexForwardAxis:2
    });
    this.wheels = wheelLocations.map(([x,z]) => {
      this.vehicle.addWheel({
        radius:.33, chassisConnectionPointLocal:new C.Vec3(x,0,z),
        directionLocal:new C.Vec3(0,-1,0), axleLocal:new C.Vec3(-1,0,0),
        suspensionRestLength:.31, suspensionStiffness:38, dampingRelaxation:3,
        dampingCompression:4, frictionSlip:4, rollInfluence:.025
      });
      const wheel = makeWheel();
      game.scene.add(wheel);
      return wheel;
    });
    this.vehicle.addToWorld(game.physics);
    this.distance = 0;
    this.respawn(game.respawns.getDefault());
    game.ticker.events.on('tick', () => this.drive(), 2);
    game.ticker.events.on('tick', () => this.sync(), 6);
  }

  get position() {
    return this.body.position;
  }

  respawn(spawn) {
    this.spawn = spawn;
    const position = this.game.server?.availablePosition(spawn.position) ?? spawn.position;
    this.body.position.copy(position);
    this.body.quaternion.setFromEuler(0,spawn.rotation,0);
    this.body.velocity.setZero();
    this.body.angularVelocity.setZero();
    this.body.aabbNeedsUpdate = true;
    this.body.updateAABB();
    this.game.inputs.clear();
  }

  drive() {
    const input = this.game.inputs;
    if (input.drive || this.speed > .5) this.spawn = null;
    const brake = !input.enabled || input.brake;
    const power = input.boost ? 1160 : 720;
    const limit = input.boost ? 24 : 16;
    const force = this.body.velocity.length() < limit ? input.drive * power : 0;
    for(let i=0;i<4;i++) {
      this.vehicle.applyEngineForce(i>=2 && !brake ? force : 0,i);
      this.vehicle.setBrake(brake ? 18 : input.drive ? 0 : .65,i);
      if(i<2) this.vehicle.setSteeringValue(input.turn * .46,i);
    }
  }

  sync() {
    const body = this.body;
    if (body.position.y < -4) this.respawn(this.game.respawns.getClosest(body.position));
    this.truck.position.copy(body.position);
    this.truck.quaternion.copy(body.quaternion);
    this.wheels.forEach((wheel,i) => {
      this.vehicle.updateWheelTransform(i);
      const transform = this.vehicle.wheelInfos[i].worldTransform;
      wheel.position.copy(transform.position);
      wheel.quaternion.copy(transform.quaternion);
    });
    this.speed = Math.hypot(body.velocity.x,body.velocity.z);
    this.distance += this.speed * this.game.ticker.delta;
    if (this.distance >= 100) this.game.achievements.unlock('First mile');
  }
}
