import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js'
import R from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'

const tags=['PhysicalFixed','PhysicalDynamic','InteractivePoint','Respawn','NoShadow','EmissiveNight','Box'] as const
function classify(node:T.Object3D){
 let name=node.name.replace(/\.\d+$/,'')
 const flags=new Set<string>()
 let found=true
 while(found){
  found=false
  for(const tag of tags){
   const next=name.replace(new RegExp('^'+tag+'|'+tag+'$','i'),'')
   if(next!==name){
    name=next.replace(/^[_ .-]+|[_ .-]+$/g,'')
    flags.add(tag);found=true
   }
  }
 }
 return {flags,id:String(node.userData.id||name||node.uuid),node}
}
export class GlbSceneParser{
 constructor(private game:Game){}
 async load(url:string){
  const draco=new DRACOLoader().setDecoderPath('/draco/')
  try{
   const {scene}=await new GLTFLoader().setDRACOLoader(draco).loadAsync(url)
   return this.parse(scene)
  }finally{draco.dispose()}
 }
 test(){
  const mock=new T.Group()
  for(const name of ['DockPhysicalFixedBox','PhysicalDynamic_Crate','SpotInteractivePoint','RespawnHome','HullNoShadow','LED_EmissiveNight']){
   mock.add(Object.assign(new T.Mesh(new T.BoxGeometry()),{name}))
  }
  const counts=this.parse(mock,true)
  if(tags.some(t=>counts[t]!==1))throw Error('GLB tag validation failed')
  console.info('GLB tags',JSON.stringify(counts))
  return counts
 }
 parse(root:T.Object3D,dry=false){
  const game=this.game
  const entries:ReturnType<typeof classify>[]=[]
  const counts:Record<string,number>={}
  root.traverse(node=>{
   const entry=classify(node)
   for(const tag of entry.flags)counts[tag]=(counts[tag]??0)+1
   entries.push(entry)
  })
  if(dry)return counts
  game.scene.add(root)
  root.updateMatrixWorld(true)
  const lights:T.MeshStandardMaterial[]=[]
  for(const {node,flags,id} of entries){
   if(!flags.size)continue
   const p=node.getWorldPosition(new T.Vector3())
   if(flags.has('Respawn'))game.car.recovery.named.set(id,p)
   if(flags.has('InteractivePoint')){
    const normal=node.getWorldDirection(new T.Vector3())
    game.points.register({id,zone:node.userData.zone||root.name||'Imported',pad:p,normal,width:4,
     focusLookAt:p.clone().addScaledVector(normal,-4.2).add(new T.Vector3(0,2,0)),
     item:{title:id,summary:'',tags:[],...node.userData}})
   }
   node.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    if(flags.has('NoShadow'))m.castShadow=m.receiveShadow=false
    if(flags.has('EmissiveNight')){
     const glow=(mat:T.Material)=>{
      if(!(mat instanceof T.MeshStandardMaterial))return mat
      const copy=mat.clone()
      if(!copy.emissive.getHex())copy.emissive.copy(copy.color)
      lights.push(copy)
      return copy
     }
     m.material=Array.isArray(m.material)?m.material.map(glow):glow(m.material)
    }
   })
   if(!flags.has('PhysicalDynamic')&&!flags.has('PhysicalFixed'))continue
   const box=new T.Box3().setFromObject(node,true)
   if(box.isEmpty())continue
   const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()).max(new T.Vector3(.01,.01,.01))
   if(flags.has('PhysicalDynamic')){
    const pivot=new T.Group()
    pivot.position.copy(center)
    pivot.attach(node)
    game.props.register(id,pivot,size,node.userData.mass)
   }else if(flags.has('Box')){
    game.physics.world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2).setTranslation(center.x,center.y,center.z))
   }else node.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    const points=geo.attributes.position
    const indices=geo.index?.array??Array.from({length:points.count},(_,i)=>i)
    game.physics.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(points.array),new Uint32Array(indices)))
    geo.dispose()
   })
  }
  if(lights.length)game.ticker.add(8,()=>{for(const light of lights)light.emissiveIntensity=1-game.uniforms.uDaylight.value})
  return counts
 }
}
