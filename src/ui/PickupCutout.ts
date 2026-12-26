import * as T from 'three'
import {makeWheel,rideHeight,wheelLocations} from '../../pickup.js'
import type {Game} from '../engine/Game'

// Snapshot the already-painted local body once, without its suspension or world rotation.
export function pickupCutout(game:Game){
 const scene=new T.Scene()
 const truck=game.scene.getObjectByName('Original orange pickup')!.clone()
 truck.scale.setScalar(1)
 truck.position.set(0,0,0)
 truck.quaternion.identity()
 for(const [x,z] of wheelLocations){
  const wheel=makeWheel()
  wheel.position.set(x,-rideHeight,z)
  truck.add(wheel)
 }
 const sun=new T.DirectionalLight(0xfff6df,2)
 sun.position.set(-4,8,-5)
 scene.add(truck,sun,new T.HemisphereLight(0xffffff,0xffdeaf,1.65))
 const camera=new T.OrthographicCamera(-1,1,1.9,-1.9,.1,20)
 camera.up.set(0,0,-1)
 camera.position.y=6
 camera.lookAt(0,0,0)
 const canvas=document.createElement('canvas')
 const w=canvas.width=120,h=canvas.height=228
 const ctx=canvas.getContext('2d')!
 const image=ctx.createImageData(w,h)
 const renderer=game.renderer.instance
 const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
 const previous=renderer.getRenderTarget()
 const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 try{
  renderer.setRenderTarget(target)
  renderer.setClearColor(0,0)
  renderer.render(scene,camera)
  const pixels=new Uint8Array(w*h*4)
  renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
  for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
  ctx.putImageData(image,0,0)
 }finally{
  renderer.setRenderTarget(previous)
  renderer.setClearColor(color,alpha)
  target.dispose()
 }
 return canvas
}
