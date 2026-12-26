import * as T from 'three'
import type {Game} from '../../engine/Game'
// Physics poses stay independent. Upload a single batch after prop interpolation.
export function batch(game:Game,model:T.Mesh,poses:T.Object3D[]){
 model.removeFromParent()
 const mesh=new T.InstancedMesh(model.geometry,model.material,poses.length)
 mesh.frustumCulled=false
 game.scene.add(mesh)
 game.ticker.add(4,()=>{
  mesh.count=0
  for(const p of poses)if(p.visible){p.updateMatrix();mesh.setMatrixAt(mesh.count++,p.matrix)}
  mesh.instanceMatrix.needsUpdate=true
 })
 return mesh
}
