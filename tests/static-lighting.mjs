import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {autumnData as game} from '../site/code/autumn/data.js';
import {staticLightData as data} from '../site/code/autumn/static-light-data.js';
import {scheduledLight,circuits,createLightControls,createStaticLighting} from '../site/code/autumn/lighting.js';
import {daylight} from '../site/code/autumn/day-night.js';
import {createEnvironment,environmentAt} from '../site/code/autumn/environment.js';
const objs=game.pages.flatMap(p=>p.objects), ids=Object.keys(data.objects);
assert.equal(ids.length,42);assert.equal(objs.filter(o=>o.action==='glow').length,34);assert(objs.filter(o=>o.action==='glow').every(o=>ids.includes(o.id)));
assert.equal(ids.filter(id=>data.objects[id].mechanical).length,4);
for(const [id,d] of Object.entries(data.objects)){assert(objs.some(o=>o.id===id));assert(data.sprites[d.key]);assert(d.kind in circuits);}
for(const k of Object.keys(circuits)){for(let m=0;m<1440;m++){const a=scheduledLight(k,m),b=scheduledLight(k,m+1);assert(a>=0&&a<=1);assert(Math.abs(a-b)<.06,`${k} ${m}: ${a} ${b}`);}assert.equal(scheduledLight(k,720),0);assert.equal(scheduledLight(k,1440),scheduledLight(k,0));}
assert.equal(scheduledLight('street',1200),1);assert.equal(scheduledLight('street',30),1);assert.equal(scheduledLight('shop',1380),0);assert.equal(scheduledLight('home',30),.22);
assert.equal(scheduledLight('nightshop',0),1);assert.equal(scheduledLight('nightshop',720),0);assert.equal(data.windows[3].length,2);assert(data.windows[4].filter(w=>w[0]<300).every(w=>w[4]==='nightshop'));assert(data.windows[13].every(w=>w[4]==='nightshop'));
const control=createLightControls(),id='a11-14';assert.equal(control.mode(id),'auto');assert.equal(control.intensity(id,1200),1);assert.equal(control.intensity(id,720),0);assert.equal(control.toggle(id,1200),'off');assert.equal(control.intensity(id,1200),0);control.set(id,'on');assert.equal(control.intensity(id,720),1);control.set('a14-26','off');const saved=control.snapshot();const next=createLightControls();next.restore(saved);assert.deepEqual(next.snapshot(),saved);next.set(id,'auto');assert.equal(next.intensity(id,720),0);assert.throws(()=>next.restore({schema:1,modes:[['fake','on']]}));assert.throws(()=>next.restore({schema:1,modes:[[id,'x']]}));assert.throws(()=>next.restore({schema:1,modes:[[id,'on'],[id,'off']]}));next.restore(null,[[id,true],['a14-26',true]]);assert.equal(next.mode(id),'on');assert.equal(next.mode('a14-26'),'auto');
assert.equal(data.windows.length,14);assert(data.windows.every(p=>p.length>0));assert.equal(data.windows.flat().length,79);
assert.equal(data.fixtures.length,14);assert.equal(data.fixtures.flat().length,25);assert.equal(data.addedFixtures.flat().length,3);
for(const p of [...data.windows,...data.fixtures])for(const [x,y,w,h,kind,i] of p){assert(x>=0&&y>=0&&x+w<=768&&y+h<=1024);assert(kind in circuits);assert(data.rects[i]);}
for(const [x,y,w,h] of data.rects)assert(x>=0&&y>=0&&x+w<=data.size[0]&&y+h<=data.size[1]);
for(const [name,s] of [['static-emission.png',1],['static-emission-compact.png',.5]]){const f=readFileSync(new URL('../site/assets/day-night/'+name,import.meta.url));assert.equal(f.readUInt32BE(16),data.size[0]*s);assert.equal(f.readUInt32BE(20),data.size[1]*s);}
// Rendering-call test: distinguish diffuse fill, alpha-occluded emitter pass and final compositing.
const calls=[];class Ctx{constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.globalCompositeOperation='source-over';this.stack=[];}save(){this.stack.push([this.globalAlpha,this.globalCompositeOperation]);}restore(){[this.globalAlpha,this.globalCompositeOperation]=this.stack.pop();}setTransform(){}getTransform(){return{a:1,b:0,c:0,d:1,e:0,f:0}}clearRect(){}fillRect(){}beginPath(){}rect(){}clip(){}createRadialGradient(){return{addColorStop(){}}}drawImage(...args){calls.push([this.globalCompositeOperation,this.globalAlpha,args.length]);}}
const canvas=()=>{const c={width:768,height:1024};const ctx=new Ctx(c);c.getContext=()=>ctx;return c;};globalThis.document={createElement:canvas};
const renderer=createStaticLighting({width:data.size[0],height:data.size[1]},false,createLightControls()),ctx=canvas().getContext(),pose={id:'a11-14',q:{x:350,y:710,w:30,h:79}},src={im:{},x:0,y:0,w:20,h:30,l:0,t:0,sx:1,sy:1};
let total=0;for(let i=0;i<14;i++)for(const minute of [0,360,480,720,1020,1080,1200,1380]){calls.length=0;const sample=daylight(minute);renderer.begin(sample,i*768,768,[]);renderer.composite(ctx);if(minute===720)assert.equal(calls.length,0);assert.equal(ctx.globalCompositeOperation,'source-over');total++;}
renderer.begin(daylight(1200),10*768,768,[pose]);calls.length=0;renderer.sprite(ctx,pose.id,'street_lamp',true,src,0,0,20,30,0,0,20,30);assert.deepEqual(calls.map(x=>x[0]),['destination-out','source-over']);renderer.sprite(ctx,'person','person',false,src,0,0,20,30,0,0,20,30);assert.equal(calls.at(-1)[0],'destination-out');renderer.composite(ctx);assert.equal(calls.at(-1)[0],'source-over');const pools=renderer.pools([pose],daylight(1200));assert(pools.length>=1);assert(pools[0].strength>0);
const env=createEnvironment(null);env.applyAmbient(ctx,environmentAt(daylight(1200)),10*768,768,daylight(1200),pools);
console.log('PASS',ids.length,'static objects, 79 window masks, '+data.fixtures.flat().length+' embedded fixtures,',total,'scene/time calls, 11520 schedule intervals, manual controls, migration, atlas dimensions, occlusion calls and local spill');
