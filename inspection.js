import * as T from 'three';
import {makeTruck, rideHeight, wheelLocations} from './pickup.js';

const angles = {
  '3/4': [-48, 22],
  'Front': [0, 0],
  'Rear': [180, 0],
  'Left': [-90, 0],
  'Right': [90, 0],
  'Top': [0, 90]
};

export function createInspection(canvas) {
  const studio = new T.Scene();
  studio.background = new T.Color(0xebeae8);
  const camera = new T.OrthographicCamera(-2,2,2,-2,.1,60);
  const truck = makeTruck(true);
  truck.position.y = rideHeight + .33;
  studio.add(truck);
  studio.add(new T.HemisphereLight(0xfffcfa,0xeee7e2,2.18));
  const light = new T.DirectionalLight(0xfff8f1,1.8);
  light.position.set(-2,7,-4);
  light.castShadow = true;
  light.shadow.mapSize.set(2048,2048);
  Object.assign(light.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:1,far:18});
  light.shadow.normalBias = .004;
  light.shadow.bias = -.0001;
  light.shadow.radius = 5;
  const rim = new T.DirectionalLight(0xe9f0ff,1.08);
  rim.position.set(3,4,4);
  const fill = new T.DirectionalLight(0xffffff,1.1);
  studio.add(light,rim,fill);
  const floor = new T.Mesh(new T.PlaneGeometry(20,20),new T.ShadowMaterial({opacity:.15}));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  studio.add(floor);
  // Soft contact underneath the tires keeps the chassis grounded in the studio.
  const mask = document.createElement('canvas');
  mask.width = mask.height = 128;
  const ctx = mask.getContext('2d');
  const falloff = ctx.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,'#111116b0');
  falloff.addColorStop(.55,'#11111646');
  falloff.addColorStop(1,'#11111600');
  ctx.fillStyle = falloff;
  ctx.fillRect(0,0,128,128);
  const shade = new T.CanvasTexture(mask);
  function contact(x,z,w,d,opacity) {
    const shadow = new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      map:shade,transparent:true,opacity,depthWrite:false
    }));
    shadow.position.set(x,-z,.002);
    floor.add(shadow);
  }
  contact(0,0,2.7,4.4,.6);
  for (const [x,z] of wheelLocations) contact(x,z,.65,.7,.94);

  const controls = document.querySelector('#views');
  let yaw, elevation, selected, dirty;
  window.addEventListener('resize',() => {dirty = true;});
  function angle(name) {
    dirty = true;
    selected = name;
    [yaw, elevation] = angles[name];
    for (const button of controls.children) {
      button.setAttribute('aria-pressed',String(name === button.textContent));
    }
  }
  for (const name of Object.keys(angles)) {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => angle(name);
    controls.append(button);
  }
  let drag;
  canvas.addEventListener('pointerdown',event => {
    if (!document.body.classList.contains('inspecting')) return;
    drag = {x:event.clientX, y:event.clientY, yaw, elevation};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('lostpointercapture',() => { drag = null; });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    dirty = true;
    yaw = drag.yaw + (event.clientX - drag.x)*.42;
    elevation = T.MathUtils.clamp(drag.elevation + (event.clientY - drag.y)*.33,0,90);
    selected = null;
    for (const button of controls.children) button.setAttribute('aria-pressed','false');
  });
  function render(renderer) {
    if (!dirty) return;
    dirty = false;
    const a = T.MathUtils.degToRad(yaw), b = T.MathUtils.degToRad(elevation);
    const aspect = innerWidth / innerHeight;
    const side = selected === 'Left' || selected === 'Right';
    const end = selected === 'Front' || selected === 'Rear';
    const top = selected === 'Top';
    const width = end || top ? 2.2 : 4.15;
    const height = end || side ? 2.35 : top ? 4.85 : selected ? 3.2 : 3.2+1.8*Math.sin(b);
    const halfHeight = Math.max(height, width/aspect, height * 420/innerHeight)/2;
    camera.left = -halfHeight*aspect;
    camera.right = halfHeight*aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    camera.position.set(10*Math.sin(a)*Math.cos(b),.8+10*Math.sin(b),.06-10*Math.cos(a)*Math.cos(b));
    camera.up.set(-Math.sin(a)*Math.sin(b),Math.cos(b),Math.cos(a)*Math.sin(b));
    camera.lookAt(0,.8,.06);
    fill.position.set(Math.sin(a),.03,-Math.cos(a));
    floor.visible = !selected || selected === '3/4';
    renderer.render(studio,camera);
  }
  return {reset:()=>angle('3/4'), render};
}
