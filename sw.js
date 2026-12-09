const C='muhammad-ai-v38',A=['/','/manifest.json','/api/icon-192.png','/api/icon-512.png','/api/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 if(e.request.mode==='navigate'||u.pathname==='/'){e.respondWith(caches.open(C).then(c=>c.match('/').then(hit=>{const net=fetch(e.request,{cache:'no-store'}).then(n=>{if(n.ok)c.put('/',n.clone());return n}).catch(()=>null);return hit||net.then(n=>n||caches.match('/'))})));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const cp=n.clone();if(n.ok)caches.open(C).then(c=>c.put(e.request,cp));return n}).catch(()=>caches.match('/'))))});















