const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {WebSocketServer} = require('ws');
const files = {'/':['dist/index.html','text/html'],'/index.html':['dist/index.html','text/html']};
files['/portfolio.html']=['dist/portfolio.html','text/html'];
files['/vault.html']=['dist/vault.html','text/html'];
files['/Likith-Kumar-B-M.pdf']=['dist/Likith-Kumar-B-M.pdf','application/pdf'];
for(const [folder,extension,mime] of [['projects','html','text/html'],['social','jpg','image/jpeg']]){
  const dir=path.join(__dirname,'dist',folder);
  if(fs.existsSync(dir))for(const name of fs.readdirSync(dir)){
    if(name.endsWith('.'+extension))files['/'+folder+'/'+name]=['dist/'+folder+'/'+name,mime];
  }
}
files['/tide-station.svg']=['dist/tide-station.svg','image/svg+xml'];
files['/tide-station.png']=['dist/tide-station.png','image/png'];
files['/robots.txt']=['dist/robots.txt','text/plain'];
files['/sitemap.xml']=['dist/sitemap.xml','application/xml'];
files['/harbor.html'] = ['harbor.html','text/html'];
files['/style.css'] = ['style.css','text/css'];
files['/sources/Game/license.md'] = ['sources/Game/license.md','text/plain'];
for (const script of ['pickup.js','wheel.js','inspection.js','scenery.js']) {
  files['/'+script]=[script,'text/javascript'];
}
for (const source of fs.readdirSync(path.join(__dirname,'sources'), {recursive:true})) {
  if (!source.endsWith('.js')) continue;
  const script = 'sources/' + source.split(path.sep).join('/');
  files['/'+script] = [script,'text/javascript'];
}
Object.assign(files,{'/harbor.js':['harbor.js','text/javascript'],'/three.module.js':['node_modules/three/build/three.module.js','text/javascript'],'/cannon-es.js':['node_modules/cannon-es/dist/cannon-es.js','text/javascript']});
for(const f of ['draco_decoder.js','draco_decoder.wasm','draco_wasm_wrapper.js']) files['/draco/'+f]=['dist/draco/'+f,f.endsWith('wasm')?'application/wasm':'text/javascript'];
// Resolve existing interactive deep links to the same preview as their case study.
const studyHeads=new Map();
for(const [route,[relative]] of Object.entries(files)){
  if(!route.startsWith('/projects/'))continue;
  const html=fs.readFileSync(path.join(__dirname,relative),'utf8');
  const id=html.match(/href="\/\?project=(\d+)"/)?.[1];
  const head=html.match(/<title>[\s\S]*?<\/script>/)?.[0];
  if(id&&head)studyHeads.set(id,head);
}
const server=http.createServer((req,res)=>{
  const key=req.url.split('?')[0];
  const credential=/^\/credentials\/\d{2}(?:-small)?\.(webp|pdf)$/.exec(key);
  if(credential)files[key]=['dist'+key,credential[1]==='pdf'?'application/pdf':'image/webp'];
  const audio=/^\/audio\/[a-zA-Z0-9_-]+\.(ogg|mp3|wav|m4a|webm|aac|flac)$/.exec(key)
  if(audio)files[key]=['dist'+key,'audio/'+({mp3:'mpeg',m4a:'mp4'}[audio[1]]||audio[1])]
  const asset=/^\/assets\/[\w.-]+\.(css|js)$/.exec(key);
  const file=asset ? ['dist'+key,asset[1]==='js'?'text/javascript':'text/css'] : files[key];
  if (!Array.isArray(file) || !fs.existsSync(path.join(__dirname,file[0]))) {res.writeHead(404).end();return}
  res.setHeader('Content-Type',file[1]+(file[1].startsWith('image/')?'':'; charset=utf-8'));
  if(key==='/'||key==='/index.html'){
    const head=studyHeads.get(new URLSearchParams(req.url.split('?')[1]).get('project'));
    if(head){
      const html=fs.readFileSync(path.join(__dirname,file[0]),'utf8');
      res.end(html.replace(/<title>[\s\S]*?<\/script>/,()=>head));
      return;
    }
  }
  fs.createReadStream(path.join(__dirname,file[0])).on('error',()=>res.destroy()).pipe(res);
});
const hub=new WebSocketServer({server,path:'/harbor',maxPayload:512});
const palette=['#f98b3e','#248bff','#ee397f','#19cc91','#aa62ff','#fed340'];
function paintTaken(client,hex){
  return [...hub.clients].some(p=>p!==client&&p.island&&Math.floor(p.slot/6)===Math.floor(client.slot/6)
    &&(p.paint||palette[p.slot%6])===hex);
}
let next=0;
// One timeline for every island room. Time is measured in server seconds.
const skies=['Clear','Breezy','Rain','Snow'];
const interval=()=>45+Math.random()*55;
let sky={previous:'Clear',mode:'Clear',since:0},nextSky=interval();
function climate(echo){
  const now=performance.now()/1000;
  while(now>=nextSky){
    const choices=skies.filter(mode=>mode!==sky.mode);
    sky={previous:sky.mode,mode:choices[Math.floor(Math.random()*choices.length)],since:nextSky};
    nextSky+=interval();
  }
  return {now,...sky,echo};
}
hub.on('connection',(client, request)=>{
  client.id=++next;
  const query=new URLSearchParams(request.url.split('?')[1]);
  client.island=query.get('island')==='1';
  if(client.island){
    const occupied=new Set([...hub.clients].filter(p=>p.island).map(p=>p.slot));
    // Reconnecting drivers retain their paint. If taken, use the next room.
    const preferred=query.get('paint');
    const returning=preferred!==null && /^[0-5]$/.test(preferred);
    client.slot=returning?Number(preferred):0;
    const saved=query.get('body');
    if(/^#[a-f0-9]{6}$/.test(saved))client.paint=saved;
    while(occupied.has(client.slot)||paintTaken(client,client.paint||palette[client.slot%6])){
      if(!returning&&client.paint&&!occupied.has(client.slot))client.paint=undefined;
      else client.slot+=returning?6:1;
    }
    client.send(JSON.stringify({slot:client.slot,body:client.paint||null,climate:climate()}));
  }
  client.sendIdentity = request.url === '/harbor?traffic=1';
  client.on('error',()=>client.terminate());
  client.on('message',raw=>{
    try {
      const values = JSON.parse(raw);
      if(client.island&&Number.isFinite(values?.sync)){
        client.send(JSON.stringify({climate:climate(values.sync)}));
        return;
      }
      if(client.island&&typeof values?.paint==='string'&&/^#[a-f0-9]{6}$/.test(values.paint)){
        if(paintTaken(client,values.paint))client.send(JSON.stringify({paintConflict:true,body:client.paint||null}));
        else client.paint=values.paint;
        return;
      }
      if (!Array.isArray(values) || values.length !== 7) return;
      if (!values.every(n => Number.isFinite(n) && Math.abs(n)<10000)) return;
      client.pose = [client.id,...values];
      if(client.island) client.pose.push(client.slot);
      if(client.paint)client.pose.push(client.paint);
      client.lastPose = Date.now();
    } catch {}
  });
});
let announcedSky=sky;
setInterval(() => {
  const now = Date.now();
  const before=announcedSky;
  const update=climate();
  announcedSky=sky;
  const live = [...hub.clients].filter(c => c.readyState === 1);
  const active = live.filter(c => c.pose && now - c.lastPose < 2500);
  for (const client of live) {
    if (client.bufferedAmount >= 65536) continue;
    if(client.island&&sky!==before)client.send(JSON.stringify({climate:update}));
    const peers = active.filter(p => p !== client && p.island===client.island && (!client.island || Math.floor(client.slot/6)===Math.floor(p.slot/6))).map(p => p.pose);
    client.send(JSON.stringify(client.sendIdentity ? {id:client.id, peers} : peers));
  }
},100);
server.listen(Number(process.env.PORT)||4188,'0.0.0.0');


