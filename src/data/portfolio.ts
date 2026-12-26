import {honors,workshops} from './workshop.ts'
import {lookout} from '../world/structures/LookoutSite.ts'
export interface Item {title:string;summary:string;tags:string[];url?:string;imageUrl?:string}
export const HERO_CONFIG={letters:'LIKITH',subtitle:'CREATIVE DEVELOPER • EEE • EV SYSTEMS'}
function item(title:string,summary:string,tags:string[],url?:string):Item{return {title,summary,tags,url}}
const repo=(name:string)=>'https://github.com/KUKI-Boi/'+name
export const PROJECTS=[
 item('Hybrid Energy Storage System','A battery supplies steady power while supercapacitors cover peaks in demand.',['EV','Power management'],repo('hybrid-energy-storage-system')),
 item('Regenerative Suspension','Wheel travel drives a generator that recovers energy from road bumps.',['EV','Energy recovery'],repo('Regenerative-Suspension')),
 item('Altitude Hold Controller','Nested control loops adjust pitch and elevator angle to maintain altitude.',['Simulink','Cascade PID'],repo('altitude-hold-controller')),
 item('Crop Health and Disease Surveillance','Image segmentation highlights diseased leaf regions for severity analysis.',['Computer vision','Streamlit'],repo('Crop-Health-and-Disease-Surveillance')),
 item('MotorIQ','Explore the rotor, stator windings and shaft of an electric motor.',['3D','Motor telemetry'],repo('MotorIQ')),
 item('Psyqra · TypeBattle','A mechanical keyboard for typing practice, bot duels and live matches.',['Typing','Multiplayer'],repo('Psyqra'))
]
export const LAB_EXPERIMENTS=[
 item('MotorIQ · Bench test','Spin the rotor inside the stator windings.',['CAD','3D'],repo('MotorIQ')),
 item('EV Supercapacitor Buffer','15×2.5V 10F MATLAB Power System Simulation',['MATLAB','Power systems']),
 item('Cyberpunk Gameathon','22-Hour Unreal Engine Narrative & Footstep Sync Build',['Unreal Engine','Audio']),
 item('Arc Reactor Hardware Prop','Custom DIY Electronics & Rotating Mechanism',['Electronics','Prototyping']),
 item('IEEE PELS Web & Outreach','Technical Chapter Web Architecture & Posters',['Web','Graphic design']),
 item(workshops[5].title,workshops[5].task,['ESP32','MQTT'])
]
export const CONTACT_LINKS=[
 item('GitHub','Explore my repositories',['KUKI-Boi'],'https://github.com/KUKI-Boi'),
 item('LinkedIn','Connect with me',['Likith Kumar B M'],'https://www.linkedin.com/in/likith-kumar-b-m-602ba8315/'),
 item('Email','Get in touch',['likithkumarbm@gmail.com'],'mailto:likithkumarbm@gmail.com'),
 item('About Me','Likith Kumar B M',['Creative developer','EEE','EV systems']),
 ...honors.map(h=>item(h.title,h.detail,[h.category,h.year]))
]
export const WORLD_ZONES=[
 {name:'Landing',title:'Landing Meadow',x:7,z:19,r:15,index:8},
 {name:'Hero Bridge',title:'Hero Bridge',x:0,z:0,r:15,index:1},
 {name:'Projects',title:'Projects Plateau',x:0,z:-34,r:20,index:3},
 {name:'Lab',title:'Lab Clearing',x:-48,z:12,r:16,index:4},
 {name:'Contact',title:'Signal House · Contact',x:-29,z:45,r:14,index:7},
 {name:'Pier',title:'Coastal Pier',x:6,z:82,r:16,index:6},
 {name:'Race Circuit',title:'Race Circuit',x:52,z:-45,r:10,index:9},
 {name:'Bowling Alley',title:'Bowling Alley',x:36,z:4,r:9,index:10},
 {name:'East Basin',title:'East Basin',x:54,z:-9,r:21,index:5},
 lookout,
 {name:'Farm',title:'Mill Farm',x:-28,z:-36,r:10,index:12}
]
const galleries=WORLD_ZONES.slice(2,5)
export function reserved(x:number,z:number){
 return (x>2&&x<18&&z>13&&z<26)||galleries.some(p=>Math.hypot(x-p.x,z-p.z)<p.r)
}
