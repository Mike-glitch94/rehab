const C='rehab-notes-v4';
const A=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  /* ver4：画面本体（HTML）は通信できればネットから最新を取る（更新が1回目の起動から反映されるように）。
     3秒で返らないとき・オフラインのときは保存済みのものを使う */
  if(e.request.mode==='navigate'){
    e.respondWith((async()=>{
      const c=await caches.open(C);
      try{
        const r=await Promise.race([fetch(e.request),new Promise((_,ng)=>setTimeout(()=>ng(new Error('timeout')),3000))]);
        if(r&&r.ok)c.put(e.request,r.clone());
        return r;
      }catch(_){
        return (await c.match(e.request,{ignoreSearch:true}))||(await c.match('./index.html'))||(await c.match('./'))||Response.error();
      }
    })());
    return;
  }
  /* アイコンなどは保存済みのものを先に返し、裏で更新する */
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>hit);
    return hit||net;
  }));
});
