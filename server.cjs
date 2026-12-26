const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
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
require('./server/harbor.cjs')(server);
server.listen(Number(process.env.PORT)||4188,'0.0.0.0');


