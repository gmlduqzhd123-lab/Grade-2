/* 한 번 열어 본 뒤에는 인터넷이 끊겨도 앱이 열리게 해요. 인터넷이 되면 새 파일을 먼저 받고, 너무 느리면 저장해 둔 파일로 열어요. */
const CACHE='g2-v10',WAIT=3000; // 인터넷이 느려서 WAIT 안에 답이 없으면 저장해 둔 파일로 먼저 열어요
let slowAt=0; // 한 번 느렸으면 30초 동안은 오래 기다리지 않아요
const FILES=['./','css/style.css','css/bingo.css','css/play.css','js/core.js','js/content.js','js/grade.js','js/pictures.js','js/qr.js','js/speak.js','js/play.js','js/home.js','js/cards.js','js/map.js','js/practice.js','js/bingo.js','data/topics.js','data/grade1.js','data/questions.js','data/cards.js','icon.svg','manifest.webmanifest','ys-install.js','ys-qr.js','qr.svg','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('g2-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),ours=u.origin===location.origin;
  if(e.request.method!=='GET'||!(ours||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
  const stored=()=>caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:ours})); // 옛 버전의 저장소가 남아 있어도 섞이지 않게
  /* 브라우저가 잠시 보관한 옛 파일과 새 파일이 섞이지 않게, 우리 파일은 늘 바뀌었는지 확인하고 받아요 */
  const net=ours?fetch(e.request,{cache:'no-cache'}):fetch(e.request);
  let done=false;
  /* 늦게 온 파일도 저장해 둬서 다음에는 새 파일로 열려요 */
  e.waitUntil(net.then(r=>{
    done=true;if(ours)slowAt=0;
    if(r.ok||r.type==='opaque'){const copy=r.clone();return caches.open(CACHE).then(c=>c.put(e.request,copy))}
  }).catch(()=>{done=true}));
  const slow=new Promise(r=>setTimeout(r,ours&&Date.now()-slowAt<30000?200:WAIT)).then(()=>{if(ours&&!done)slowAt=Date.now();return stored()}).then(r=>r||net);
  e.respondWith(Promise.race([net,slow]).catch(()=>stored().then(r=>r||Response.error())));
});
