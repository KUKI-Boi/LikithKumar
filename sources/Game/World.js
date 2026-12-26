import * as T from 'three';
import * as C from 'cannon-es';
import {createScenery} from '../../scenery.js';
import {DayCycles} from './Cycles/DayCycles.js';

export function buildHarbor(game, stations) {
  const {scene, physics, ticker} = game;
  const sand = 0xe6cb9e;
  const ink = 0x263f44;
  const cream = 0xfff0c4;
  function mesh(geometry, color, x, y, z) {
    const m = new T.Mesh(geometry,new T.MeshStandardMaterial({color,flatShading:true}));
    m.position.set(x,y,z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function solid(x,y,z,w,h,d) {
    physics.addBody(new C.Body({
      mass:0,shape:new C.Box(new C.Vec3(w/2,h/2,d/2)),position:new C.Vec3(x,y,z)
    }));
  }
  function platform(x,z,w,d) {
    mesh(new T.BoxGeometry(w,1.6,d),sand,x,-.8,z);
    solid(x,-.8,z,w,1.6,d);
  }
  platform(0,2,59,7);
  for (const {x} of stations) {
    platform(x,-7,13,12);
    solid(x,2,-7,7,4,6);
  }
  const road = mesh(new T.BoxGeometry(59,.02,5.45),0xbea889,0,0,2);
  road.castShadow = false;
  for(const z of [-.65,4.65]) mesh(new T.BoxGeometry(59,.025,.075),cream,0,.01,z);
  for(let x=-28; x<=28; x+=3) {
    mesh(new T.BoxGeometry(1.25,.018,.105),cream,x,.015,2);
    mesh(new T.CylinderGeometry(.14,.19,.6,10),ink,x,.30,5.22);
    mesh(new T.CylinderGeometry(.148,.153,.095,10),cream,x,.50,5.22);
  }
  const water = mesh(new T.PlaneGeometry(550,550),0x62b6b1,0,-1.65,0);
  water.rotation.x = -Math.PI/2;
  water.castShadow = false;
  const cycle = new DayCycles(scene,water);
  const animate = createScenery(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  ticker.events.on('tick', () => {
    if (game.inspecting || reduced.matches) return;
    cycle.refresh(ticker.elapsedScaled);
    animate(ticker.elapsedScaled);
  }, 9);
}
