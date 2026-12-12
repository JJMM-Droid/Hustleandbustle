import assert from 'node:assert/strict';
import {autumnData as data} from '../site/code/autumn/data.js';
import {assets as legacy} from '../site/code/asset-manifest.js';
import {staticLightData} from '../site/code/autumn/static-light-data.js';
import {installStories} from '../site/code/autumn/story.js';
import {mobileLights,vehicleAnchors,drawVehicleEmission,drawTorchEmission} from '../site/code/autumn/mobile-lighting.js';
import {createLightControls,createStaticLighting} from '../site/code/autumn/lighting.js';
import {daylight} from '../site/code/autumn/day-night.js';
const entries=data.pages.flatMap((p,i)=>p.objects.map(o=>({...o,page:i,gx:i*768+o.x,baseX:o.x})));
const states=new Map(),progress=new Set(),positions=new Map(),story=installStories(entries,data,states,positions,progress),control=createLightControls();
const visible=story.visibleEntries(),lanterns=visible.filter(o=>o.lantern!==undefined);
assert.equal(Object.keys(mobileLights).length,28);assert.equal(entries.length,480);assert.equal(lanterns.length,6);
assert.equal(data.pages.flatMap(p=>p.objects).filter(o=>o.lantern!==undefined).length,47);
assert.deepEqual(new Set(lanterns.map(o=>o.id)),new Set(Object.keys(mobileLights).filter(id=>mobileLights[id].type==='lantern')));
assert(lanterns.every(o=>staticLightData.sprites[o.lanternKey]));
assert(Object.keys(mobileLights).every(id=>visible.some(o=>o.id===id)));
assert(data.distantTraffic.ids.every(id=>mobileLights[id].type==='road'));
assert(visible.filter(o=>o.action==='drive').every(o=>o.id==='a01-16'||mobileLights[o.id]?.type==='road'));
assert(!mobileLights['a01-16']);assert(!mobileLights['a01-14']);
const rawState=JSON.stringify([...states]);const rawProgress=progress.size;
for(const [id,def] of Object.entries(mobileLights)){
 const pose={moving:true,on:false};assert.equal(control.intensity(id,720,pose),0);
 assert.equal(control.intensity(id,1200,pose),def.type==='parked'?0:1);
 assert.equal(control.intensity(id,0,pose),control.intensity(id,1440,pose));
 for(let m=0;m<1440;m++){const a=control.intensity(id,m,pose),b=control.intensity(id,m+1,pose);assert(a>=0&&a<=1&&Math.abs(a-b)<.06);}
 control.set(id,'on');assert.equal(control.intensity(id,720,pose),1);control.set(id,'off');assert.equal(control.intensity(id,1200,pose),0);control.set(id,'auto');
}
assert.equal(JSON.stringify([...states]),rawState);assert.equal(progress.size,rawProgress);
assert.equal(control.intensity('a01-13',720,{on:true}),1);
assert.equal(control.intensity('a01-20',1200,{on:false,moving:false}),1); // transient stop
assert.equal(control.intensity('a01-20',1200,{on:true,moving:false}),0); // parked by user
assert.equal(control.intensity('a11-05',1200,{done:true}),0);
assert.equal(control.intensity('a01-17',1200,{done:true}),0);
const snap=control.snapshot();control.restore({schema:1,modes:[]},[['a05-04',true],['a06-04',true]]);assert.equal(control.mode('a05-04'),'on');assert.equal(control.mode('a06-04'),'on');control.restore(snap,[['a05-04',true]]);assert.equal(control.mode('a05-04'),'auto');
control.set('a01-13','off');control.set('a11-05','on');const saved=control.snapshot();control.restore(saved);assert.deepEqual(control.snapshot(),saved);assert.throws(()=>control.restore({schema:1,mobileVersion:2,modes:[]}));
// Story advancement and replays do not produce duplicated emitters or alter the lighting modes.
for(const rate of [1,4,12]){story.replay();story.setRate(rate);for(let i=0;i<40;i++){story.tick(1);const actual=story.visibleEntries().filter(o=>o.lantern!==undefined);assert.equal(actual.length,6);assert.equal(new Set(actual.map(o=>o.id)).size,6);}}
assert.deepEqual(control.snapshot(),saved);
// Geometry/render-call tests using the exact stable bounds and source anchor data.
const calls=[];class Ctx{constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.globalCompositeOperation='source-over';this.stack=[];this.transform={a:1,b:0,c:0,d:1,e:0,f:0};}save(){this.stack.push([this.globalAlpha,this.globalCompositeOperation,{...this.transform}]);}restore(){[this.globalAlpha,this.globalCompositeOperation,this.transform]=this.stack.pop();}setTransform(a,b,c,d,e,f){this.transform={a,b,c,d,e,f};}getTransform(){return this.transform;}translate(x,y){this.transform.e+=this.transform.a*x+this.transform.c*y;this.transform.f+=this.transform.b*x+this.transform.d*y;}clearRect(){}clip(path){calls.push(['clip',path]);}createLinearGradient(...a){calls.push(['gradient',...a]);return{addColorStop(){}};}beginPath(){}moveTo(...a){calls.push(['move',...a]);}lineTo(){}closePath(){}fill(){}ellipse(...a){calls.push(['ellipse',...a]);}fillRect(...a){calls.push(['rect',...a]);}drawImage(){calls.push(['image',this.globalCompositeOperation,this.globalAlpha]);}}
const canvas=()=>{const c={width:768,height:1024};const ctx=new Ctx(c);c.getContext=()=>ctx;return c;};globalThis.document={createElement:canvas};const ctx=canvas().getContext();
for(const key of ['green_car','red_car','motorcycle','v896_tractor','v896_truck','v896_sweeper','v8917_car_sage','v8917_car_rust','v8921_mall_truck','v8910_lift_car']){
 const anchors=vehicleAnchors(key,legacy[key]);assert(anchors&&anchors.flat().every(v=>v>=0&&v<=1));calls.length=0;drawVehicleEmission(ctx,key,legacy[key],-50,-50,100,50,1);assert.equal(calls.filter(c=>c[0]==='ellipse').length,2);const g=calls.find(c=>c[0]==='gradient');assert(g[3]>g[1]);calls.length=0;drawVehicleEmission(ctx,key,legacy[key],-50,-50,100,50,0);assert.equal(calls.length,0);
}
calls.length=0;drawVehicleEmission(ctx,'v8912_coach',null,0,0,189,65,1);assert.equal(calls.filter(c=>c[0]==='rect').length,11);assert(calls.every(c=>c[1]>=0&&c[2]>=0&&c[1]+c[3]<=189&&c[2]+c[4]<=65));calls.length=0;drawVehicleEmission(ctx,'v8912_engine',null,0,0,169,65,1);assert.equal(calls.filter(c=>c[0]==='ellipse').length,1);
calls.length=0;drawTorchEmission(ctx,40,50,10,50,1,1);assert.deepEqual(calls.find(c=>c[0]==='gradient'),['gradient',40,50,10,50]);
const renderer=createStaticLighting({width:staticLightData.size[0],height:staticLightData.size[1]},false,createLightControls());const src={im:{},x:0,y:0,w:20,h:30,l:0,t:0,sx:1,sy:1};
renderer.begin(daylight(1200),0,768,[{id:'a01-20',q:{on:false}}]);calls.length=0;
renderer.clipRoad('road-mask',32,()=>{renderer.emit(ctx,lc=>drawVehicleEmission(lc,'green_car',legacy.green_car,0,0,40,20,1));});assert.equal(calls[0][0],'clip');assert(calls.some(c=>c[0]==='gradient'));
ctx.setTransform(-1,0,0,1,200,500);renderer.emit(ctx,lc=>assert.deepEqual(lc.getTransform(),ctx.getTransform())); // flip/translation preserved
for(const o of lanterns){calls.length=0;renderer.carried(ctx,o.lanternKey,src,0,0,20,30,0,0,20,30,1);assert.deepEqual(calls.map(c=>c.slice(0,2)),[['image','destination-out'],['image','source-over']]);}
ctx.globalAlpha=.16;calls.length=0;renderer.carried(ctx,'lantern_sun',src,0,0,20,30,0,0,20,30,1);assert.equal(calls.length,0);ctx.globalAlpha=1;
renderer.begin(daylight(720),0,768,[{id:'a01-13',q:{on:true}}]);calls.length=0;renderer.emit(ctx,lc=>drawTorchEmission(lc,40,50,70,50,1,1));assert(calls.length>0); // daytime task light enables emission layer
renderer.begin(daylight(720),0,768,[{id:'a01-13',q:{on:false}}]);calls.length=0;renderer.emit(ctx,()=>assert.fail('daytime idle'));assert.equal(calls.length,0);
console.log('PASS 28 canonical mobile emitters, 6 carried lanterns / 47 raw records, 40320 schedule intervals, story replay/rate, motion/parking, rail migration, vehicle and torch geometry, clipped and flipped emissions, reflection guard');
