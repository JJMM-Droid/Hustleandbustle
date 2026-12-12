import assert from 'node:assert/strict';
import {daylight} from '../site/code/autumn/day-night.js';
import {environmentAt,visibleRoomZones,createEnvironment} from '../site/code/autumn/environment.js';
import {roomZones} from '../site/code/autumn/environment-zones.js';
import {readFileSync} from 'node:fs';
assert.equal(roomZones.length,14);
for(const [i,rooms] of roomZones.entries())for(const [j,[l,t,r,b,type]] of rooms.entries()){
 assert(l>=0&&r<=768&&t>=0&&b<=1024&&l<r&&t<b,`bounds ${i}:${j}`);
 assert(type in environmentAt(daylight(0)).interiors);
 for(const [L,T,R,B] of rooms.slice(0,j))assert(r<=L||R<=l||b<=T||B<=t,`overlap ${i}:${j}`);
}
for(let m=0;m<1440;m++){
 const a=environmentAt(daylight(m)),b=environmentAt(daylight(m+1));
 for(const k of ['skyAlpha','night','sun','moon']){assert(a[k]>=0&&a[k]<=1);assert(Math.abs(a[k]-b[k])<.04,k);}
 for(const k of ['outdoor','top','bottom'])for(let i=0;i<3;i++)assert(Math.abs(a[k][i]-b[k][i])<(k==='outdoor'?.04:6),`${k} ${m}`);
 for(const rgb of [a.outdoor,...Object.values(a.interiors)])for(const v of rgb)assert(v>0&&v<=1);
 if(m>=480&&m<=960){assert(a.identity);assert.equal(a.skyAlpha,0);assert.deepEqual(a.outdoor,[1,1,1]);}
}
assert.deepEqual(environmentAt(daylight(0)),environmentAt(daylight(1440)));
assert(environmentAt(daylight(0)).interiors.home[0]>environmentAt(daylight(0)).outdoor[0]);
const image=readFileSync(new URL('../site/assets/day-night/sky-mask.png',import.meta.url));assert.equal(image.readUInt32BE(16),3072);assert.equal(image.readUInt32BE(20),1320);
const small=readFileSync(new URL('../site/assets/day-night/sky-mask-compact.png',import.meta.url));assert.equal(small.readUInt32BE(16),1536);assert.equal(small.readUInt32BE(20),660);
// Canvas recording double: test the actual runtime rendering functions across all
// pages and seam-spanning viewports, without claiming a browser pixel test.
const calls=[];class Ctx{constructor(){this.globalCompositeOperation='source-over';this.globalAlpha=1;}setTransform(){}clearRect(){}fillRect(){}beginPath(){}arc(){}fill(){}createLinearGradient(){return{addColorStop(){}}}createRadialGradient(){return{addColorStop(){}}}save(){this.state=[this.globalCompositeOperation,this.globalAlpha]}restore(){[this.globalCompositeOperation,this.globalAlpha]=this.state}drawImage(...a){calls.push([this.globalCompositeOperation,a.length])}}
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Ctx()})};
const env=createEnvironment({width:3072,height:1320}),out=new Ctx();
let count=0;
for(let i=0;i<14;i++)for(const m of [0,300,360,480,720,960,1080,1200]){
 const s=daylight(m),e=environmentAt(s);calls.length=0;env.drawSky(out,s,e,i*768,768);env.applyAmbient(out,e,i*768,768);assert.equal(out.globalCompositeOperation,'source-over');assert.equal(out.globalAlpha,1);
 if(e.identity)assert.equal(calls.length,0);else{assert(calls.some(c=>c[0]==='destination-in'));assert(calls.some(c=>c[0]==='multiply'));}count++;
}
for(let i=0;i<13;i++){const x=i*768+384,s=daylight(0),e=environmentAt(s);env.drawSky(out,s,e,x,768);env.applyAmbient(out,e,x,768);const zones=visibleRoomZones(x,768);assert(zones.every(z=>Number.isFinite(z[0])));}
const compact=createEnvironment({width:1536,height:660});compact.drawSky(out,daylight(0),environmentAt(daylight(0)),13*768,768);compact.applyAmbient(out,environmentAt(daylight(0)),13*768,768);
console.log('PASS',count,'scene/time render-call cases, 13 seams, 1440 curve intervals, room geometry, sky atlas, day identity');
