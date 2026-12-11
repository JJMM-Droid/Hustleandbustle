import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const root=new URL('../dist/',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const worker=read('sw.js'),html=read('index.html');
const src=html.includes('./assets/legacy-sw-cleanup.js')?'assets/legacy-sw-cleanup.js':'legacy-sw-cleanup.js';
const client=read(src);assert(html.includes('./'+src));
const events={},calls=[];const self={addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>calls.push('skipWaiting'),clients:{claim:async()=>calls.push('claim')},registration:{unregister:async()=>calls.push('unregister')}};
vm.runInNewContext(worker,{self});assert(!events.fetch);for(const n of ['install','activate']){let p;events[n]({waitUntil:v=>p=v});await p;}assert.deepEqual(calls,['skipWaiting','claim','unregister']);
for(const scope of ['https://example.pages.dev/','https://example.github.io/repo/']){
 const source=new URL(src,scope).href,workerURL=scope+'sw.js';
 for(const [registration,count] of [[undefined,0],[{scope,active:{scriptURL:workerURL}},1],[{scope:'https://example.github.io/',active:{scriptURL:'https://example.github.io/sw.js'}},0],[{scope,active:{scriptURL:scope+'custom-worker.js'}},0]]){
  // For the Pages root, the alternate example.github.io origin is deliberately unrelated.
  const called=[];const serviceWorker={getRegistration:async v=>{assert.equal(v,scope);return registration},register:async (u,o)=>{called.push(u);assert.equal(o.scope,scope);assert.equal(o.updateViaCache,'none')}};
  await vm.runInNewContext(client,{window:{isSecureContext:true},navigator:{serviceWorker},document:{currentScript:{src:source}},URL,console});assert.equal(called.length,count);if(count)assert.equal(called[0],workerURL);
 }
 console.log('PASS',scope,'legacy retirement, clean visit does not register, unrelated registration untouched');
}
