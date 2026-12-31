/* 인터넷이 없어도 앱을 연다. 앱 파일을 고치면 아래 V의 숫자를 올린다. 고객 자료는 여기에 저장하지 않는다. */
const V='forklift-1.3.0',FILES=['./','index.html','app.js','core.js','local.js','rules.json','manifest.webmanifest','lib/xlsx.full.min.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable.png','privacy.html'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('forklift-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?c.match('index.html'):Response.error()))))});
