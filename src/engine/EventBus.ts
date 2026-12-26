import type {Vector3} from 'three'
export type AudioMaterial='wood'|'stone'|'block'|'pin'|'metal'|'crate'
export interface Events {
 introLetterStamped:{index:number,total:number};introTrucksLanded:void;introRevealStarted:void
 introPropPopped:{kind:string,distance:number};introCompleted:void
 physicsCollision:{material:AudioMaterial,impulse:number,position:Vector3,pitch?:number}
 vehicleLanded:{verticalSpeed:number,surface:string};vehicleBoostStart:void;vehicleBoostEnd:void
 vehicleJump:void;vehicleHydraulics:{corner:number};vehicleAirborne:{height:number}
 inspectOpened:{zone:string,index:number};inspectCycled:{direction:number};inspectClosed:void
 mapOpened:void;mapClosed:void;fastTravel:{targetZone:string};modalOpened:void;modalClosed:void
 bowlingPinHit:{impulse:number};bowlingReset:void;raceCountdownTick:{step:number};raceWrongWay:void
 notice:string; collision:number; jump:void; uiClick:boolean; boostStart:void; raceCountdown:number; whisperPosted:void
 zoneEntered:string; landingLeft:void; itemInspected:{zone:string,id:string}; worldReset:boolean
 crateExploded:{id:string,totalExploded:number,position:Vector3}; bowlingStrike:Vector3
 raceStarted:void; raceCheckpoint:number; raceFinished:{timeMs:number}
 stuntFlip:'front'|'back'; airHeightRecord:number; honk:void; hydraulicsUsed:number
 waterSplash:void; upsideDown:void; weatherWitnessed:string; debugOpened:void; konamiEntered:void
 achievementUnlocked:string; skinChanged:number; lettersDown:void; distanceMilestone:number
}
export class EventBus {
 private listeners=new Map<keyof Events,Set<(data:never)=>void>>()
 on<K extends keyof Events>(key:K,fn:(data:Events[K])=>void){
  const set=this.listeners.get(key)??new Set<(data:never)=>void>()
  this.listeners.set(key,set)
  set.add(fn)
  return ()=>set.delete(fn)
 }
 emit<K extends keyof Events>(key:K,value:Events[K]){
  this.listeners.get(key)?.forEach(fn=>fn(value as never))
 }
}
