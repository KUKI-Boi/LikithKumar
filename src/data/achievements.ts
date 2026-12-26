function goal(id:string,title:string,description:string,category:string,target=1,secret=false){
 return {id,title,description,category,target,secret}
}
export const achievements=[
 goal('leave','First Steps','Leave Landing Meadow','Explore'),
 goal('zones','Island Explorer','Visit the seven main island zones','Explore',7),
 goal('projects','Portfolio Reviewer','Inspect all six projects','Explore',6),
 goal('lab','Mad Scientist','Inspect every lab experiment','Explore',5),
 goal('contact','Say Hi','Inspect a contact exhibit','Explore'),
 goal('letters','Demolition Derby','Topple four LIKITH letters','Play'),
 goal('reset','Clean Your Room','Reset the world after disturbing props','Play'),
 goal('boom','Boom Goes the Dynamite','Detonate a crate','Play'),
 goal('chain','Chain Reaction','Detonate all 18 unique crates','Play',18),
 goal('strike','Strike!','Knock down all ten pins in one frame','Play'),
 goal('lap','Participation Medal','Finish the circuit','Race'),
 goal('fast','KA-CHOW!','Finish in under 30 seconds','Race'),
 goal('height',"Sky's the Limit",'Reach 12 m above the ground','Stunts',12),
 goal('front','Teeth First','Land a clean front flip','Stunts'),
 goal('back','Flip of Faith','Land a clean back flip','Stunts'),
 goal('turtle','Turtle','Turn completely upside down','Stunts'),
 goal('low','Lowrider','Lift all four corners with keys 1 to 4','Drive',4),
 goal('horn','Beep Beep!','Honk ten times with H','Drive',10),
 goal('swim','Under the Sea','Splash into deep water','Explore'),
 goal('skywatcher','Skywatcher','Watch the northern lights for a second','Explore'),
 goal('weather','Weather Watcher','Experience rain and snow','Explore',2),
 goal('road','Road Trip','Drive 1,000 metres','Drive',1000),
 goal('secret','Up Up Down Down...','Enter the Konami code or open debug','Secret',1,true),
 goal('message',"It's About Sending a Message",'Post a whisper','Explore')
]
export const skins=[
 ['Classic Coral',0,0xd94338],['Cyber Noir',4,0xb7a2c9],['Solar Rally',8,0xf4a938],
 ['Mint Cruiser',12,0x5bc49f],['Stealth Carbon',16,0x38e8ff],['Island Champion',20,0xf2c94c]
] as const
