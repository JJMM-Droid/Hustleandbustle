/* Scope-isolated PWA: stable keys, canonical fetch, redirect-safe response. */
importScripts('./offline-manifest.js');
const manifest=self.PAGES_OFFLINE;
const scope=new URL(self.registration.scope);
const prefix=manifest.namespace+':'+scope.href+':';
const cacheName=prefix+manifest.version;
const url=p=>new URL(p,scope).href;
const known=new Set(manifest.files);
const sourceURL=p=>p==='index.html'?scope.href:url(p);
const redirectSafe=r=>r.redirected?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r;
async function fetchInto(cache,p,strict=true){
 const key=url(p),old=await cache.match(key);
 if(old){const safe=redirectSafe(old);if(old.redirected){try{await cache.put(key,safe.clone());}catch(e){if(strict)throw e;}}return safe;}
 const r=await fetch(new Request(sourceURL(p),{cache:'reload',credentials:'same-origin',redirect:'follow'}));
 if(!r.ok||r.type==='opaque'||r.type==='opaqueredirect')throw Error('Unavailable: '+p);
 const safe=redirectSafe(r);try{await cache.put(key,safe.clone());}catch(e){if(strict)throw e;}return safe;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);try{for(const p of known)await fetchInto(cache,p);}catch(e){await caches.delete(cacheName);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||r.headers.has('range'))return;
 const u=new URL(r.url);if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 let p=u.pathname.slice(scope.pathname.length);
 if(r.mode==='navigate'&&(p===''||p==='index.html'))p='index.html';else if(u.search)return;
 if(!known.has(p))return;
 event.respondWith((async()=>{try{return await fetchInto(await caches.open(cacheName),p,false);}catch{try{return await fetch(r);}catch{return r.mode==='navigate'?new Response('离线资源不可用，请联网重试。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}):Response.error();}}})());
});
