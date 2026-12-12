// Full runtime integration using real shipped metadata/asset bytes and a recording
// DOM/Canvas double. This detects execution/state/geometry errors, NOT visual pixels,
// browser layout, hardware performance, or actual image decoding.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {folio} from '../site/code/folio.js';
import {loadFolio} from '../site/code/runtime/folio-loader.js';
import {setupAutumn} from '../site/code/autumn/runtime.js';
import {createEvents} from '../site/code/engine/core/events.js';
let now=0;
Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
let draws=0;
const identity=()=>({a:1,b:0,c:0,d:1,e:0,f:0});
const finite=a=>a.forEach(x=>{if(typeof x==='number')assert(Number.isFinite(x),'Nonfinite Canvas operand');});
class Context{
 constructor(canvas){this.canvas=canvas;this.m=identity();this.stack=[];this.globalAlpha=1;this.globalCompositeOperation='source-over';}
 save(){this.stack.push([this.m,this.globalAlpha,this.globalCompositeOperation]);}
 restore(){assert(this.stack.length,'Unbalanced canvas restore');[this.m,this.globalAlpha,this.globalCompositeOperation]=this.stack.pop();}
 getTransform(){return {...this.m};}
 setTransform(...a){if(a.length===1){this.m={...a[0]};return;}finite(a);const [aa,b,c,d,e,f]=a;this.m={a:aa,b,c,d,e,f};}
 transform(a,b,c,d,e,f){finite([a,b,c,d,e,f]);const m=this.m;this.m={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};}
 translate(x,y){this.transform(1,0,0,1,x,y);}
 scale(x,y){this.transform(x,0,0,y,0,0);}
 rotate(t){this.transform(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0);}
 createLinearGradient(...a){finite(a);return {addColorStop:(v)=>assert(v>=0&&v<=1)};}
 createRadialGradient(...a){finite(a);return {addColorStop:(v)=>assert(v>=0&&v<=1)};}
 drawImage(im,...a){assert(im&&Number.isFinite(im.width)&&Number.isFinite(im.height),'Invalid image source');finite(a);draws++;}
 measureText(s){return {width:String(s).length*7};}
 getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4).fill(255)};}
}
for(const k of ['beginPath','closePath','rect','arc','arcTo','ellipse','fill','stroke','clip','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','fillRect','strokeRect','clearRect','setLineDash','fillText','strokeText','roundRect'])Context.prototype[k]=function(...a){finite(a);};
class Path{constructor(){} }for(const k of ['moveTo','lineTo','rect','closePath','bezierCurveTo','quadraticCurveTo','arc','ellipse','addPath'])Path.prototype[k]=function(...a){finite(a);};
globalThis.Path2D=Path;
let ids,events;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.children=[];this.value='';this.hidden=false;this.listeners={};this.width=300;this.height=150;this.classList={add(){},remove(){},toggle(){}};}
 set id(v){this._id=v;ids.set(v,this);}get id(){return this._id;}
 set innerHTML(s){this._html=s;for(const m of s.matchAll(/<([\w-]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new El(m[1]);e.id=m[2];e.hidden=/\bhidden\b/.test(m[0]);}}
 get innerHTML(){return this._html;}
 get lastChild(){return this.children.at(-1);}
 append(...els){this.children.push(...els);}
 after(...els){this.append(...els);}
 replaceChildren(...els){this.children=els;}
 querySelector(sel){if(sel.startsWith('#'))return ids.get(sel.slice(1))??null;if(sel==='.au-detail')return this.detail??=new El();const m=sel.match(/^\[data-story="(.*)"\]$/);if(m)return this.children.find(e=>e.dataset.story===m[1]);return null;}
 setAttribute(k,v){this[k]=v;}
 addEventListener(k,f){this.listeners[k]=f;}
 click(){this.onclick?.({target:this});}
 focus(){}showModal(){}close(){this.listeners.close?.();}
 getContext(){return this.context??=new Context(this);}
}
globalThis.Option=class extends El{constructor(text,value){super('option');this.textContent=text;this.value=value;}};
globalThis.window=globalThis;
globalThis.addEventListener=()=>{};
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
const dimensions=new Map(Object.values(folio.files).map(([name,size,w,h])=>[size,[w,h]]));
globalThis.fetch=async url=>new Response(readFileSync(url));
globalThis.createImageBitmap=async blob=>{const a=Buffer.from(await blob.arrayBuffer());const [width,height]=blob.type==='image/png'?[a.readUInt32BE(16),a.readUInt32BE(20)]:dimensions.get(a.length);return {width,height};};
const modes=[];
for(const compact of [false,true]){
 ids=new Map();events={};globalThis.document={hidden:false,head:new El('head'),body:new El('body'),createElement:t=>new El(t),querySelector:s=>ids.get(s.slice(1)),getElementById:id=>ids.get(id),addEventListener:(k,f)=>events[k]=f};
 const world=new El('button');world.id='worldmode';
 globalThis.innerWidth=compact?390:1440;globalThis.innerHeight=compact?844:850;globalThis.devicePixelRatio=compact?2:1;globalThis.matchMedia=()=>({matches:compact});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{deviceMemory:compact?4:8}});
 const loading=[];const resources=await loadFolio(x=>loading.push(x));assert.equal(resources.compact,compact);assert.equal(resources.stats().loaded,23);assert.equal(resources.stats().expected,23);assert.equal(resources.backgrounds.size,14);assert.equal(loading.at(-1),98);
 const app={events:createEvents(),loop:{running:false},stop(){},start(){}};const a=setupAutumn(app,resources);a.open();ids.get('auClockExpand').click();assert.equal(ids.get('auClockSettings').hidden,false);ids.get('auClockPause').click();assert.equal(a.dayNight.sample().running,false);
 assert.equal(a.entries.length,480);const baseline=a.snapshot();let count=0;const clocks=new Set(),devices=new Set();const before=draws;
 for(let page=0;page<14;page++)for(const m of [0,300,360,480,720,960,1080,1260])for(const offset of compact?[0,384]:[0]){a.seek(page*768+offset);a.dayNight.seekMinute(m);a.loop.step(1);a.render();assert.equal(a.dayNight.sample().minute,m);assert.deepEqual(a.stats().errors,[]);for(const [id] of a.timeDevices.clockProbe())clocks.add(id);for(const [id] of a.timeDevices.deviceProbe())devices.add(id);count++;}
 for(let i=0;i<13;i++){a.seek(i*768+384);a.dayNight.seekMinute(1260);a.render();}
 assert.equal(clocks.size,5);assert.equal(devices.size,30);assert(draws>before);
 const selected='a11-14';a.dayNight.seekMinute(720);assert.equal(a.lighting.intensity(selected),0);a.dayNight.seekMinute(1200);assert.equal(a.lighting.intensity(selected),1);assert.deepEqual(a.snapshot().progress,baseline.progress);assert.deepEqual(a.snapshot().states,baseline.states);
 a.lighting.setMode(selected,'off');assert.equal(a.lighting.intensity(selected),0);const saved=a.snapshot();a.lighting.setMode(selected,'auto');a.restore(saved);assert.equal(a.lighting.mode(selected),'off');a.restore(baseline);assert.equal(a.lighting.mode(selected),'auto');
 const old={...baseline};delete old.worldClock;delete old.lighting;a.restore(old);assert.equal(a.dayNight.sample().minute,480);
 // Time control is reachable in the full-screen HUD, unlike the hidden legacy toolbar.
 ids.get('auClockSeek').oninput({target:{value:'1439'}});assert.equal(a.dayNight.sample().label,'23:59');ids.get('auClockPause').click();now+=1000;a.render();assert.equal(a.dayNight.sample().label,'00:05');
 a.dayNight.seekMinute(480);for(let day=0;day<3;day++){now+=240000;a.render();assert.equal(a.dayNight.sample().minute,480);}
 document.hidden=true;events.visibilitychange();const paused=a.dayNight.sample().minute;now+=123456;assert.equal(a.dayNight.sample().minute,paused);document.hidden=false;events.visibilitychange();now+=1000;assert.equal(a.dayNight.sample().minute,486);
 // User-reported V9.1.0 defects: actual foreground movement, light output and legacy migration.
 ids.get('auClockPause').click();a.restore(baseline);a.dayNight.seekMinute(0);
 const traffic=['a01-40','a14-14'];const visited=new Map(traffic.map(id=>[id,new Set()]));
 for(let i=0;i<170;i++){a.loop.step(60);for(const id of traffic){const p=a.positions.get(id),o=a.entries.find(o=>o.id===id);const page=Math.floor((p.trafficX+o.w/2)/768);if(page>=0&&page<14)visited.get(id).add(page);assert(p.moving);assert.equal(a.lighting.intensity(id),1);}}
 for(const id of traffic)assert.equal(visited.get(id).size,14,id+' does not visit all pages');
 for(const id of traffic){const g=a.positions.get(id).trafficX;a.seek(g-a.stats().view/2);a.render();const probe=a.lighting.mobileProbe().find(o=>o.id===id);assert(probe&&probe.power===1&&probe.dir===1,id+' emission not drawn');}
 const movingSave=a.snapshot();a.loop.step(60);a.restore(movingSave);for(const id of traffic)assert.equal(a.positions.get(id).trafficX,movingSave.positions.find(([k])=>k===id)[1].trafficX);
 const legacyTraffic={...baseline,states:[...baseline.states,...traffic.map(id=>[id,true])]};delete legacyTraffic.foregroundTrafficVersion;a.restore(legacyTraffic);a.dayNight.seekMinute(0);a.loop.step(60);for(const id of traffic)assert(a.positions.get(id).moving,id+' old inspect state stalls traffic');
 a.restore(baseline);a.dayNight.seekMinute(0);for(const [id,page] of [['a13-12',12],['a14-11',13],['a14-26',13],['a14-34',13],['a01-13',0]]){a.seek(page*768+a.entries.find(o=>o.id===id).x-a.stats().view/2);a.render();assert.equal(a.lighting.intensity(id),1,id+' midnight light missing');}
 a.seek(438-a.stats().view/2);a.render();assert(a.lighting.mobileProbe().some(p=>p.id==='a01-13'&&p.power===1&&p.target.every(Number.isFinite)));
 a.story.replay();const sweeperPages=new Set();for(let i=0;i<360;i++){a.story.tick(1);const s=a.story.info().find(o=>o.id==='sweep');assert(!s.done);sweeperPages.add(s.page);}assert.equal(sweeperPages.size,14);
 a.restore(baseline);ids.get('auClockPause').click();
 // Every registered click path is exercised separately from the untouched baseline.
 ids.get('auClockPause').click();a.restore(baseline);let activations=0;
 for(const o of a.entries){assert(a.activate(o.id,true),o.id);a.loop.step(1);assert.deepEqual(a.stats().errors,[],o.id);activations++;}
 a.restore(baseline);assert.deepEqual(a.snapshot().progress,baseline.progress);assert.deepEqual(a.snapshot().states,baseline.states);
 a.close();assert(!a.dayNight.sample().running);modes.push({activations,mode:compact?'compact':'desktop',cases:count,seams:13,clocks:clocks.size,devices:devices.size,assetBytes:resources.stats().downloadBytes,decodedBytes:resources.decodedBytes,drawCalls:draws-before});
}
console.log('PASS full runtime recording integration:',JSON.stringify(modes));
