const CACHE='make-v29';
const SHELL=['./','index.html','core.js','areas.js','nuvi.js','guia.js','musica.js','nuvi-roupas.js','voz.js','sequencia.js','sequencia.css','vitrine.js','vitrine.css','pedidos.js','pedidos.css','menu.css','recompensa.js','caderno.js','recompensa.css','guia.css','vip.js','vip.css','cabelo.js','unhas.js','ui.js','manifest.webmanifest','icon-192.png','icon-512.png',
  'img/nuvi-corpo.webp','img/nuvi-inteiro.webp','img/nuvi-pata-d.webp','img/nuvi-pata-e.webp','img/nuvi-arte.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return; // dados do Supabase nunca passam pelo cache
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{});return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'Painel da Beleza',body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'Painel da Beleza',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'make',data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c){c.navigate&&c.navigate(url);return c.focus()}}
    return self.clients.openWindow(url);
  }));
});
