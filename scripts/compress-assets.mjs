import {mkdir,writeFile,readdir,stat} from 'node:fs/promises'
import {join,dirname,relative,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const raw=join(root,'assets-raw'),out=join(root,'public/models')
await mkdir(raw,{recursive:true})
await mkdir(out,{recursive:true})
try{
 await writeFile(join(raw,'README.md'),`# Blender exports
Export binary glTF (.glb) with applied transforms. Use unique object names.

- DockPhysicalFixed creates a static collider.
- CratePhysicalDynamic creates a movable prop restored by Reset World.
- PlaqueInteractivePoint registers a visit point.
- PierRespawn registers a named recovery position.

Run npm run compress to mirror this folder in public/models using Draco and WebP.
Original files stay here. Use the island GLB importer to load the optimized files.
`,{flag:'wx'})
}catch(e){if(e.code!=='EEXIST')throw e}
let count=0
async function visit(folder){
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const src=join(folder,entry.name)
  if(entry.isDirectory()){await visit(src);continue}
  if(!entry.isFile()||!entry.name.toLowerCase().endsWith('.glb'))continue
  const dest=resolve(out,relative(raw,src))
  await mkdir(dirname(dest),{recursive:true})
  const child=spawnSync(process.execPath,[join(root,'node_modules/@gltf-transform/cli/bin/cli.js'),'optimize',src,dest,'--compress','draco','--texture-compress','webp','--flatten','false','--join','false','--instance','false'],{stdio:'inherit'})
  if(child.status!==0)throw child.error||Error('Optimization failed for '+src)
  console.log(relative(raw,src),(await stat(src)).size,'→',(await stat(dest)).size,'bytes')
  count++
 }
}
await visit(raw)
console.log('Optimized',count,'GLB files.')
