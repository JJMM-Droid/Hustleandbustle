import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import vm from 'node:vm';
const root=new URL('../dist/',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p.endsWith('/index.html')||p.endsWith('/redirect.js')){res.writeHead(308,{Location:p.endsWith('/index.html')?'./':'./canonical.js'});res.end();return;}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html'});res.end('OK');});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
try{
for(const path of ['/','/repo/']){
 const scope=`http://127.0.0.1:${server.address().port}${path}`,handlers={},store=new Map(),network=[];let offline=false,failOpen=false;
 const self={registration:{scope},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{}},skipWaiting:async()=>{}};
 const caches={open:async n=>{if(failOpen)throw Error('storage unavailable');if(!store.has(n))store.set(n,new Map());const m=store.get(n);return {match:async k=>m.get(typeof k==='string'?k:k.url)?.clone(),put:async(k,r)=>m.set(typeof k==='string'?k:k.url,r.clone())}},keys:async()=>[...store.keys()],delete:async k=>store.delete(k)};
 const net=async r=>{network.push(r.url);if(offline)throw Error('offline');return fetch(r instanceof Request?r:r.url)};
 const manifest={version:'fixed',shell:['index.html','redirect.js'],mobile:[],high:[],labs:[],bytes:{shell:0,mobile:0,full:0}};
 const ctx=vm.createContext({self,URL,Request,Response,caches,fetch:net,importScripts:()=>{self.PAGES_OFFLINE={namespace:'template-test',version:manifest.version,files:manifest.shell}}});
 vm.runInContext(read('sw.js'),ctx);
 const lifecycle=async n=>{let p;handlers[n]({waitUntil:v=>p=v});await p;};
 const request=async(p,mode='navigate')=>{let v;handlers.fetch({request:{method:'GET',url:new URL(p,scope).href,headers:new Headers(),mode,redirect:'manual'},respondWith:r=>v=r});return v?await v:null;};
 const prefix= 'template-test:'+scope+':',old=await fetch(scope+'index.html');assert(old.redirected);assert.equal(old.status,200);
 store.set(prefix+'old',new Map([ [scope+'index.html',old.clone()] ]));store.set('unrelated',new Map());
 await lifecycle('install');assert(network.includes(scope));assert(!network.includes(scope+'index.html'));await lifecycle('activate');assert(!store.has(prefix+'old'));assert(store.has('unrelated'));
 for(const p of ['', '?quality=standard','?quality=mobile','index.html?quality=standard']){const r=await request(p);assert.equal(r.status,200);assert(!r.redirected);assert.equal(await r.text(),'OK');}
 const cache=await caches.open(prefix+'fixed');await cache.put(scope+'index.html',old.clone());const migrated=await request('?quality=standard');assert(!migrated.redirected);assert(!(await cache.match(scope+'index.html')).redirected);
 const asset=await request('redirect.js','cors');assert(!asset.redirected);assert.equal(await asset.text(),'OK');offline=true;assert.equal((await request('?quality=standard')).status,200);offline=false;failOpen=true;assert.equal((await request('?quality=standard')).status,200);assert.equal(await request('https://outside.example/'),null);
 console.log('PASS',path,'real HTTP 308, canonical fetch, redirected response normalization, legacy cache migration, repeated query navigation, offline shell, storage fallback, scope isolation');
}
}finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
