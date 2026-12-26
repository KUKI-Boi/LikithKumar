import {court} from './WelcomeCourt'
import * as T from 'three'
import {heroLetters} from '../props/HeroLetters'
import {Structure} from '../structures/Structure'
import {getTerrainHeight} from '../terrain/TerrainMath'
import type {Game} from '../../engine/Game'
export function landing(game:Game,m:Structure){
 heroLetters(game)
 court(game,m)
 const canvas=Object.assign(document.createElement('canvas'),{width:512,height:512})
 const c=canvas.getContext('2d')!
 c.fillStyle='#ac6031';c.fillRect(0,0,512,512)
 c.strokeStyle='#603921';c.lineWidth=10
 for(let i=0;i<512;i+=102)c.strokeRect(i,0,102,512)
 c.strokeStyle='#e69f57';c.lineWidth=52;c.strokeRect(28,28,456,456)
 c.beginPath();c.moveTo(35,35);c.lineTo(477,477);c.moveTo(477,35);c.lineTo(35,477);c.stroke()
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const box=new T.BoxGeometry(.96,.96,.96),mat=new T.MeshLambertMaterial({map:tex})
 ;[[12,23],[13,23],[13,23,1],[13,24],[-7,29],[-41,21],[-42,21],[-42,21,1],[-54,22]].forEach(([x,z,level=0],i)=>{
  const crate=new T.Mesh(box,mat)
  crate.position.set(x,getTerrainHeight(x,z)+.49+.965*level,z)
  crate.receiveShadow=true
  game.props.register('crate-'+i,crate,new T.Vector3(.96,.96,.96),1.25)
 })
}
