// Uso offline. Incrementa VERSION a ogni rilascio. Tocca solo le proprie cache: su github.io l'origine è condivisa con le altre app RZ.
const PRE='rz-setup-',VERSION=PRE+'v4.0';
const FILES=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/logo.webp','./icons/pilot.png','./icons/app-ballast.webp','./icons/app-angle.webp','./icons/app-volo.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PRE)&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.startsWith(new URL('./angle/',location).pathname))return;   // vecchio indirizzo di RZ Angle prova: rimanda a quella definitiva
  // ignoreSearch: il link del tag (?m=<id>) apre la stessa pagina anche senza internet
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request).then(res=>{
    // la cache può essere stata svuotata dall'aggiornamento di un'altra app RZ: qui si ricostruisce
    if(res.ok&&!u.search){const c=res.clone();e.waitUntil(caches.open(VERSION).then(x=>x.put(e.request,c)))}
    else if(res.ok&&e.request.mode==='navigate')e.waitUntil(caches.open(VERSION).then(x=>x.addAll(FILES)));
    return res})))});
