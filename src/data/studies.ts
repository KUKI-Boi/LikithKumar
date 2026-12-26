export const studies=[
 {
  control:'Drive demand', initial:80,
  challenge:'A battery can supply sustained traction power, but acceleration adds short peaks. How can a driver see which storage device carries each part of the load?',
  design:'The simulator pairs a battery with a supercapacitor bank. An energy manager splits demand between the two paths. Power-flow indicators and telemetry show how that split changes during acceleration and regenerative braking.',
  test:'Raise demand past 50%. In this teaching model the battery covers the first half of full load. The moving pulse shows when the capacitor bank supplies the balance. Lower demand to see the pulse stop.',
  limit:'The split is illustrative. Cell voltage, converter losses and state of charge would all affect the available power in a vehicle.'
 },
 {
  control:'Bump height', initial:65,
  challenge:'Suspension normally dissipates energy as heat. Recovering some of that motion also changes the damping force felt by the vehicle.',
  design:'A quarter-car simulation follows one wheel and the body above it. Road disturbances compress the spring and move a generator through the damper stroke. The electrical side routes recovered power into hybrid storage.',
  test:'Increase bump height and compare spring travel with the recovery indicator. At the ends of each stroke, motion briefly stops. The indicator peaks as the wheel moves through the middle.',
  limit:'The exhibit uses squared shaft speed as a relative power indicator for fixed damping. It cannot predict wattage, ride comfort or real conversion efficiency.'
 },
 {
  control:'Target altitude', initial:75,
  challenge:'An elevator changes aircraft pitch before it changes altitude. A controller that reacts only to height error can keep pitching up after the aircraft has started climbing.',
  design:'The MATLAB and Simulink model separates these time scales. An outer PID loop turns altitude error into a pitch reference. An inner PID loop commands elevator deflection in a three-degree-of-freedom longitudinal aircraft model.',
  test:'Command a climb, then lower the target before the aircraft settles. Watch the nose change direction as the height error changes sign and level off near the target.',
  limit:'This miniature uses a damped response to explain the two stages. The full aircraft dynamics and controller gains live in the Simulink project.'
 },
 {
  control:'Scan coverage', initial:100,
  challenge:'A photograph includes background and shadows as well as leaves. Counting every discolored pixel against the entire frame gives a misleading estimate of infection.',
  design:'The OpenCV and NumPy pipeline preprocesses the image, isolates vegetation and segments suspect tissue with color and threshold operations. Dividing affected leaf area by total leaf area gives a severity percentage.',
  test:'Move the scan from left to right. The drone reveals marked spots on the two outer plants as the scan passes them. Compare the middle plant with its neighbors.',
  limit:'These are six preset markers, not a diagnosis. The live app analyzes images. Uneven lighting and naturally yellow leaves can affect the mask.'
 },
 {
  control:'Rotor speed', initial:55,
  challenge:'A stream of motor readings is difficult to interpret without a physical reference. Operators need to connect changes in telemetry to the parts of the machine.',
  design:'MotorIQ separates the React interface from its data sources. A telemetry manager initializes a time-series store. The telemetry provider coordinates WebSocket connections and a simulation engine, keeping the display separate from data collection.',
  test:'Pull the rotor out of the stator and vary its speed. The shaft and colored rotor markers turn together while the copper windings stay fixed. Set speed to zero to inspect the assembly.',
  limit:'The island uses a normalized speed dial, not a connected motor. The animation illustrates component relationships without inferring faults from synthetic readings.'
 },
 {
  control:'Typing sprint', initial:100,
  challenge:'Typing speed alone rewards rushing. A practice tool needs to show mistakes immediately while keeping progress and accuracy easy to follow.',
  design:'TypeBattle links keyboard input to animated keys. Practice sessions track speed and accuracy. The full game adds bot races, private rooms and live matchmaking, with ranked results handled by the server.',
  test:'Start the sprint and type TIDE using the keyboard or the on-screen keys. Each correct letter advances the display. A wrong letter counts against accuracy without advancing the word.',
  limit:'This local four-letter exercise demonstrates input feedback. It does not submit scores, affect rankings or connect to the matchmaking server.'
 }
]
export function studyBody(index:number){
 const s=studies[index]
 return '<h3>Challenge</h3><p>'+s.challenge+'</p><h3>How it works</h3><p>'+s.design+'</p><h3>Try the model</h3><p>'+s.test+'</p><h3>Scope</h3><p>'+s.limit+'</p>'
}
