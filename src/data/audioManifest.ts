declare const __AUDIO_FILES__:string[]
const files=typeof __AUDIO_FILES__==='undefined'?[]:__AUDIO_FILES__
function cue(id:string,gain:number,variance=.035,cooldown=100,loop=false){
 const src=['ogg','mp3','wav','m4a','webm','aac','flac'].map(ext=>id+'.'+ext).filter(f=>files.includes(f)).map(f=>'/audio/'+f)
 return {src,gain,variance,cooldown,loop}
}
export const audioManifest={
 quack:cue('quack',.095,.08,3000),cluck:cue('cluck',.075,.12,2500),
 gull:cue('gull',.24,.065,4000),
 shipHorn:cue('shipHorn',.49,0),shipMotor:cue('shipMotor',.28,0,0,true),
 winch:cue('winch',.18,0,0,true),cargoClunk:cue('cargoClunk',.36),
 thunder:cue('thunder',.72,.035,2500),
 rooster:cue('rooster',.44,.015),
 engine:cue('engine',.13,0,0,true),turbo:cue('turbo',.025,0,0,true),
 skid:cue('skid',.24,0,0,true),wind:cue('wind',.14,0,0,true),
 rain:cue('rain',.15,0,0,true),snow:cue('snow',.12,0,0,true),music:cue('music',.34,0,0,true),
 'music-explore':cue('music-explore',.32,0,0,true),'music-night':cue('music-night',.3,0,0,true),'music-race':cue('music-race',.34,0,0,true),
 river:cue('river',.43,0,0,true),surf:cue('surf',.18,0,0,true),lamp:cue('lamp',.025,0,0,true),
 aurora:cue('aurora',.09,0,0,true),
 crickets:cue('crickets',.025,0,0,true),roof:cue('roof',.18,0,0,true),flag:cue('flag',.1,0,0,true),lab:cue('lab',.04,0,0,true),bird:cue('bird',.055),
 grass:cue('grass',.17,0,0,true),gravel:cue('gravel',.18,0,0,true),asphalt:cue('asphalt',.15,0,0,true),ice:cue('ice',.12,0,0,true),spray:cue('spray',.14,0,0,true),air:cue('air',.21,0,0,true),
 plank:cue('plank',.34,.04,0),landing:cue('landing',.55),suspension:cue('suspension',.13,.07,180),boostEnd:cue('boostEnd',.26),
 wood:cue('wood',.45,.055,65),stone:cue('stone',.65,.05,65),metal:cue('metal',.28,.05,65),pin:cue('pin',.32,.09,65),block:cue('block',.5,.04,65),
 stamp:cue('stamp',.39,0,0),truck:cue('truck',.46),reveal:cue('reveal',.4),parchment:cue('parchment',.22,0,0,true),pop:cue('pop',.22,0,0),
 inspect:cue('inspect',.23),mapOpen:cue('mapOpen',.31),mapClose:cue('mapClose',.3),travel:cue('travel',.37),wrongWay:cue('wrongWay',.21,0,1100),pinReset:cue('pinReset',.24),
 collision:cue('collision',.46,.12,80),uiClick:cue('uiClick',.16,0,45),
 honk:cue('honk',.24,.01,200),jump:cue('jump',.32),hydraulicsUsed:cue('hydraulicsUsed',.22),
 boostStart:cue('boostStart',.32,.06,350),waterSplash:cue('waterSplash',.45,.1,500),
 crateExploded:cue('crateExploded',.61,.09,65),bowlingStrike:cue('bowlingStrike',.33),
 raceCountdown:cue('raceCountdown',.27,0),raceGo:cue('raceGo',.3,0),
 raceCheckpoint:cue('raceCheckpoint',.23,0),raceFinished:cue('raceFinished',.34,0),
 stuntFlip:cue('stuntFlip',.23),achievementUnlocked:cue('achievementUnlocked',.24,0,220),
 skinChanged:cue('skinChanged',.18),whisperPosted:cue('whisperPosted',.2)
}
export type Sound=keyof typeof audioManifest
