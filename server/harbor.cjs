const {WebSocketServer}=require('ws');

module.exports=function attachHarbor(server){
  const hub=new WebSocketServer({server,maxPayload:512});
  const palette=['#f98b3e','#248bff','#ee397f','#19cc91','#aa62ff','#fed340'];
  function paintTaken(client,hex){
    return [...hub.clients].some(p=>p!==client&&p.island&&Math.floor(p.slot/6)===Math.floor(client.slot/6)
      &&(p.paint||palette[p.slot%6])===hex);
  }
  let next=0;
  // One timeline for every island room. Time is measured in server seconds.
  const skies=['Clear','Breezy','Rain','Snow'];
  // A fixed epoch gives every deployment and function instance the same forecast.
  const epoch=Date.UTC(2026,0,1)/1000;
  const forecastLength=72;
  function forecast(index){
    const hash=Math.imul(index ^ (index >>> 16),0x45d9f3b) >>> 0;
    return skies[(index % 2)*2+(hash >>> 30)%2];
  }
  function climate(echo){
    const now=Date.now()/1000-epoch;
    const index=Math.floor(now/forecastLength);
    return {now,mode:forecast(index),previous:forecast(index-1),since:index*forecastLength,echo};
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
    client.sendIdentity = query.get('traffic')==='1';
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
  let announcedSince=climate().since;
  setInterval(() => {
    const now = Date.now();
    const before=announcedSince;
    const update=climate();
    announcedSince=update.since;
    const live = [...hub.clients].filter(c => c.readyState === 1);
    const active = live.filter(c => c.pose && now - c.lastPose < 2500);
    for (const client of live) {
      if (client.bufferedAmount >= 65536) continue;
      if(client.island&&update.since!==before)client.send(JSON.stringify({climate:update}));
      const peers = active.filter(p => p !== client && p.island===client.island && (!client.island || Math.floor(client.slot/6)===Math.floor(p.slot/6))).map(p => p.pose);
      client.send(JSON.stringify(client.sendIdentity ? {id:client.id, peers} : peers));
    }
  },100).unref();
};
