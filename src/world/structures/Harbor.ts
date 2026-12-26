import {shipping} from './Shipping'
import * as T from 'three'
import { ColliderDesc } from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import { Structure, lampGlass, windowGlass as glass, solid, type Point } from './Structure'
import { jetty } from './CoastalPier'

// Tide Station's workshop and lighthouse share a local datum at the high-water quay.
const tau = 2 * Math.PI
const ivory = 0xffefcb, chalk = 0xfffbec, iron = 0x263f44
const red = 0xd84d31, oxide = 0x9f3827, tile = 0xec7846, brass = 0xf4b548
const marine = 0x20737a, mint = 0x76bfb1
const timber = 0x975c3f, planks = 0xcb9261, slate = 0x606961

function lifebuoy(model: Structure, x: number, y: number, z: number, radius: number) {
  function point(angle: number, r: number): Point {
    return [x+r*Math.cos(angle),y+r*Math.sin(angle),z]
  }
  for (let i=0;i<16;i++) {
    const a = i*tau/16, b = (i+1)*tau/16
    model.quad(i%4===0 ? chalk : red,point(a,radius),point(b,radius),
      point(b,radius*.58),point(a,radius*.58))
  }
}

function balcony(model: Structure, x: number, y: number, z: number, radius: number, count: number) {
  function point(i: number, h: number): Point {
    return [x+Math.sin(i*tau/count)*radius,y+h,z+Math.cos(i*tau/count)*radius]
  }
  for (let i=0;i<count;i++) {
    model.beam(point(i,0),point(i,.61),.05,iron)
    for(const h of [.22,.61]) model.beam(point(i,h),point(i+1,h),.047,iron)
  }
}

function gable(model: Structure, x: number, z: number, width: number, depth: number, y: number, rise: number) {
  for (const sign of [-1,1]) {
    const end = z+sign*depth/2
    model.triangle(red,[x-width/2,y,end],[x,y+rise,end],[x+width/2,y,end])
    const eave = x+sign*(width/2+.25)
    const far = z-depth/2-.33, near = z+depth/2+.33
    const a = sign>0 ? far : near, b = sign>0 ? near : far
    model.quad(red,[x,y+rise,a],[x,y+rise,b],[eave,y-.09,b],[eave,y-.09,a])
    model.beam([x,y+rise,near],[eave,y-.09,near],.18,ivory)
    model.beam([eave,y-.09,far],[eave,y-.09,near],.16,oxide)
    for(let i=0;i<=10;i++) {
      const line = far+i*(near-far)/10
      model.beam([x,y+rise+.02,line],[eave,y-.07,line],.052,tile)
    }
  }
  model.box(x,y+rise+.035,z,.19,.16,depth+.87,oxide)
}

function boathouse(model: Structure) {
  // Raised boat shed with an open front bay and its own covered side workshop.
  const front = -4.3
  model.box(0,.1,-7,7.12,.2,5.8,slate)
  model.box(-.93,1.89,-7.15,4.84,3.42,5.22,iron)
  for (const x of [-2.88,1.02]) {
    model.box(x,1.9,-7,.94,3.66,5.4,marine)
    for (let i=-1;i<=1;i++) model.box(x+i*.24,1.92,front,.045,3.46,.04,mint)
    for (const d of [-.43,.43]) model.box(x+d,1.92,front+.035,.13,3.6,.12,ivory)
  }
  model.box(-.93,3.52,-7,4.84,.44,5.42,marine)
  model.box(-.93,3.29,front+.05,4.84,.18,.19,ivory)
  model.box(-.93,3.73,front+.04,4.88,.14,.17,ivory)
  gable(model,-.93,-7,4.84,5.4,3.74,1.67)
  model.box(-.93,4.35,front+.018,.91,.72,.12,ivory)
  model.box(-.93,4.35,front+.09,.77,.57,.051,glass)
  model.box(-.93,4.35,front+.14,.07,.59,.05,ivory)
  model.box(-.93,4.35,front+.14,.78,.07,.05,ivory)
  lifebuoy(model,-2.86,1.74,front+.17,.38)

  // Tender on cradles inside the bay.
  for (const s of [-1,1]) {
    const x = -.93+s*1.17
    model.beam([-.93,.29,-4.07],[x,1.35,-4.07],.15,timber)
    model.quad(red,[-.93,.57,-3.66],[x,1.35,-4.77],[x,1.66,-4.77],[-.93,1.86,-3.66])
    model.beam([x,1.66,-4.77],[-.93,1.86,-3.66],.12,ivory)
    model.beam([x,1.34,-4.76],[-.93,1.54,-3.65],.11,marine)
  }
  model.box(-.93,1.97,-4.5,1.26,.6,.36,ivory)
  model.box(-.93,2.05,-4.3,.99,.29,.08,glass)
  model.box(-.93,2.31,-4.53,1.49,.1,.76,marine)
  model.box(-.93,2.56,-4.45,.075,.49,.08,iron)
  model.box(-.93,2.84,-4.45,.2,.14,.16,brass)

  model.box(2.48,1.49,-7.02,1.97,2.7,5.27,ivory)
  model.box(2.48,1.29,-4.36,1.04,2.21,.14,marine)
  model.box(2.48,1.74,-4.28,.78,.76,.06,glass)
  model.box(2.48,2.59,-4.17,1.67,.12,.97,red)
  for (const z of [-5.43,-7.11,-8.79]) {
    model.box(3.49,1.67,z,.11,1.4,1.28,marine)
    model.box(3.55,1.67,z,.08,1.21,1.09,glass)
    model.box(3.61,1.67,z,.07,1.21,.08,ivory)
    model.box(3.61,1.67,z,.07,.08,1.11,ivory)
    model.box(3.61,.96,z,.24,.1,1.37,timber)
  }
  model.quad(oxide,[1.45,3.52,-9.87],[1.45,3.52,-4.1],[3.78,2.78,-4.1],[3.78,2.78,-9.87])
  model.box(3.77,2.76,-6.98,.12,.15,5.87,tile)
  for (let i=0;i<9;i++) {
    const z = -4.13-i*.71
    model.beam([1.47,3.54,z],[3.78,2.8,z],.055,tile)
  }
  model.box(1.91,3.69,-8.41,.59,2,.62,ivory)
  model.box(1.91,4.71,-8.41,.69,.19,.72,red)
  model.box(1.91,4.86,-8.41,.55,.12,.55,iron)
  // Square glazed cupola with a small pennant.
  model.box(-.93,5.47,-7.75,1.04,1.36,1.04,ivory)
  for (const s of [-1,1]) {
    model.box(-.93+s*.53,5.8,-7.75,.05,.48,.78,glass)
    model.box(-.93,5.8,-7.75+s*.53,.78,.48,.05,glass)
  }
  model.drum(-.93,6.39,-7.75,0,.97,.55,red,4)
  model.beam([-.93,6.6,-7.75],[-.93,7.53,-7.75],.064,iron)
  model.triangle(brass,[-.93,7.5,-7.75],[-.93,7.09,-7.75],[.18,7.27,-7.83])
}

function lighthouse(model: Structure) {
  const x = 21, z = -7
  model.drum(x,.22,z,2.46,2.66,.44,slate,16)
  for (let i=0;i<5;i++) {
    const r = 2.26-i*.237
    model.drum(x,1.27+i*1.7,z,r-.237,r,1.7,i%2 ? red : ivory,16)
    if (i>0) {
      const a = (i-2)*.44
      model.box(x+(r-.12)*Math.sin(a),1.27+i*1.7,z+(r-.12)*Math.cos(a),.37,.73,.15,iron,a)
    }
  }
  model.box(x,1.41,-4.97,1.05,2.08,.43,marine)
  model.box(x,2.46,-4.99,1.44,.19,.72,iron)
  model.box(x,.14,-4.29,1.68,.28,1.1,slate)
  model.box(x,.34,-4.64,1.51,.22,.79,slate)
  model.drum(x,8.97,z,1.79,1.1,.44,ivory,16)
  model.drum(x,9.27,z,1.82,1.82,.18,iron,16)
  balcony(model,x,9.35,z,1.74,16)
  model.drum(x,9.57,z,1.04,1.12,.44,red,12)
  model.drum(x,10.42,z,.91,.91,1.33,lampGlass,12)
  for (let i=0;i<12;i++) {
    const a = tau*i/12
    model.box(x+.92*Math.sin(a),10.41,z+.92*Math.cos(a),.07,1.33,.07,iron)
  }
  model.drum(x,11.07,z,1.21,1.21,.16,iron)
  model.drum(x,11.57,z,.19,1.26,.91,red)
  model.drum(x,12.42,z,.046,.06,1.01,iron,6)
  model.drum(x,12.95,z,.1,.16,.21,brass,8)
}

function sailboat(game: Game, x: number, z: number, yaw: number, size: number, color: number) {
  const boat = new Structure()
  for (const s of [-1,1]) {
    const edge: Point[] = [[s*.66,.2,-1.72],[s*.77,.24,.59],[0,.51,2.2]]
    for (let i=1;i<edge.length;i++) {
      const a = edge[i-1], b = edge[i]
      boat.quad(color,a,b,[b[0]*.55,-.25,b[2]*.88],[a[0]*.55,-.25,a[2]*.88])
      boat.beam(a,b,.09,ivory)
    }
    boat.triangle(planks,edge[0],edge[1],[0,.24,-1.72])
    boat.triangle(planks,edge[1],edge[2],[0,.24,-1.72])
  }
  boat.box(0,.08,-1.71,1.34,.32,.09,color)
  boat.box(0,.48,-.66,1.08,.49,1.43,ivory)
  boat.box(0,.65,-.66,1.13,.17,1.47,glass)
  boat.box(0,.78,-.66,1.21,.09,1.58,ivory)
  boat.beam([0,.3,.15],[0,4.98,.15],.077,timber)
  // A curved mainsail with a painted band and a smaller foresail.
  boat.triangle(chalk,[0,4.8,.09],[-.3,2.29,-1.29],[-.12,2.29,.09])
  boat.quad(color,[-.3,2.29,-1.29],[-.36,2.04,-1.43],[-.14,2.04,.09],[-.12,2.29,.09])
  boat.quad(chalk,[-.36,2.04,-1.43],[-.31,1.23,-1.86],[0,1.21,.09],[-.14,2.04,.09])
  boat.beam([-.31,1.23,-1.86],[0,1.21,.09],.066,timber)
  boat.beam([0,4.96,.15],[0,.51,2.2],.021,iron)
  boat.triangle(ivory,[0,4.29,.21],[.39,.79,1.98],[0,.79,.21])
  boat.triangle(color,[0,5,.15],[0,4.61,.15],[0,4.78,-.78])
  const mesh = boat.mesh(game,'Moored sailboat')
  mesh.position.set(x,0,z)
  mesh.rotation.y = yaw
  mesh.scale.setScalar(size)
  for (const [offset,r] of [[-1.05,.55],[-.3,.65],[.53,.67],[1.23,.4]]) {
    game.foam.add(x+offset*size*Math.sin(yaw),z+offset*size*Math.cos(yaw),r*size)
  }
  return mesh
}

function gulls(game: Game, voyage: ReturnType<typeof shipping>) {
  const body = new Structure(), wing = new Structure()
  body.stone(0,0,0,.15,.14,.38,chalk)
  body.stone(0,.075,.32,.125,.12,.15,chalk)
  body.box(0,.05,.52,.09,.07,.19,brass)
  for(const s of [-1,1]) body.box(.104*s,.1,.36,.035,.04,.045,iron)
  body.quad(chalk,[-.09,0,-.2],[.09,0,-.2],[.22,.07,-.59],[-.22,.07,-.59])
  wing.quad(0xd6e2e7,[0,0,-.17],[0,0,.17],[.56,.15,.21],[.64,.14,-.1])
  wing.quad(chalk,[.56,.15,.21],[.64,.14,-.1],[.94,.08,-.21],[.89,.09,.035])
  wing.triangle(iron,[.89,.09,.035],[.94,.08,-.21],[1.21,-.02,-.29])
  const bird = body.mesh(game,'Harbor gull',false)
  const right = wing.mesh(game,'Wing',false), left = right.clone()
  left.scale.x = -1
  bird.add(right,left)
  const flock = [bird,bird.clone(),bird.clone(),bird.clone(),bird.clone()]
  game.scene.add(...flock.slice(1))
  let nextCall = 0
  return (t:number) => {
    let closest = bird, distance = Infinity
    const audio = game.audio
    const audible = audio?.mixer?.harbor.gain.value
    for(const [i,gull] of flock.entries()){
      const speed = i%2 ? -.32 : .28
      const a = t*speed+i*2.4, rx = 9+i*1.6, rz = 5+i*.93
      const rise = t*.68+i*3
      gull.position.set(6+rx*Math.sin(a),6.4+i*1.25+1.05*Math.sin(rise),94+rz*Math.cos(a))
      let dx = rx*Math.cos(a)*speed, dz = -rz*Math.sin(a)*speed
      if(i<3 && voyage.phase>55){
        const follow=T.MathUtils.smoothstep(voyage.phase,55,61)*(1-T.MathUtils.smoothstep(voyage.phase,68,78))
        const x=gull.position.x,z=gull.position.z
        gull.position.x=T.MathUtils.lerp(x,voyage.x+4*Math.sin(a),follow)
        gull.position.z=T.MathUtils.lerp(z,Math.min(139,voyage.z)-4-i*1.8+2*Math.cos(a),follow)
        if(t>0&&gull.userData.last){
          dx=gull.position.x-gull.userData.last.x
          dz=gull.position.z-gull.userData.last.z
          const rate=1/Math.max(.001,t-gull.userData.last.t)
          dx*=rate;dz*=rate
        }
      }
      const last=gull.userData.last??={}
      last.x=gull.position.x;last.z=gull.position.z;last.t=t
      const v = Math.hypot(dx,dz)
      gull.rotation.set(-Math.atan2(.714*Math.cos(rise),v),Math.atan2(dx,dz),
        -Math.atan2(rx*rz*speed**3,9.81*v),'YXZ')
      const effort = T.MathUtils.smoothstep(Math.cos(rise),-.15,.7)
      const flap = .08+effort*.54*Math.sin(t*(13+i*.6)+i)
      gull.children[0].rotation.z = flap
      gull.children[1].rotation.z = -flap
      if(audible && t>=nextCall){
        const d = gull.position.distanceTo(game.car.position)
        if(d<distance){ closest=gull; distance=d }
      }
    }
    if(!audible){ nextCall=t+.65; return }
    if(t>=nextCall){
      audio.play('gull',1-.65*T.MathUtils.smoothstep(distance,7,30),1,closest.position)
      nextCall=t+8+Math.random()*10
    }
  }
}


function crate(model: Structure, x: number, y: number, z: number) {
  model.box(x,y+.44,z,.85,.88,.85,planks)
  for (const sign of [-1,1]) {
    const edge = z+sign*.413
    model.beam([x-.38,y+.06,edge],[x+.38,y+.81,edge],.086,timber)
    model.beam([x+.38,y+.06,edge],[x-.38,y+.81,edge],.086,timber)
    for (const dx of [-.4,.4]) {
      model.box(x+dx,y+.44,edge,.11,.9,.11,timber)
      model.box(x+dx,y+.44,z,.11,.11,.88,timber)
    }
    for (const h of [.062,.82]) model.box(x,y+h,edge,.87,.095,.11,timber)
  }
}

function cargo(game: Game, model: Structure) {
  for (const [x,z] of [[-2,81.34],[-1.03,81.34],[-2,82.31],[16.9,82.06],[17.87,82.06]]) {
    crate(model,x,1.65,z)
    game.terrain.shadeGround(x,z,1.2,.74)
    const pair = x===-2 && z<82 || x===17.87
    if (pair) crate(model,x,2.55,z)
    const height = pair ? 1.8 : .9
    solid(game,[x,1.65+height/2,z],[.91,height,.91])
  }

  for (const [x,z] of [[-7.93,78.39],[-7.95,79.28],[-8.71,78.8],[19.91,78.96],[20.46,79.72]]) {
    model.drum(x,2.15,z,.397,.397,1,timber)
    game.terrain.shadeGround(x,z,1,.74)
    for (const band of [1.79,2.53]) model.drum(x,band,z,.418,.418,.104,iron)
    model.drum(x,2.67,z,.326,.326,.044,planks)
    const barrel=game.physics.world.createCollider(ColliderDesc.cylinder(.5,.406).setTranslation(x,2.15,z))
    game.physics.audioMaterial?.set(barrel.handle,'wood')
  }
}

// The landward side is the first face of the workshop visible on the approach.
function backWindows(model: Structure) {
  model.box(-4.93,3.61,74.18,4.86,3.72,.16,marine)
  model.box(-4.93,5.38,74.06,4.98,.14,.18,ivory)
  for (let i=0;i<3;i++) {
    const x = -6.42+1.5*i
    model.box(x,3.81,74.04,1.24,1.57,.17,ivory)
    model.box(x,3.81,73.93,1.09,1.44,.075,glass)
    model.box(x,3.81,73.87,1.11,.08,.065,ivory)
    model.box(x,3.81,73.87,.075,1.47,.065,ivory)
    model.box(x,3.03,73.91,1.32,.116,.33,timber)
  }
}

function pennants(model: Structure) {
  const colors = [red,chalk,marine,brass,chalk]
  const point = (u: number): Point => [
    -.36+12.77*u, 6.24 - .94*Math.sin(Math.PI*u), 79.36+u*2.57,
  ]
  model.box(-.36,3.97,79.36,.15,4.89,.15,timber)
  const count = 18
  for (let j=0;j<count;j++) {
    const p = point((j+.5)/count)
    model.beam(point(j/count),point((j+1)/count),.031,timber)
    model.triangle(colors[j%colors.length],point((j+.106)/count),
      [p[0]-.061,p[1]-.57,p[2]+.156],point((j+.894)/count))
  }
}

function buoy(game: Game, model: Structure, x: number, z: number, color: number) {
  model.drum(x,.095,z,.29,.47,.58,color,8)
  model.drum(x,.42,z,.25,.301,.14,ivory,8)
  model.drum(x,.56,z,.18,.25,.16,color,8)
  model.drum(x,.86,z,.047,.076,.67,iron,6)
  model.drum(x,1.21,z,.098,.119,.19,lampGlass,6)
  game.foam.add(x,z,.36)
}

// Fade across the beam as well as along it, without a sixth dynamic light.
function beacon(game: Game) {
  const geometry = new T.CylinderGeometry(.47,3.92,38,24,1,true)
    .translate(0,-19,0).rotateX(-Math.PI/2)
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uDaylight: game.uniforms.uDaylight },
    vertexShader: `
      varying vec3 vNormal, vToEye;
      varying float vAlong;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position,1.);
        vNormal = normalMatrix * normal;
        vToEye = -eye.xyz;
        vAlong = uv.y;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float uDaylight;
      varying vec3 vNormal, vToEye;
      varying float vAlong;
      void main() {
        float across = max(0., dot(normalize(vNormal),normalize(vToEye)));
        float power = (1. - uDaylight) * vAlong * vAlong * across;
        gl_FragColor = vec4(1.,.69,.31,.34 * power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const beam = new T.Mesh(geometry,material)
  beam.name = 'Rotating harbor light'
  beam.position.set(17,12.07,77)
  game.scene.add(beam)
  game.ticker.add(10,() => {
    beam.visible = game.uniforms.uDaylight.value < .99
    beam.rotation.y = .53 * game.uniforms.uTime.value
  })
}

export class Harbor {
  constructor(game: Game) {
    const village = new Structure()
    boathouse(village)
    lighthouse(village)
    village.mesh(game,'Tide Station • Boat works and lighthouse').position.set(-4,1.65,84)
    beacon(game)
    solid(game,[-4,3.5,77],[7.12,3.7,5.8])
    game.terrain.shadeGround(17,77,4.9,.88)
    for (const x of [-6.2,-4,-1.8]) game.terrain.shadeGround(x,77,3.4,.85,5.2)
    const tower=game.physics.world.createCollider(ColliderDesc.cylinder(4.56,2.32).setTranslation(17,6.21,77))
    game.physics.audioMaterial?.set(tower.handle,'stone')

    const docks = new Structure()
    backWindows(docks)
    for (const x of [-5,14.5]) jetty(game,docks,x,1.8,8.4)
    cargo(game,docks)
    const voyage=shipping(game,docks)
    pennants(docks)
    for (const [x,z,color] of [[-8,96,red],[.47,101,red],[8.1,101,marine],[19,95,marine]]) {
      buoy(game,docks,x,z,color)
    }
    docks.mesh(game,'Working waterfront')

    const boats = [
      sailboat(game,-2.73,89.43,-.14,1.18,red),
      sailboat(game,-10.8,93.13,.2,1.09,marine),
      sailboat(game,16.27,102,-.93,1.6,red),
    ]
    const updateGulls = gulls(game,voyage)
    game.ticker.add(10,() => {
      const t = game.uniforms.uTime.value
      boats.forEach((boat,i) => {
        boat.position.y = .075+.066*Math.sin(t*1.52+i*4)
        boat.rotation.z = .047*Math.sin(t*1.26+i)
        boat.rotation.x = .022*Math.cos(t*1.12+i)
      })
      updateGulls(t)
    })
  }
}
