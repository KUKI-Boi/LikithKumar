import {islandHead} from './scripts/seo.mjs'
import {readdirSync,existsSync} from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  define:{__AUDIO_FILES__:JSON.stringify(existsSync('public/audio')?readdirSync('public/audio'):[])},
  plugins:[{
    name:'island-metadata',
    transformIndexHtml(html){return html.replace('<!-- island-metadata -->',islandHead())}
  },{
    name:'watch-island-audio',
    configureServer(server){
      const refresh=(file:string)=>{
        if(/public[\\/]audio[\\/]/.test(file))void server.restart()
      }
      server.watcher.on('add',refresh).on('unlink',refresh)
    }
  }],
  server:{proxy:{'^/harbor\\?island':{target:'ws://localhost:4188',ws:true}}},
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          howler:['howler'],
          rapier: ['@dimforge/rapier3d-compat'],
          three: ['three']
        }
      }
    },
    // The compatibility build embeds Rapier's WASM in the JS module.
    chunkSizeWarningLimit: 2400
  }
})
