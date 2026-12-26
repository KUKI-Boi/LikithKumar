import * as T from 'three'
import type {Item} from '../../data/portfolio'
import type {Game} from '../../engine/Game'

export function poster(game:Game,item:Item,zone:string,index:number){
 const canvas=Object.assign(document.createElement('canvas'),{width:1200,height:800})
 const c=canvas.getContext('2d')!
 const ink='#0d1826',accent=['#62ece3','#ff8958','#c3a3ff','#e6ff72','#8cc4ff','#ff99ac'][index%6]
 c.fillStyle=ink;c.fillRect(0,0,1200,800)
 c.strokeStyle='#203143';c.lineWidth=2
 for(let x=0;x<1200;x+=50)for(let y=0;y<400;y+=50)c.strokeRect(x,y,50,50)
 function pill(text:string,x:number,y:number,filled=false){
  c.font='bold 30px Arial'
  const w=c.measureText(text).width+50
  c.fillStyle=filled?accent:'#223243'
  c.beginPath();c.roundRect(x,y,w,62,31);c.fill()
  c.fillStyle=filled?ink:'#fcfcf2';c.fillText(text,x+25,y+42)
  return x+w+16
 }
 pill(zone.toUpperCase()+'    /    0'+(index+1),60,55,true)
 c.save();c.translate(780,205)
 c.strokeStyle=accent;c.lineWidth=8
 for(let j=0;j<18;j++){
  c.rotate(.043+index*.012)
  c.beginPath()
  c.roundRect(-270+j*9,-120+j*4,540-j*18,240-j*8,index%2?34:115)
  c.stroke()
 }
 c.restore()
 c.fillStyle=ink;c.fillRect(0,400,1200,400)
 c.fillStyle='#fffdf1';c.font='bold 90px Arial';c.fillText(item.title,60,515,1080)
 c.fillStyle='#ccdae5';c.font='42px Arial';c.fillText(item.summary,60,602,1080)
 item.tags.reduce((x,t)=>pill(t,x,680),60)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=game.renderer.instance.capabilities.getMaxAnisotropy()
 if(item.imageUrl){
  const image=new Image()
  image.crossOrigin='anonymous'
  image.onload=()=>{c.drawImage(image,0,0,1200,400);pill(zone.toUpperCase()+'    /    0'+(index+1),60,55,true);map.needsUpdate=true}
  image.src=item.imageUrl
 }
 return map
}
