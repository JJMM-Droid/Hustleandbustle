import assert from 'node:assert/strict';
import {autumnData as game} from '../site/code/autumn/data.js';
import {daylight} from '../site/code/autumn/day-night.js';
import {environmentAt} from '../site/code/autumn/environment.js';
import {createLightControls,createStaticLighting} from '../site/code/autumn/lighting.js';
import {staticLightData} from '../site/code/autumn/static-light-data.js';
import {lightRegion,lightStyle,drawSoftBeam,drawSoftPool,transformLightPoint,solidFixtureIds,solidFixtureBounds,beamHit,beamFraction,twilightAccent,groundShadow} from '../site/code/autumn/fine-lighting.js';
import {nearestShore,shoreReflection,waterReflections,reflectionStrokes,drawWaterLight} from '../site/code/autumn/water-light.js';
import {drawLake} from '../site/code/autumn/lake.js';
const origin=game.a6.lakeOrigin, all=game.pages.flatMap((p,page)=>p.objects.map(o=>({...o,page}))), byId=new Map(all.map(o=>[o.id,o]));
assert.equal(origin,12*768);assert.equal(all.filter(o=>o.action==='swim').length,5);
assert(solidFixtureIds.every(id=>byId.has(id)));
const blockers=solidFixtureBounds([{id:'a01-26',q:{x:0,y:0,w:100,h:100}},{id:'person',q:{x:0,y:0,w:50,h:50}}]);assert.equal(blockers.length,1);
assert.equal(beamHit(0,20,100,20,[40,0,20,40]),.4);assert.equal(beamHit(0,50,100,50,[40,0,20,40]),1);assert.equal(beamHit(50,20,100,20,[40,0,20,40]),1);
assert.equal(beamFraction(0,20,100,20,{outside:[[80,0,10,40]]},[{rect:[40,0,20,40]}]),.4);
assert.deepEqual(lightRegion(300,300,0,768).room,[244,275,175,151]);
assert.deepEqual(lightRegion(700,300,0,768).room,[599,275,501,151]); // same room beyond page edge
assert.deepEqual(lightRegion(20,300,768,768).room,[-169,275,501,151]);
assert.equal(lightRegion(10,900,0,768).room,null);
assert(lightRegion(10,900,0,768).outside.length===9);
assert.deepEqual(transformLightPoint({a:-2,b:0,c:0,d:2,e:400,f:300},20,10,.5,.5),[180,160]);
assert.notDeepEqual(lightStyle('street_lamp').color,lightStyle('v896_carved_pumpkin').color);
assert.equal(twilightAccent(daylight(720)).strength,0);
const shadowPose={x:100,y:820,w:40,h:90};assert.equal(groundShadow(daylight(720),shadowPose),null);assert.equal(groundShadow(daylight(0),shadowPose),null);assert(groundShadow(daylight(360),shadowPose).x>120);assert(groundShadow(daylight(1080),shadowPose).x<120);
const source={id:'cafe',x:origin+1252,y:662,width:90,power:1,reach:265};
assert(nearestShore(1252,662).distance<120);
assert(shoreReflection(source,origin).dy===-1);
assert.equal(shoreReflection({...source,power:0},origin),null);
assert.equal(shoreReflection({...source,y:996,reach:180},origin),null);
assert.equal(shoreReflection({...source,x:origin+300,y:900,reach:180},origin),null);
const at=m=>waterReflections(daylight(m),environmentAt(daylight(m)),[],origin);
assert.equal(at(720).length,0);assert.deepEqual(at(1440),at(0));assert(at(1080).some(r=>r.id==='sun'));assert(at(1200).some(r=>r.id==='moon'));
for(let m=0;m<1440;m++){const a=at(m),b=at(m+1);for(const id of ['sun','moon']){const p=a.find(r=>r.id===id),q=b.find(r=>r.id===id);assert(Math.abs((p?.power??0)-(q?.power??0))<.04);if(p&&q)assert(Math.abs(p.x-q.x)<3);}for(const r of a){assert(r.power>=0&&r.power<=1);for(const s of reflectionStrokes(r,1,false,true))assert(Object.values(s).every(Number.isFinite));}}
const r=at(0)[0];assert.deepEqual(reflectionStrokes(r,1,true),reflectionStrokes(r,99,true));assert.notDeepEqual(reflectionStrokes(r,1),reflectionStrokes(r,99));assert(reflectionStrokes(r,1,false,true).length<reflectionStrokes(r,1).length);
class Path{constructor(d){this.d=d;}rect(){}moveTo(){}lineTo(){}closePath(){}}globalThis.Path2D=Path;
const calls=[];class Ctx{constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.globalCompositeOperation='source-over';this.stack=[];this.transform={a:1,b:0,c:0,d:1,e:0,f:0};}save(){this.stack.push([this.globalAlpha,this.globalCompositeOperation,{...this.transform}]);}restore(){[this.globalAlpha,this.globalCompositeOperation,this.transform]=this.stack.pop();}getTransform(){return this.transform;}setTransform(a,b,c,d,e,f){this.transform={a,b,c,d,e,f};}translate(x,y){this.transform.e+=x;this.transform.f+=y;}scale(){}clearRect(){}drawImage(){}beginPath(){}rect(...a){calls.push(['rect',...a]);}clip(...a){calls.push(['clip',...a]);}arc(){}ellipse(){}moveTo(...a){calls.push(['move',...a]);}lineTo(...a){calls.push(['line',...a]);}closePath(){}quadraticCurveTo(){}stroke(){calls.push(['stroke',this.globalCompositeOperation]);}fill(){calls.push(['fill',this.globalCompositeOperation]);}fillRect(){}createRadialGradient(){return{addColorStop(){}};}createLinearGradient(...a){calls.push(['gradient',...a]);return{addColorStop(){}};}}
const canvas=()=>{const c={width:768,height:1024};const ctx=new Ctx(c);c.getContext=()=>ctx;return c;};globalThis.document={createElement:canvas};const ctx=canvas().getContext();
const c=createLightControls(),renderer=createStaticLighting({width:staticLightData.size[0],height:staticLightData.size[1]},false,c),sample=daylight(1200),poseFor=cam=>id=>{const o=byId.get(id);return {...o,x:o.page*768+o.x-cam};};
const sourcesAt=cam=>{renderer.begin(sample,cam,768,[]);return renderer.lakeSources(sample,poseFor(cam));};
const sources=sourcesAt(origin);assert.equal(sources.length,4);assert.deepEqual(sources,sourcesAt(origin+384));assert.deepEqual(sources,sourcesAt(origin+768));
assert.equal(waterReflections(sample,environmentAt(sample),sources,origin).length,5);
c.set('a14-26','off');assert(!waterReflections(sample,environmentAt(sample),sourcesAt(origin),origin).some(r=>r.id==='a14-26'));c.set('a14-26','on');renderer.begin(daylight(720),origin,768,[]);assert(waterReflections(daylight(720),environmentAt(daylight(720)),renderer.lakeSources(daylight(720),poseFor(origin)),origin).some(r=>r.id==='a14-26'));
// Actual lake function: both existing clips, glints before the 5 original bird draws.
const birds=all.filter(o=>o.action==='swim'),states=new Map();for(const cam of [origin,origin+384,origin+768]){calls.length=0;let draws=0;const actual=drawLake(ctx,game,cam,768,3,birds,o=>({...o,x:o.page*768+o.x-cam}),states,()=>{draws++;assert.equal(ctx.globalAlpha,.16);},{sample,env:environmentAt(sample),sources,compact:false});assert.equal(actual.length,5);assert.equal(draws,5);assert.equal(calls[0][0],'clip');assert.equal(calls[1][0],'clip');assert.equal(calls[1].at(-1),'evenodd');assert.equal(ctx.globalAlpha,1);assert.equal(ctx.globalCompositeOperation,'source-over');}
assert.deepEqual(drawLake(ctx,game,0,768,0,[],()=>{},states,()=>{}),[]);
calls.length=0;drawSoftBeam(ctx,0,20,100,20,10,1);assert.equal(calls.filter(c=>c[0]==='gradient').length,3);calls.length=0;drawSoftBeam(ctx,0,20,100,20,10,0);assert.equal(calls.length,0);
drawSoftPool(ctx,{x:300,y:300,r:50,strength:.5},768,0);assert(calls.some(c=>c[0]==='rect'&&c[1]===244));assert.equal(ctx.globalCompositeOperation,'source-over');
renderer.begin(sample,0,768,[{id:'a01-13',q:{on:false}}],[{id:'a01-26',q:{x:40,y:760,w:20,h:60}}]);calls.length=0;
renderer.emit(ctx,lc=>renderer.directional(ctx,lc,0,790,100,790,10,1));const pools=renderer.pools([],sample);const cone=pools.find(p=>p.beam);assert(cone&&cone.tx<60);assert.equal(calls.filter(c=>c[0]==='gradient').length,3);
renderer.begin(sample,0,768,[{id:'a01-20',q:{on:false}}]);renderer.emit(ctx,lc=>renderer.directional(ctx,lc,0,200,80,200,10,1,true));assert(!renderer.pools([],sample).some(p=>p.beam));
console.log('PASS Stage 6: 1440 reflection intervals, 4 bank sources, 3 camera positions, 5 original water birds, calm/compact wave geometry, wall/fixture clipping, seam-connected room, transformed soft cones, daytime/manual source and state independence');
