import {Arrival} from './Arrival'
import {IslandLens} from './IslandLens'
import * as T from 'three'
import type {Game} from './Game'

export class Renderer {
  arrival?:Arrival
  frames=0
  readonly instance = new T.WebGLRenderer({alpha:true,stencil:true,antialias:true, powerPreference:'high-performance'})
  calls = 0
  private size = new T.Vector2()
  private lens=new IslandLens(this.instance)
  private budget=1.25
  private check=0

  constructor(game:Game) {
    const gl = this.instance
    const banner=document.querySelector<HTMLElement>('#lost')!
    gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();banner.hidden=false})
    gl.domElement.addEventListener('webglcontextrestored',()=>{banner.hidden=true})
    gl.shadowMap.enabled = true
    gl.shadowMap.type = T.PCFSoftShadowMap
    gl.toneMapping = T.ACESFilmicToneMapping
    gl.toneMappingExposure = 1
    gl.outputColorSpace = T.SRGBColorSpace
    // Reset before the shadow pass so stats include shadow and visible geometry.
    gl.info.autoReset = false
    gl.domElement.setAttribute('aria-label','Tide Station island. Drag to orbit, scroll to zoom, use arrow keys to drive.')
    gl.domElement.tabIndex = 0
    document.querySelector('#island')!.appendChild(gl.domElement)
    game.ticker.add(14,()=>this.render(game))
  }

  private render(game:Game) {
    const gl = this.instance
    const {width,height} = game.viewport
    if(game.time.elapsed>this.check&&game.inputs.mode==='drive'){
      this.check=game.time.elapsed+3
      if(game.quality.fps<26)this.budget=Math.max(.8,this.budget-.15)
      else if(game.quality.fps>49)this.budget=Math.min(1.25,this.budget+.1)
    }
    const ratio = Math.min(devicePixelRatio,game.settings.quality==='High'?Math.min(2,Math.sqrt(2800000/(width*height))):this.budget)
    gl.getSize(this.size)
    if (ratio !== gl.getPixelRatio() || this.size.x !== width || this.size.y !== height) {
      gl.setPixelRatio(ratio)
      gl.setSize(width,height,false)
    }
    const preview=document.body.classList.contains('previewing')
    if(preview){
      const camera=game.camera.instance
      if(width>780)camera.setViewOffset(width,height,220,0,width,height)
      else camera.setViewOffset(width,height,0,height*.24,width,height)
    }else if(game.camera.instance.view?.enabled)game.camera.instance.clearViewOffset()
    this.arrival?.loader.update()
    gl.info.reset()
    if(this.arrival||game.inputs.mode==='start')gl.render(game.scene,game.camera.instance)
    else this.lens.render(game,gl)
    this.arrival?.render(gl)
    this.frames++
    this.calls = gl.info.render.calls
  }
}
