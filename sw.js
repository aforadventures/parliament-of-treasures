const CACHE='parliament-v0.1.0';
const CORE=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/bramble.png','./assets/owl-figurine.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('parliament-v')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const stored=await cache.match(event.request,{ignoreSearch:true});if(stored)return stored;
    if(event.request.mode==='navigate'){const start=await cache.match('./index.html');if(start)return start;}
    return fetch(event.request);
  })());
});
