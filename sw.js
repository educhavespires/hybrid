const V='hybrid-v19';
const CORE=['./','index.html','css/app.css','js/app.js','js/plan.js','js/config.js','js/library.js','manifest.webmanifest','icons/h2-192.png','img/ui/hero-run.svg','img/ui/rest.svg','img/ui/food.svg','img/ui/bia-avatar.webp','img/ui/bia-coach.webp','img/ui/luca-avatar.webp','img/ui/luca-coach.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch{d={title:'Hybrid',body:e.data?.text()||''}}
  e.waitUntil(self.registration.showNotification(d.title||'Hybrid',{body:d.body||'',icon:'icons/h2-192.png',badge:'icons/badge-72.png',tag:d.tag||'hybrid',data:{url:d.url||'./#today'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if('focus'in w){w.navigate(e.notification.data.url);return w.focus()}}return clients.openWindow(e.notification.data.url)}));
});
