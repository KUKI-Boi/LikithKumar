import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {makeTruck,rideHeight} from '../../pickup.js'
import {mountHeight,pickupScale} from '../world/vehicle/VehicleConfig'
import type {Game} from './Game'
import {getDriveableHeight} from '../world/terrain/TerrainMath'

const paint=['#f98b3e','#248bff','#ee397f','#19cc91','#aa62ff','#fed340']
const names=['Orange','Blue','Rose','Mint','Violet','Yellow']
function tint(truck:T.Object3D,hex:string){
  const target=new T.Color(hex)
  truck.traverse(m=>{
    if(!(m instanceof T.Mesh)||!m.geometry.attributes.painted)return
    const original=m.userData.original??=m.geometry
    if(m.geometry!==original)m.geometry.dispose()
    m.geometry=original
    if(hex===paint[0])return
    const geo=m.geometry=original.clone()
    const {painted,color}=geo.attributes
    for(let i=0;i<color.count;i++)if(painted.getX(i)){
      const k=color.getX(i)
      color.setXYZ(i,target.r*k,target.g*k,target.b*k)
    }
  })
}
function remote(game:Game,slot:number,hex=paint[slot]){
  const model=makeTruck(true)
  tint(model,hex)
  model.scale.setScalar(pickupScale)
  model.position.y=mountHeight-.37+rideHeight*pickupScale
  const group=new T.Group()
  group.add(model)
  // One vertex-colored mesh for all distant body parts and wheels.
  group.updateMatrixWorld()
  const positions:number[]=[],colors:number[]=[]
  const p=new T.Vector3()
  model.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    const {position,color}=m.geometry.attributes
    for(let j=0;j<position.count;j++){
      p.fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld)
      positions.push(p.x,p.y,p.z)
      if(m.material.transparent)colors.push(.065,.09,.12)
      else colors.push(color.getX(j),color.getY(j),color.getZ(j))
    }
    if(m.userData.original&&m.geometry!==m.userData.original)m.geometry.dispose()
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.castShadow=mesh.receiveShadow=true
  game.scene.add(mesh)
  return {mesh,slot,hex,target:new T.Vector3(),rotation:new T.Quaternion(),body:null as R.RigidBody|null}
}

export class Multiplayer{
  private settle!:(online:boolean)=>void
  readonly ready=new Promise<boolean>(resolve=>{this.settle=resolve})
  peers=new Map<number,ReturnType<typeof remote>>()
  constructor(game:Game){
    let socket:WebSocket,slot:number|undefined,elapsed=0
    const label=document.querySelector<HTMLElement>('#online')!
    const world=game.physics.world
    const car=game.car
    const remove=(id:number)=>{
      const p=this.peers.get(id)!
      if(p.body)world.removeRigidBody(p.body)
      game.scene.remove(p.mesh)
      p.mesh.geometry.dispose()
      p.mesh.material.dispose()
      this.peers.delete(id)
    }
    car.recovery.safe=point=>{
      for(const dz of [0,5,-5,10,-10])for(const dx of [0,2.45,-2.45,5,-5]){
        const p=point.clone()
        p.x+=dx;p.z+=dz
        if(getDriveableHeight(p.x,p.z)<1)continue
        if([...this.peers.values()].every(peer=>Math.abs(peer.target.x-p.x)>2.4||Math.abs(peer.target.z-p.z)>4.4))return p
      }
      return point
    }
    let shared=false
    const picker=document.querySelector<HTMLInputElement>('#pickup-paint')
    let custom=''
    try{custom=localStorage.getItem('tide-paint')||''}catch{}
    if(!/^#[a-f0-9]{6}$/.test(custom))custom=''
    const repaint=()=>{
      const hex=custom||paint[slot??0]
      tint(game.scene.getObjectByName('Original orange pickup')!,hex)
      label.style.setProperty('--paint',hex)
      if(picker)picker.value=hex
      game.events.dispatchEvent(new Event('paint'))
    }
    if(picker)picker.onchange=()=>{
      custom=picker.value
      try{localStorage.setItem('tide-paint',custom)}catch{}
      repaint()
      if(socket.readyState===1)socket.send(JSON.stringify({paint:custom}))
    }
    // Resolve the saved or assigned paint before StartGate opens.
    const assign=(color:number,online:boolean)=>{
      if(slot!==undefined)return
      slot=color
      repaint()
      this.settle(online)
    }
    const clearPeers=()=>{for(const id of this.peers.keys())remove(id)}
    const connect=()=>{
      const preference=custom?'&body='+encodeURIComponent(custom):''
      socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/harbor?island=1'+(slot===undefined?'':'&paint='+slot)+preference)
      const timeout=setTimeout(()=>{assign(0,false);socket.close()},20000)
      const sync=()=>{
        if(socket.readyState===1)socket.send(JSON.stringify({sync:performance.now()/1000}))
      }
      socket.onopen=sync
      const timer=setInterval(sync,10000)
      document.addEventListener('visibilitychange',sync)
      socket.onmessage=e=>{
        const data=JSON.parse(e.data)
        if(!Array.isArray(data)){
          if(data.climate){
            if(!game.climate)game.settings.autoWeather=true
            const {now,echo,mode,previous,since}=data.climate
            const local=performance.now()/1000
            const delay=echo===undefined?0:(local-echo)/2
            if(delay<1){
              const offset=echo===undefined&&game.climate?game.climate.offset:now+delay-local
              game.climate={offset,mode,previous,since}
            }else sync()
          }
          if(data.paintConflict){
            custom=data.body||''
            try{localStorage.setItem('tide-paint',custom)}catch{}
            repaint()
            game.bus.emit('notice','That paint is taken. Your previous color is active.')
            return
          }
          if(!Number.isInteger(data.slot)||data.slot<0)return
          clearTimeout(timeout)
          if(slot===undefined&&data.body===null)custom=''
          assign(data.slot%paint.length,true)
          if(slot!==data.slot%paint.length)socket.close()
          return
        }
        if(slot===undefined||socket.readyState!==1)return
        if(game.inputs.mode==='start'){clearPeers();return}
        const seen=new Set<number>()
        let overlap=false
        for(const [id,x,y,z,qx,qy,qz,qw,index,hex=paint[index%6]] of data){
          seen.add(id)
          let peer=this.peers.get(id)
          if(peer&&peer.hex!==hex){remove(id);peer=undefined}
          if(!peer){
            peer=remote(game,index%6,hex)
            this.peers.set(id,peer)
            peer.mesh.position.set(x,y,z)
            peer.mesh.quaternion.set(qx,qy,qz,qw).normalize()
            if(index%6<slot&&car.speed<.5&&Math.abs(car.position.x-x)<2.2&&Math.abs(car.position.z-z)<4.2)overlap=true
          }
          peer.target.set(x,y,z)
          peer.rotation.set(qx,qy,qz,qw).normalize()
        }
        for(const id of this.peers.keys())if(!seen.has(id))remove(id)
        if(overlap)car.recovery.reset()
        const text=(custom||names[slot])+' · '+(seen.size+1)+' online'
        if(label.textContent!==text)label.textContent=text
        if(seen.size&&!shared)game.events.dispatchEvent(new Event('shared'))
        shared=seen.size>0
      }
      socket.onclose=()=>{
        clearInterval(timer)
        document.removeEventListener('visibilitychange',sync)
        game.climate=undefined
        clearTimeout(timeout)
        assign(0,false)
        clearPeers()
        label.textContent='Offline'
        setTimeout(connect,2500)
      }
    }
    connect()
    setInterval(()=>{if(game.inputs.mode!=='start'&&document.hidden&&socket.readyState===1)socket.send(JSON.stringify([...car.position.toArray(),...car.rotation.toArray()]))},1000)
    game.ticker.add(2,dt=>{
      if(game.inputs.mode==='start'){clearPeers();return}
      for(const peer of this.peers.values()){
        const {mesh,target,rotation}=peer
        const jump=mesh.position.distanceTo(target)>6
        const t=jump?1:1-Math.exp(-22*dt)
        mesh.position.lerp(target,t)
        mesh.quaternion.slerp(rotation,t)
        if(jump&&peer.body){world.removeRigidBody(peer.body);peer.body=null}
        if(!peer.body){
          mesh.visible=mesh.position.distanceTo(car.position)>2.2
          if(!mesh.visible)continue
          const {x,y,z}=mesh.position
          peer.body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,y,z).setRotation(mesh.quaternion))
          world.createCollider(R.ColliderDesc.cuboid(.93,.375,1.83).setTranslation(0,-.08,0),peer.body)
        }
        peer.body.setNextKinematicTranslation(mesh.position)
        peer.body.setNextKinematicRotation(mesh.quaternion)
      }
      elapsed+=dt
      if(elapsed>.08&&socket.readyState===1&&!document.hidden){
        socket.send(JSON.stringify([...car.position.toArray(),...car.rotation.toArray()]))
        elapsed=0
      }
    })
  }
}
