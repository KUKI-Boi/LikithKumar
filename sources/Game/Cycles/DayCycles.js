import * as T from 'three';
import {Cycles} from './Cycles.js';

function phase(stop, sky, water, light, strength, ambient) {
  return {stop, properties:{
    sky: new T.Color(sky), water: new T.Color(water), light: new T.Color(light), strength, ambient
  }};
}

export class DayCycles extends Cycles {
  constructor(scene, water) {
    super([
      phase(0, 0xb1e3de, 0x40a7ad, 0xffe3c2, 2.48, 2.03),
      phase(.32, 0xffd3ad, 0x458b9c, 0xffab65, 2.62, 1.91),
      phase(.52, 0x5f829e, 0x265774, 0xa8ceff, 1.46, 1.48),
      phase(.72, 0xf8cdbe, 0x4e959e, 0xffb276, 2.25, 1.94),
      phase(.90, 0xb1e3de, 0x40a7ad, 0xffe3c2, 2.48, 2.03)
    ]);
    scene.background = new T.Color();
    scene.fog = new T.FogExp2(0xb4dad2, .009);
    this.scene = scene;
    this.water = water;
    this.hemi = new T.HemisphereLight(0xfff5e3,0x89aca8,2);
    this.sun = new T.DirectionalLight(0xffdfb4,2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048,2048);
    Object.assign(this.sun.shadow.camera,{left:-40,right:40,top:35,bottom:-35});
    this.sun.shadow.normalBias = .035;
    scene.add(this.hemi,this.sun);
    this.refresh(0);
  }

  refresh(elapsed) {
    const progress = elapsed / 390;
    const values = this.update(progress);
    this.scene.background.copy(values.sky.value);
    this.scene.fog.color.copy(values.sky.value);
    this.water.material.color.copy(values.water.value);
    this.sun.position.set(-22 * Math.cos(progress * Math.PI * 2), 38, 19);
    this.sun.color.copy(values.light.value);
    this.sun.intensity = values.strength.value;
    this.hemi.intensity = values.ambient.value;
  }
}
