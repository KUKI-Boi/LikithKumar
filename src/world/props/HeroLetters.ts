import * as T from 'three'
import {HERO_CONFIG} from '../../data/portfolio'
import type {Game} from '../../engine/Game'
import {getTerrainHeight} from '../terrain/TerrainMath'

// Pairs on a six by eight grid, with optional inner contours after spaces.
const paths:Record<string,string>={
 A:'0018586040422220 234336',B:'000858675453625100 25264645 22234342',C:'0008686626226260',
 D:'000848666240 22264642',E:'000868662625454323226260',F:'00086866262545432320',
 G:'000868662622424333356560',H:'000828254548686040432320',I:'00082820',
 J:'000222424626286860',K:'0008282548683460402320',L:'000828226260',
 M:'000818364868604045332520',N:'00082844486860402420',O:'00086860 22264642',
 P:'000868632320 25264645',Q:'0108686352605140 23264643',R:'00086863436040332320 25264645',
 S:'000242430308686626256560',T:'0608686646402026',U:'0008282242486860',
 V:'08283248684020',W:'08182436445868403220',X:'002408283648684460403220',
 Y:'082835486843402023',Z:'00024606086866226260',
 '0':'00086860 22264642','1':'061838302026','2':'000343460608686323226260',
 '3':'000242432325454606086860','4':'03082825454868604043','5':'000242430308686626256560',
 '6':'0008686626256560 22234342','7':'060868402046','8':'00086860 22234342 25264645',
 '9':'0002424303086860 25264645','&':'00031406185856463455654460403120 12232332','-':'03056563'
}
function glyph(letter:string){
 const [outline,...holes]=(paths[letter]??paths['-']).split(' ').map(line=>line.match(/../g)!.map(pair=>new T.Vector2(+pair[0]*.29,+pair[1]*.29)))
 const shape=new T.Shape(outline)
 shape.holes=holes.map(h=>new T.Path(h))
 const geo=new T.ExtrudeGeometry(shape,{depth:.75,bevelSize:.06,bevelThickness:.06,bevelSegments:2}).center()
 const colors=new Float32Array(geo.attributes.position.count*3)
 for(const group of geo.groups){
  const color=new T.Color(group.materialIndex?0xd94338:0xf5f2eb)
  for(let j=group.start;j<group.start+group.count;j++)color.toArray(colors,j*3)
 }
 geo.clearGroups()
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 geo.computeBoundingBox()
 return geo
}
export function decal(game:Game,canvas:HTMLCanvasElement,w:number,h:number){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=game.renderer.instance.capabilities.getMaxAnisotropy()
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}))
 game.scene.add(mesh)
 return mesh
}
export function heroLetters(game:Game){
 const material=new T.MeshStandardMaterial({vertexColors:true})
 const glyphs=Array.from(HERO_CONFIG.letters,letter=>{
  const geo=glyph(letter)
  return {geo,size:geo.boundingBox!.getSize(new T.Vector3())}
 })
 const span=glyphs.reduce((sum,g)=>sum+g.size.x+.24,-.24)
 let offset=-span/2
 const angle=-.53
 glyphs.forEach(({geo,size},i)=>{
  const u=offset+size.x/2
  const x=7.7+Math.cos(angle)*u,z=23.2-Math.sin(angle)*u+u*u*.017
  const mesh=new T.Mesh(geo,material)
  mesh.position.set(x,getTerrainHeight(x,z)+size.y/2+.01,z)
  mesh.rotation.y=angle-u*.03
  mesh.castShadow=mesh.receiveShadow=true
  game.props.register('hero-'+i,mesh,size)
  offset+=size.x+.24
 })
 const canvas=Object.assign(document.createElement('canvas'),{width:2048,height:160})
 const c=canvas.getContext('2d')!
 c.fillStyle='#183c38';c.fillRect(0,0,2048,160)
 c.fillStyle='#fff4d3';c.font='900 81px Arial';c.textAlign='center'
 c.fillText(HERO_CONFIG.subtitle,1024,109,1910)
 const stencil=decal(game,canvas,span,.83)
 stencil.rotation.set(-Math.PI/2,angle,0,'YXZ')
 stencil.position.set(7.7+Math.sin(angle)*1.52,2.627,23.2+Math.cos(angle)*1.52)
}
