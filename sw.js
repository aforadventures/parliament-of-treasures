const CACHE='parliament-v0.5.0';
const CORE=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/bramble-v2.webp','./assets/amethyst-owl.webp','./assets/violet-parlour.webp','./assets/montague.webp','./assets/beatrix.webp','./assets/isadora.webp','./assets/violet-teapot.webp','./assets/collected-poems.webp','./assets/twilight-lamp.webp','./assets/bramble-animation.webp','./assets/violet-library.webp','./assets/owl-clock.webp','./assets/violet-journal.webp','./assets/magnifier.webp','./assets/owl-bookend.webp','./assets/violet-brooch.webp','./assets/owl-teacup.webp','./assets/antique-globe.webp','./assets/moonlit-inkwell.webp','./assets/motif-classic-d.webp','./assets/motif-classic-b.webp','./assets/motif-classic-c.webp','./assets/motif-violet-d.webp','./assets/motif-violet-b.webp','./assets/motif-violet-c.webp','./assets/motif-bibliophile-d.webp','./assets/motif-bibliophile-b.webp','./assets/motif-bibliophile-c.webp','./assets/motif-owl-d.webp','./assets/motif-owl-b.webp','./assets/motif-owl-c.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('parliament-v')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const stored=await cache.match(event.request,{ignoreSearch:true});if(stored)return stored;
    if(event.request.mode==='navigate'){const start=await cache.match('./index.html');if(start)return start;}
    return fetch(event.request);
  })());
});
