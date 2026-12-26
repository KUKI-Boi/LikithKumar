import type {Game} from '../engine/Game'
import {waterwheelSite,windmillSite} from '../world/structures/Mills'
import {getTerrainHeight,random,steppingStones} from '../world/terrain/TerrainMath'
import {trails} from '../world/terrain/Paths'
import {outerBank,span} from '../world/structures/LookoutSite'

// World coordinates run north to south, one metre per four chart pixels.
import {road,ramps} from '../world/minigames/Layout'
export function islandChart(game:Game){
 const canvas=Object.assign(document.createElement('canvas'),{width:1024,height:1024})
 const c=canvas.getContext('2d')!,rng=random(432)
 const tile=c.createImageData(1024,1024)
 const clamp=(n:number)=>Math.min(1,Math.max(0,n))
 for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
  const x=i*.25-128,z=j*.25-128,h=getTerrainHeight(x,z)
  const k=(j*1024+i)*4
  let r,g,b
  const grain=rng()*7
  if(h<=0){
   const depth=Math.exp(h*.72)
   const ripples=Math.sin(3*z+Math.sin(x*.4)+Math.cos(z*.54))**12
   r=9+depth*42;g=31+depth*142;b=68+depth*126
   const foam=h>-.035?48:ripples*6
   r+=foam;g+=foam;b+=foam
  }else{
   const light=clamp(.55+(h-getTerrainHeight(x-.5,z-.75))*.68)
   const sand=clamp((1.98-h)*1.45),ridge=clamp((h-4)/8)
   const noise=6*Math.sin(x*.28+Math.sin(z*.7))+4*Math.sin(z*.48)
   r=27+light*34+ridge*38+sand*154+noise
   g=71+light*61+ridge*33+sand*83+noise
   b=60+light*32+ridge*16+sand*40
   if(h>4&&h%1.5<.065){r+=10;g+=10;b+=9}
  }
  tile.data.set([r+grain,g+grain,b+grain,255],k)
 }
 c.putImageData(tile,0,0)
 c.scale(4,4);c.translate(128,128)
 const rect=(x:number,z:number,w:number,h:number,color:string)=>{
  c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h)
 }
 const dot=(x:number,z:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill()
 }
 const glow=(x:number,z:number,r=5)=>{
  const light=c.createRadialGradient(x,z,0,x,z,r)
  light.addColorStop(0,'#ffcd69cc');light.addColorStop(1,'#ffa23300')
  c.fillStyle=light;c.fillRect(x-r,z-r,r*2,r*2);dot(x,z,.5,'#fff5c3')
 }
 c.lineCap='round';c.lineJoin='round'
 for(const [edge,col] of [[1.65,'#152d3680'],[.75,'#a57d53'],[0,'#e3be87'],[-1.55,'#efcf9a']] as const){
  c.strokeStyle=col
  for(const p of trails){
   c.lineWidth=2*p.width+edge
   c.beginPath();c.moveTo(p.x,p.z);c.lineTo(p.x+p.dx,p.z+p.dz);c.stroke()
  }
 }
 for(const p of game.rocks.positions){
  dot(p.x+.34,p.z+.52,1.42,'#19394788')
  dot(p.x,p.z,1.15,'#7e8e89');dot(p.x-.25,p.z-.37,.68,'#b6b7a2')
 }
 for(const p of game.trees.positions){
  const {x,z}=p,r=1.65+rng()*1.73
  const hue=rng()<.8?100+rng()*58:rng()<.45?342:30
  dot(x+.6*r,z+.74*r,r*1.2,'#051e3359')
  dot(x,z,r,'hsl('+hue+' 42% 26%)')
  for(let i=0;i<5;i++){
   dot(x+r*Math.sin(i*1.26)*.52,z+r*Math.cos(i*1.26)*.52,r*.55,'hsl('+hue+' 44% '+(32+i*2.7)+'%)')
  }
  dot(x-.23*r,z-.3*r,r*.56,'hsl('+hue+' 51% 53%)')
 }
 for(const p of steppingStones)dot(p.x,p.z,.7,'#d4c7ac')
 c.save()
 c.translate(outerBank,outerBank)
 c.rotate(-Math.PI/4)
 rect(0,span/2,7.4,span,'#452d25')
 for(let i=0;i<40;i++)rect(0,(i+.5)*span/40,6.3,.92,i%2?'#b87347':'#ce8e56')
 for(const s of [-1,1])for(const d of [6,span-6]){
  rect(s*3,d,2.4,2.6,'#f4c082')
  glow(s*3,d,3)
 }
 c.restore()
 c.save()
 c.translate(windmillSite.x,windmillSite.z)
 dot(.6,.8,3.6,'#10202d88')
 dot(0,0,3.4,'#713624')
 dot(0,0,3,'#cf5837')
 c.rotate(Math.PI/4)
 for(let i=0;i<4;i++){
  rect(0,-2.45,.62,5,'#533322')
  rect(.41,-3.25,1.1,3.25,'#fff0c6')
  c.rotate(Math.PI/2)
 }
 dot(0,0,.72,'#553125')
 c.restore()
 rect(-28,-45,7.4,5.3,'#b9985d')
 rect(-28,-50,6.7,5.3,'#c84c31')
 rect(-28,-50,6.7,.6,'#ffb46b')
 for(const [x,width] of [[-36,8],[-21.2,5.6]]){
  rect(x,-37.75,width,7.5,'#784729')
  for(let row=0;row<5;row++)rect(x+(row-2)*width/5,-37.75,width*.14,6.9,
   x===-36?'#efbc51':['#9fc947','#fa9843','#e76e25','#7db744','#da4834'][row])
 }
 rect(0,0,7.7,20,'#663b29')
 for(let j=-9;j<=9;j++)rect(0,j,6.1,.87,j%2?'#b77543':'#c88e53')
 for(const side of [-1,1])for(const j of [-9,0,9])glow(side*3.5,j,4)
 c.save()
 c.translate(waterwheelSite.x,waterwheelSite.z)
 dot(.55,.7,4.1,'#10202d88')
 dot(0,0,4,'#532e20')
 dot(0,0,3.55,'#de9150')
 dot(0,0,2.85,'#163d52')
 for(let i=0;i<8;i++){
  rect(0,-1.55,.58,3.1,'#ffd18a')
  rect(0,-3.86,1.55,.83,'#f6b76b')
  c.rotate(Math.PI/4)
 }
 dot(0,0,1.15,'#613623')
 dot(0,0,.64,'#fff0c6')
 c.restore()
 rect(7.5,21,12,9,'#dfac70')
 for(const [x,z,w,h,tint] of [[0,-41,16,12,'#cf5837'],[-48,5,15,11,'#758b9c'],[-29,42,16,12,'#159290'],[-4,77,8,7,'#b75237']] as const){
  rect(x+1,z+1,w+1,h+1,'#172f34aa');rect(x,z,w,h,'#572e29')
  rect(x,z,w-.65,h-.65,tint)
  rect(x+w*.23,z,w*.45,h-.65,'#10182c49')
  rect(x,z,.5,h,'#ffedc0aa')
  if(x===-48)for(let i=0;i<3;i++)rect(x-5+i*3,z,2.6,7,'#173755')
  if(x===-29){dot(x+4,z-1,1.9,'#f9e7a3');dot(x+4,z-1,1.3,'#d9472c')}
  glow(x,z+h/2)
 }
 for(const [x,len] of [[6,14],[-5,8],[14.5,8]]){
  rect(x,83+len/2,2.45,len,'#975c39')
  for(let j=0;j<len;j++)rect(x,83+j,2,.71,'#e3ad6f')
  glow(x,83+len)
 }
 for(const [x,z] of [[13,82],[4,16],[14,15],[0,-23],[-6,36]])glow(x,z)
 c.beginPath();for(const p of road)c.lineTo(p.x,p.z);c.closePath()
 c.lineWidth=10;c.strokeStyle='#f7e8c9';c.stroke()
 c.setLineDash([2,2]);c.strokeStyle='#e76347';c.stroke();c.setLineDash([])
 c.lineWidth=8;c.strokeStyle='#283447';c.stroke()
 rect(36,-4,5,16,'#efba6a')
 for(const r of ramps)rect(r.x,r.z+r.dir*r.length/2,6,r.length,'#f49626')
 // Fine nautical graticule and a north indicator in the open water.
 for(let i=-112;i<=112;i+=16)for(let j=-112;j<=112;j+=16){
  if(getTerrainHeight(i,j)>-4)continue
  rect(i,j,1.2,.12,'#bbefff55');rect(i,j,.12,1.2,'#bbefff55')
 }
 c.fillStyle='#fff6db';c.textAlign='center';c.font='bold 4px Arial';c.fillText('N',110,-108)
 c.beginPath();c.moveTo(110,-106);c.lineTo(106.5,-94);c.lineTo(110,-97);c.lineTo(113.5,-94);c.fill()
 return canvas
}
