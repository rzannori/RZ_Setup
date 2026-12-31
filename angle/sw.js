/* La copia di prova di RZ Angle non c'è più: si toglie da sola, con la sua cache. La pagina rimanda a RZ Angle. */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("rz-angle-prova")).map(x=>caches.delete(x)))).then(()=>self.registration.unregister())));
