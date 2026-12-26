import {receiveClouds} from '../atmosphere/CloudShadows'
import * as T from 'three'
import type {Game} from '../../engine/Game'
import {makeTruck,makeWheel,rideHeight} from '../../../pickup.js'
import {pickupScale,mountHeight,exhaust} from './VehicleConfig'

export class VisualVehicle {
  readonly roofAccessoryRoot=new T.Group()
  readonly accentMat=new T.MeshBasicMaterial({color:0xffba39})
  bodyMat!:T.Material
  get trimMat(){return this.bodyMat}
  get rollBarMat(){return this.bodyMat}
  get rimMat(){return this.wheelMeshes[0].material}
  chassisVisual=new T.Group()
  lightsGroup=new T.Group()
  antennaRoot=new T.Group()
  wheelMeshes:T.Mesh[]
  constructor(game:Game){
    const root=this.chassisVisual, lights=this.lightsGroup, mast=this.antennaRoot
    root.name="Vehicle chassis"
    game.scene.add(root)
    const truck=makeTruck()
    truck.scale.setScalar(pickupScale)
    truck.position.y=mountHeight-.37+rideHeight*pickupScale
    root.add(truck,lights,mast,this.roofAccessoryRoot)
    const head=new T.MeshStandardMaterial()
    const dirt={value:0}
    truck.traverse(part=>{
      if(part instanceof T.Mesh&&part.geometry.attributes.painted&&!this.bodyMat){
        this.bodyMat=part.material=part.material.clone()
        this.bodyMat.onBeforeCompile=shader=>{
          receiveClouds(game,shader)
          shader.uniforms.uSnowAmount=game.uniforms.uSnowAmount
          shader.uniforms.uDirt=dirt
          shader.vertexShader='varying vec3 vTruck;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTruck=position;')
          shader.fragmentShader='uniform float uSnowAmount,uDirt; varying vec3 vTruck;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
            #include <normal_fragment_begin>
            float upward=smoothstep(.45,.94,dot(normal,viewMatrix[1].xyz));
            float grain=.5+.25*sin(34.*vTruck.x+18.*vTruck.z)+.25*sin(37.*vTruck.z);
            float cover=smoothstep(.0,.74,uSnowAmount-.25*grain);
            float spatter=fract(sin(dot(floor(vTruck.xz*44.+vTruck.y*13.),vec2(72.31,17.11)))*14352.);
            float stain=1.-smoothstep(26.,97.,vTruck.y-24.*grain+22.*spatter);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.084,.035),stain*uDirt*(.45+.48*spatter));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.94,1.),upward*cover);
          `)
        }
      }
      if(part instanceof T.Mesh && part.material.name==='Pickup lamps'){
        head.copy(part.material)
        part.material=head
      }
    })
    const tire=makeWheel()
    tire.scale.multiplyScalar(pickupScale)
    this.wheelMeshes=[tire,tire.clone(),tire.clone(),tire.clone()]
    game.scene.add(...this.wheelMeshes)
    // Soften the gap left by directional shadow bias at the four tire patches.
    const disk=new T.CircleGeometry(.39,16)
    const tint=new T.Float32BufferAttribute(new Float32Array(disk.attributes.position.count*4),4)
    tint.setXYZW(0,.025,.017,.01,.64)
    disk.setAttribute('color',tint)
    const contacts=new T.InstancedMesh(disk,new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false
    }),5)
    contacts.name='Wheel and chassis contact shadows'
    const ground=new T.Vector3(),up=new T.Vector3(),across=new T.Vector3(),long=new T.Vector3()
    const shadowBasis=new T.Matrix4()
    contacts.frustumCulled=false
    const patch=new T.Object3D(),axis=new T.Vector3(0,0,1)
    game.scene.add(contacts)
    mast.position.set(-.675,.39,1.8)
    const rod=new T.Mesh(new T.CylinderGeometry(.012,.029,1.53,6),new T.MeshStandardMaterial({color:0x262a33}))
    rod.position.y=.76
    const tip=new T.Mesh(new T.SphereGeometry(.07,8,6),this.accentMat)
    tip.position.y=1.54
    mast.add(rod,tip)
    const brake=new T.MeshBasicMaterial(),reverse=new T.MeshBasicMaterial(),boost=new T.MeshBasicMaterial()
    const glow=new T.MeshBasicMaterial({color:0xffde94,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
    function light(shape:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
      const mesh=new T.Mesh(shape,mat)
      mesh.position.set(x,y,z)
      lights.add(mesh)
      return mesh
    }
    for(const s of [-1,1]){
      light(new T.BoxGeometry(.094,.14,.01),brake,s*.664,.192,2.065)
      light(new T.BoxGeometry(.094,.062,.01),reverse,s*.664,.08,2.057)
      light(new T.CylinderGeometry(.12,1.12,6,14,1,true),glow,s*.59,-.2,-4.88).rotation.x=-1.47
    }
    light(new T.TorusGeometry(.05,.014,6,12),boost,...exhaust)
    const spot=new T.SpotLight(0xffe5ba,0,22,.55,.66,1.6)
    spot.position.set(0,.66,-2.1)
    spot.target.position.set(0,-1,-10)
    lights.add(spot,spot.target)
    const ring=light(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide}),0,2,0)
    ring.name="Horn wave"
    ring.rotation.x=-Math.PI/2
    const v=game.car,last=new T.Vector3(),acc=new T.Vector3(),q=new T.Quaternion()
    const spring=new T.Vector2(),rate=new T.Vector2()
    const turns=Array.from({length:49},(_,i)=>new T.Vector3(.075*Math.cos(i*.7854),i/48,.075*Math.sin(i*.7854)))
    const coils=new T.InstancedMesh(new T.TubeGeometry(new T.CatmullRomCurve3(turns),48,.016,5),
      new T.MeshStandardMaterial({color:0xe68534,metalness:.39}),4)
    coils.name='Suspension coils'
    coils.frustumCulled=false
    root.add(coils)
    const strut=new T.Matrix4()
    let pulse=0
    game.ticker.add(8,dt=>{
      const alpha=game.physics.alpha
      root.position.copy(v.position)
      acc.subVectors(v.velocity,last).applyQuaternion(q.copy(v.rotation).invert()).clampLength(0,2)
      last.copy(v.velocity)
      rate.x+=(-spring.x*68-rate.x*7)*dt-acc.z*.49
      rate.y+=(-spring.y*68-rate.y*7)*dt+acc.x*.49
      spring.addScaledVector(rate,dt).clampLength(0,.56)
      mast.rotation.set(.18+spring.x,0,spring.y)
      root.quaternion.copy(v.rotation)
      root.rotateX(spring.x*.16)
      root.rotateZ(spring.y*.22)
      let soil=0
      let touching=0
      up.setScalar(0)
      ground.setScalar(0)
      v.wheels.forEach((w,i)=>{
        const mesh=this.wheelMeshes[i]
        mesh.position.copy(w.mount)
        mesh.position.y-=T.MathUtils.lerp(w.previous,w.length,alpha)
        const base=mesh.position.y+.08
        strut.makeScale(1,Math.max(.12,w.mount.y+.27-base),1)
        strut.setPosition(w.mount.x*.84,base,w.mount.z)
        coils.setMatrixAt(i,strut)
        if(w.contact)soil+=w.surface.mud+w.surface.sand*.42+w.surface.path*(.08+.68*(game.uniforms.uWetness?.value??0))
        if(w.contact&&w.point.y>0){up.add(w.normal);ground.add(w.point);touching++}
        mesh.position.applyQuaternion(v.rotation).add(v.position)
        mesh.quaternion.copy(v.rotation)
        mesh.rotateY(w.steer)
        mesh.rotateX(T.MathUtils.lerp(w.lastRoll,w.roll,alpha))
        patch.position.copy(mesh.position)
        patch.position.addScaledVector(w.normal,.022-w.normal.dot(patch.position)+w.normal.dot(w.point))
        patch.quaternion.setFromUnitVectors(axis,w.normal)
        patch.scale.setScalar(w.contact&&w.point.y>0?1:0)
        patch.updateMatrix()
        contacts.setMatrixAt(i,patch.matrix)
      })
      contacts.count=4
      if(touching>=3){
        up.normalize()
        across.crossVectors(v.forward,up).normalize()
        long.crossVectors(up,across)
        patch.position.copy(ground).divideScalar(touching).addScaledVector(up,.025)
        patch.quaternion.setFromRotationMatrix(shadowBasis.makeBasis(across,long,up))
        patch.scale.set(3.2,5.85,1)
        patch.updateMatrix()
        contacts.setMatrixAt(4,patch.matrix)
        contacts.count=5
      }
      contacts.instanceMatrix.needsUpdate=true
      coils.instanceMatrix.needsUpdate=true
      dirt.value=T.MathUtils.clamp(dirt.value+dt*(soil*v.speed*.0025-(game.uniforms.uRain?.value??0)*.033-(v.position.y<.52?.55:0)),0,1)
      const dark=1-game.uniforms.uDaylight.value
      head.emissiveIntensity=.2+dark*3
      glow.opacity=dark*.067
      spot.intensity=game.settings.quality==='High'?dark*94:0
      brake.color.setHex(v.braking?0xff3421:0xad2f24)
      reverse.color.setHex(v.signedSpeed<-.2?0xffffff:0xb5ae9d)
      boost.color.setHex(v.boosting?0x3efaff:0x45454b)
      pulse=game.inputs.state.honkPressed?1:Math.max(0,pulse-dt*2.2)
      ring.visible=pulse>0
      ring.scale.setScalar(2.4*(1-pulse))
      ring.material.opacity=pulse
      root.scale.y=1+Math.sin(pulse*Math.PI*2)*pulse*.15
      root.position.y+=Math.sin(pulse*Math.PI)*.18
    })
  }
}

