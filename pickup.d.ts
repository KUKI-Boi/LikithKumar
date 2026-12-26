import type {Group,Mesh} from 'three'
export const tireRadius:number
export const rideHeight:number
export const wheelLocations:readonly (readonly [number,number])[]
export function makeTruck(withWheels?:boolean):Group
export function makeWheel():Mesh
