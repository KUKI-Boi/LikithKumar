import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from './engine/Game'

import './style.css'

async function start() {
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  await RAPIER.init()
  Game.getInstance()
}

start().catch(error => {
  document.body.classList.add('failed')
  document.querySelector('#loading')!.textContent = 'Island unavailable. Enable WebGL 2 and reload.'
  console.error(error)
})
