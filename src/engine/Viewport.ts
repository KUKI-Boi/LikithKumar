export class Viewport {
  width = innerWidth
  height = innerHeight
  ratio = innerWidth / innerHeight

  constructor() {
    window.addEventListener('resize',()=>{
      this.width = window.innerWidth
      this.height = Math.max(1,window.innerHeight)
      this.ratio = this.width / this.height
    })
  }
}
