import {tireRadius,wheelLocations} from '../../../pickup.js'

// Uniformly scale the reference model to the island wheelbase.
export const pickupScale=1.24/Math.abs(wheelLocations[0][1])
export const mountHeight=tireRadius*pickupScale-.5
export const exhaust=[.52,-.328,1.98] as const
export const config={
  maxEngineForce:220,maxSpeed:24,boostForce:170,boostSpeed:33,boostDrain:.23,boostRecharge:.15,
  steerMaxAngle:.52,steerMinAngle:.18,suspensionStiffness:44,suspensionDamping:4.1,
  suspensionRestLength:.42,travel:.28,radius:tireRadius*pickupScale,grip:4,driftRearGrip:.28,jumpImpulse:110,
  jumpCooldown:.6,antiRollStrength:16,hydraulicLift:.34,hydraulicImpulse:10
}
export const cameraConfig={mode:'Follow' as 'Follow'|'Free',distance:26,elevation:33,followSmoothing:7,lookAhead:.29,boostFovKick:6}
export const exportPreset=()=>JSON.stringify({vehicle:config,camera:cameraConfig},null,2)
