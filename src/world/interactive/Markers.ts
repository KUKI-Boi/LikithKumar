import * as T from 'three'
import {lookout} from '../structures/LookoutSite'
import type {Game} from '../../engine/Game'
import {getDriveableHeight,getTerrainNormal} from '../terrain/TerrainMath'

// Vertex colors keep the small facets readable in daylight and at night.
function crystal(){
 const geo=new T.OctahedronGeometry(.34)
 const normals=geo.attributes.normal,colors=[]
 for(let i=0;i<normals.count;i++){
  const light=normals.getX(i)*.5+normals.getY(i)*.35+normals.getZ(i)*.15
  const color=new T.Color(0xc5abff).multiplyScalar(.78+light*.65)
  colors.push(...color.toArray())
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return geo
}
export class Markers{
 private rings=new T.InstancedMesh(new T.RingGeometry(.93,1,56).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xc5a5ff,toneMapped:false,side:T.DoubleSide}),128)
 private gems=new T.InstancedMesh(crystal(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),128)
 private pose=new T.Object3D()
 private pads:{point:T.Vector3,orientation:T.Quaternion,radius:number,glow:number}[]=[]
 private race?:ReturnType<Markers['add']>
 constructor(private game:Game){
  for(const mesh of [this.rings,this.gems]){
   mesh.frustumCulled=false;mesh.count=0;game.scene.add(mesh)
  }
  for(const [x,z] of [[6,82],[54,-5],[31.5,3],[36,6.7]]){
   this.add(new T.Vector3(x,getDriveableHeight(x,z)+.095,z))
  }
  this.add(new T.Vector3(lookout.x,getDriveableHeight(lookout.x,lookout.z-2)+.1,lookout.z-2))
  this.race=this.add(new T.Vector3(),2.45)
  game.ticker.add(8,dt=>this.update(dt))
 }
 add(point:T.Vector3,radius=1.58){
  if(this.pads.length>=this.rings.instanceMatrix.count)throw Error('Pad capacity exceeded')
  const orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),getTerrainNormal(point.x,point.z))
  const pad={point,orientation,radius,glow:0}
  this.pads.push(pad)
  return pad
 }
 private update(dt:number){
  const {car,points,race,time}=this.game,d=this.pose
  this.rings.count=this.gems.count=points.active?0:this.pads.length
  if(points.active)return
  if(this.race&&race){
   const gate=race.gates[race.state==='racing'?(race.index+1)%8:0]
   this.race.point.copy(gate.p);this.race.point.y+=.15
   this.race.orientation.identity()
  }
  this.pads.forEach((pad,i)=>{
   const {point,radius}=pad,isRace=pad===this.race
   const near=car.position.distanceToSquared(point)<15
   pad.glow=T.MathUtils.damp(pad.glow,near?1:0,8,dt)
   const pulse=Math.sin(time.elapsed*2.6+i)
   d.position.copy(point);d.quaternion.copy(pad.orientation)
   d.scale.setScalar(radius*(1+.09*pad.glow+(isRace?.055*pulse:0)))
   d.updateMatrix();this.rings.setMatrixAt(i,d.matrix)
   d.position.y+=(isRace&&race?.state==='racing'?5:2.65)+.14*pulse
   d.rotation.set(0,time.elapsed+i,0)
   d.scale.set(1,1.56,1).multiplyScalar(isRace&&race?.state==='racing'?1.8:1+.2*pad.glow)
   d.updateMatrix();this.gems.setMatrixAt(i,d.matrix)
  })
  this.rings.instanceMatrix.needsUpdate=this.gems.instanceMatrix.needsUpdate=true
 }
}
