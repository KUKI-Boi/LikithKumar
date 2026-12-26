import {CatmullRomCurve3,Vector3} from 'three'
export const course=new CatmullRomCurve3([[52,-45],[67,-42],[75,-26],[84,-9],[76,5],[57,10],[49,1],[46,-16],[29,-21],[19,-31],[25,-47],[39,-48]].map(([x,z])=>new Vector3(x,0,z)),true)
export const road=course.getSpacedPoints(240)
export const ramps=[
 {x:54,z:-14,length:10,rise:4.1,dir:-1,name:'Mega Air'},
 {x:-24,z:12,length:8,rise:2.3,dir:-1,name:'Bank Jump'},
 {x:28,z:-7,length:6,rise:1.45,dir:1,name:'Double Kicker'}
]
export function clearance(x:number,z:number){
 let d=Math.max(Math.abs(x-36)-4,Math.abs(z+4)-11)
 for(const r of ramps)d=Math.min(d,Math.max(Math.abs(x-r.x)-3.5,Math.abs(z-r.z-r.dir*r.length/2)-r.length/2-1))
 if(x>8&&x<96&&z>-61&&z<22){
  let m=Infinity
  for(let i=0;i<240;i+=3){const p=road[i];m=Math.min(m,(x-p.x)**2+(z-p.z)**2)}
  d=Math.min(d,Math.sqrt(m)-5.6)
 }
 return d
}
