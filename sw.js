/* VoidSplitter offline edition. All gameplay assets are local. */
const CACHE='voidsplitter-offline-v1.0.0';
const PREFIX='voidsplitter-offline-';
const ROOT=self.registration.scope;
const url=p=>new URL(p,ROOT).href;
const SHELL=url('index.html');
const ASSETS=['index.html','manifest.webmanifest','icon.svg','apple-touch-icon.png'].map(url);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(!u.href.startsWith(ROOT))return;
  if(req.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL(SHELL).pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(req,{cache:'no-cache'});
        if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
          await cache.put(SHELL,response.clone()).catch(()=>{});
          return response;
        }
      }catch{}
      return (await cache.match(SHELL))||new Response('VoidSplitter is not cached yet. Connect to the internet once and open the game.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());return;
  }
  if(ASSETS.includes(u.origin+u.pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const key=u.origin+u.pathname;
      return (await cache.match(key))||fetch(req);
    })());
  }
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='CHECK_OFFLINE'||!event.ports[0])return;
  event.waitUntil((async()=>{
    try{const cache=await caches.open(CACHE);const ready=(await Promise.all(ASSETS.map(u=>cache.match(u)))).every(Boolean);event.ports[0].postMessage({ready,version:CACHE});}
    catch{event.ports[0].postMessage({ready:false});}
  })());
});
