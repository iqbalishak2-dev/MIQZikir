const CACHE='zikirku-v24';
const FILES=['./','index.html','manifest.webmanifest','quran/index.json','quran/nav.json','assets/hero.webp','assets/tasbih.webp','assets/sejadah.webp','assets/rehal.webp','assets/pelita.webp','assets/doa.webp','assets/bulan.webp','assets/icon-192.png','assets/icon-512.png','assets/NotoNaskhArabic.ttf'];
const QCACHE='zikirku-quran-v3';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==QCACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(name,req,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(name).then(c=>c.put(req,cp))}return res};
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 // Firebase (log masuk & Firestore): jangan sentuh, biar terus ke rangkaian
 if(/(^|\.)(googleapis\.com|firebaseapp\.com|firebaseio\.com)$/.test(u.hostname))return;
 if(req.mode==='navigate'){e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>put(CACHE,'index.html',r)).catch(()=>caches.match('index.html')));return}
 // Quran surah files: cache first, kept across app updates
 if(u.origin===location.origin&&/\/quran\/\d{3}\.json$/.test(u.pathname)){e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>put(QCACHE,req,res))));return}
 if(u.origin===location.origin){e.respondWith(fetch(req,{cache:'no-cache'}).then(res=>put(CACHE,req,res)).catch(()=>caches.match(req)));return}
 e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>put(CACHE,req,res))))});
