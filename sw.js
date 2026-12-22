/* 한 번 열어 본 뒤에는 인터넷이 끊겨도 앱이 열리게 해요. 인터넷이 되면 늘 새 파일을 먼저 받아요. */
const CACHE='g2-v2';
const FILES=['./','css/style.css','css/bingo.css','js/core.js','js/content.js','js/pictures.js','js/qr.js','js/speak.js','js/home.js','js/cards.js','js/map.js','js/practice.js','js/bingo.js','data/topics.js','data/questions.js','data/cards.js','icon.svg','manifest.webmanifest','ys-install.js','ys-qr.js','qr.svg','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('g2-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:u.origin===location.origin}).then(r=>r||Response.error())));
});
