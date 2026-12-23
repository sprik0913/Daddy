// ZF Calc offline support. Pages load from the network first, so every
// deploy shows up on the next open; the cache is only used with no signal.
const C='zfcalc-v5',FILES=['./','index.html','manifest.webmanifest','img/zf-mark.png','img/icon-192.png','img/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  // A navigation request can't be re-used with options, so build a fresh one.
  const net=new Request(u.href,{cache:'no-store',credentials:'same-origin'});
  e.respondWith(fetch(net).then(res=>{if(res.ok&&!u.pathname.endsWith('version.json')){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html'))));
});
