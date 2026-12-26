import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,solid,grain,honey,iron,lampGlass} from '../structures/Structure'
import {getTerrainHeight,random} from '../terrain/TerrainMath'

export function court(game:Game,frame:Structure){
 const landing=new Structure()
 let m=frame
 const rng=random(428)
 const ground=getTerrainHeight
 // Split rails and a pair of reading benches on the water side.
 for(const x of [6.25,10.9]){
  m=x===6.25?landing:frame
  const z=14.1,y=ground(x,z)
  for(const s of [-1,1]){
   m.box(x+s*1.43,y+.69,z,.16,1.74,.19,iron)
   m.box(x+s*1.43,y+.23,z+.43,.16,.58,.84,iron)
  }
  for(let j=0;j<3;j++){
   m.box(x,y+.87+j*.29,z,3.3,.226,.12,j%2?honey:0xdb9050)
   m.box(x,y+.55,z+.23+j*.245,3.34,.11,.225,honey)
  }
  solid(game,[x,y+.71,z+.26],[3.37,1.43,.87])
  game.terrain.shadeGround(x,z+.45,3,.62,1.18)
 }
 for(const [x,z,h] of [[4.05,16.1,2.3],[12.85,15.42,1.12],[3.65,11.6,1.38],[17.86,18.95,1.05]]){
  m=x===4.05?landing:frame
  const y=ground(x,z)
  m.box(x,y+h/2,z,.17,h,.17,iron)
  m.box(x,y+.2,z,.42,.42,.42,grain)
  m.box(x,y+h+.39,z,.56,.75,.56,lampGlass)
  for(const s of [-1,1]){
   m.box(x,y+h+.39+s*.4,z,.81,.104,.81,iron)
   for(const a of [-1,1])m.box(x+s*.292,y+h+.38,z+a*.292,.077,.83,.077,iron)
   m.beam([x+s*.29,y+h+.02,z+.311],[x-s*.29,y+h+.71,z+.311],.055,grain)
  }
  m.drum(x,y+h+.97,z,.07,.57,.34,0x9f4126,4)
  solid(game,[x,y+h*.5,z],[.29,h,.29])
  game.terrain.shadeGround(x,z,.9,.62)
  const light=new T.PointLight(0xff9c41,0,4,1.65)
  light.position.set(x,y+h+.24,z+.48)
  game.scene.add(light)
  game.ticker.add(10,()=>{
   const near=game.camera.instance.position.distanceToSquared(light.position)<1600
   light.intensity=near?4.5+6*(1-game.uniforms.uDaylight.value):0
  })
 }
 // Flowering trees and sprays of blossom along the edge of the landing.
 const crown=new T.IcosahedronGeometry(1,0)
 for(const [x,z,height,tone] of [[7.8,12.55,3.86,0xff739b],[18.85,14.15,4.66,0xeeb837],[-4.9,16,3.1,0xf9854e],[15,29.5,2.35,0xf68398]]){
  m=x===7.8?landing:frame
  const y=ground(x,z)
  m.drum(x,y+height/2,z,.14,.29,height,grain,8)
  solid(game,[x,y+height*.45,z],[.42,height*.93,.42])
  game.terrain.shadeGround(x,z,3.2,.5)
  for(let i=0;i<10;i++){
   const dx=Math.sin(i*2.4)*Math.sqrt(i)*.64,dz=Math.cos(i*2.4)*Math.sqrt(i)*.53
   const cy=y+height+1.22-i*.18
   m.beam([x,y+height*.42,z],[x+dx,cy,z+dz],.136,grain)
   const color=new T.Color(tone).offsetHSL(.03*rng(),-.09,-.11+.19*rng())
   m.place(crown,color.getHex(),new T.Vector3(x+dx,cy,z+dz),new T.Vector3(1.21,1.03,1.16))
   for(let k=0;k<24;k++){
    const phi=rng()*6.283,r=.8+rng()*.49,dy=rng()*1.6-.8
    const size=.13+rng()*.29
    m.place(crown,color.clone().offsetHSL(rng()*.03,0,.22*rng()-.03).getHex(),
      new T.Vector3(x+dx+r*Math.cos(phi),cy+dy,z+dz+r*Math.sin(phi)),new T.Vector3(size,size*.83,size))
   }
  }
 }
 crown.dispose()
 const props=landing.mesh(game,'Landing garden')
 props.material.stencilWrite=true
 props.material.stencilRef=1
 props.material.stencilZPass=T.ReplaceStencilOp
 m=frame
 for(let j=0;j<4900;j++){
  const x=rng()*23-4,z=11.6+rng()*18
  const radius=Math.hypot((x-7.8)*.73,(z-21.4)*1.14)
  if(radius<6.48||radius>10.6||Math.abs(x)<3.28||Math.abs(z-18)<2.5&&x>13)continue
  const h=.23+rng()*.54,y=ground(x,z)
  const color=[0x819638,0x6aa53b,0xc8cc4b,0x579447][j%4]
  m.triangle(color,[x-.12,y-.05,z],[x+.11,y-.05,z],[x+.19*rng(),y+h,z+.13])
  if(j%11===0)m.drum(x,y+h,z,.078,.055,.083,j%3?0xffede3:0xffb945,5)
 }
}
