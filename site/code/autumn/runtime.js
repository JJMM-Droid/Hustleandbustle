import {lightStyle,drawGroundShadow} from './fine-lighting.js';
import {materials,drawMaterialSprite,materialManifest} from '../art-pipeline/materials.js';
import {installStories} from './story.js';
import {drawLake} from './lake.js';
import {autumnData as data} from './data.js';
import {createLoop} from '../engine/core/loop.js';
import {createWorldClock} from './day-night.js';
import {createEnvironment,environmentAt} from './environment.js';
import {createLightControls,createStaticLighting,staticLights,drawShopFixtureBodies} from './lighting.js';
import {mobileLights,foregroundTraffic,advanceForeground,drawVehicleEmission,drawTorchEmission} from './mobile-lighting.js';
import {clockObjects,clockAngles,drawClockFace,drawClockHands,deviceObjects,devicePower,drawDeviceEmission,heatDevice,liftDirection,drawLiftIndicator,drawChestnutSteam,createChime} from './time-devices.js';
import {assets as nightAssets} from '../asset-manifest.js';
const PW=768,H=1024,N=data.pages.length,WW=PW*N,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// V8.9.14: one continuous road centreline for both drawing and traffic, in world coordinates.
const trafficIds=new Set(data.distantTraffic.ids),trafficCfg=data.distantTraffic;
const groundRoadY=g=>218+37*Math.sin(g/630)+19*Math.cos(g/211);
const smoothRoad=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function distantRoadY(g){const [a,b]=trafficCfg.bridge,r=trafficCfg.rampLength,d=trafficCfg.deckY;if(g>=a&&g<=b)return d;if(g>a-r&&g<a){const t=smoothRoad((g-(a-r))/r);return groundRoadY(g)*(1-t)+d*t;}if(g>b&&g<b+r){const t=smoothRoad((g-b)/r);return d*(1-t)+groundRoadY(g)*t;}return groundRoadY(g);}
function distantDirection(o){return ['a03-04','a04-03','a07-18'].includes(o.id)?-1:1;}
function distantGX(o,p){return Number.isFinite(p.trafficX)?p.trafficX:o.page*PW+p.x;}
function distantPose(o,p){const gx=distantGX(o,p),dir=Number.isFinite(p.trafficX)?p.direction:distantDirection(o),cx=gx+o.w/2;return {gx,dir,y:distantRoadY(cx)+(dir===1?4:-4)-o.h};}
const fullWidth=()=>Math.max(2,Math.min(3072,Math.round(innerWidth/Math.max(1,innerHeight)*1024/2)*2));
const actionNames={repair:'检查 / 维修水管',walk:'行走',wave:'挥手 / 动作',drive:'行驶 / 停车',wheel:'转动轮组',spin:'旋转',swing:'摆动',glow:'亮灯',flap:'展翅',jet:'流水',swim:'游动',dance:'舞蹈',music:'演奏动作',toggle:'切换状态',inspect:'查看细节',wiggle:'轻动',sweep:'清扫落叶',escalate:'扶梯运行',elevate:'电梯运行'};
import {blit} from '../runtime/folio-loader.js';

const rand=(i)=>{const v=Math.sin(i*98.317+12.8)*43758.5453;return v-Math.floor(v);};
function dl(name,data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),500);}
/* 秋日小镇 · 纸上长街 | 2.5D art direction
Brief: 14 connected cutaway scenes from V8.9.21, V9.1 day/night masks and live atlas prints.
Subject: follow the lantern procession along 10752 units of street. Keep every shop legible.
Stock: 1.6 unit board, 1.2 fibres, tooth .085. Oat #efdab1, brick #ad4933,
maple #dd792c, quince #f5b848, pine #41675a, walnut #583326, shadow #70371f.
Light: cream from upper left 52/48 deg, fill .3, navy at night via original light pass.
Lens: parallel elevation for registered interiors, 42 deg floor returns, sharp rooms,
depth blur 3px on close leaves. 768x1024 leaf, responsive 1-4 leaf desktop + mobile.
Ground: stone kerb and leaf litter, inset lake. Types: layered gables, shingles, lintels,
sills, folded walls, platforms, rails, cornices, lake banks, groves, folded leaf pairs,
berries, clouds, awnings, lanterns, figures, animals, vehicles and furniture.
Motion: crease wave over .9s, .06s stagger, wind, 3 depth speeds. Retain flocks,
pedestrians, traffic, autumn weather, night lights. Silent. Avoid halos and glossy fills.
QA: check 14 day/night views, 13 joins and front/rear layers on both builds.
*/
function makeStreet(blit){
/*
MIT License

Copyright (c) 2026 Shikhar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function rng(seed = 1) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toRGB(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** Linear mix of two hex colours. */
function mix(a, b, t) {
  const A = toRGB(a), B = toRGB(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
/** Paper-safe shading: k < 0 darkens toward warm umber (never grey or black), k > 0 lightens toward warm white. */
function shade(c, k) {
  return k < 0 ? mix(c, '#2b1a0e', Math.min(1, -k)) : mix(c, '#fff7e8', Math.min(1, k));
}
const shade_ = shade; // for scopes where `shade` is an option name
function rgba(c, a) {
  const [r, g, b] = toRGB(c);
  return `rgba(${r},${g},${b},${a})`;
}

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// ---------------------------------------------------------------------------------------------------------------
// noise
// ---------------------------------------------------------------------------------------------------------------

/** Tileable value noise on a size x size grid with `cells` lattice cells per side; values in [0, 1]. */
function tileNoise(size, cells, r) {
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  const out = new Float32Array(size * size);
  const s = cells / size;
  for (let y = 0; y < size; y++) {
    const fy = y * s, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x * s, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % cells, c1 = (x0 + 1) % cells;
      const a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * sx;
      const b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * sx;
      out[y * size + x] = a + (b - a) * sy;
    }
  }
  return out;
}

/** 1D smooth noise for edges: returns f(t) with values in [-1, 1], period `period` samples. */
function edgeNoise(r, period = 64) {
  const v = Array.from({ length: period }, () => r() * 2 - 1);
  return (t) => {
    const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
    const a = v[((i % period) + period) % period], b = v[(((i + 1) % period) + period) % period];
    return a + (b - a) * s;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// paper sheets
// ---------------------------------------------------------------------------------------------------------------

/**
 * A tileable sheet of paper: base colour + low-frequency mottling + fibres + inclusions + grain.
 * Use it as the albedo of every surface (multiply your print over it) and derive the normal map from it.
 * fibres / mottle / grain are strengths: 0 = off, 1 = default cardstock. Kraft: fibres 1.6, mottle 0.09.
 * Watercolour paper: mottle 0.08, grain 0.05, fibres 0.5. Smooth printer card: fibres 0.4, mottle 0.02.
 */
function paperSheet({ size = 512, color = '#f3ead9', seed = 7, fibres = 1, mottle = 0.07, grain = 0.045, tooth = 0.07, inclusions = 1, direction = 0.35 } = {}) {
  const r = rng(seed);
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  // mottling (cloudy density of the pulp) and grain, as a multiply on the base
  // mottle (cloud of the pulp), tooth (the embossed texture of heavy paper, features ~4-6 texels: it must survive being
  // shrunk on screen, or only "felt" remains) and per-texel grain
  const lo = tileNoise(size, 6, r), mid = tileNoise(size, 24, r), th = tileNoise(size, Math.max(8, Math.round(size / 5)), r);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0, p = 0; i < lo.length; i++, p += 4) {
    const m = 1 + mottle * ((lo[i] - 0.5) * 1.4 + (mid[i] - 0.5) * 0.6) + tooth * (th[i] - 0.5) * 2 + grain * (r() - 0.5) * 2;
    d[p] *= m; d[p + 1] *= m; d[p + 2] *= m * 0.995;
  }
  g.putImageData(img, 0, 0);
  // fibres: short, slightly curved strands, mostly lighter than the sheet, a few darker; drawn wrapped so it tiles
  const n = Math.round((size * size) / 260 * fibres);
  const lightF = rgba(mix(color, '#ffffff', 0.7), 0.24), darkF = rgba(shade(color, -0.45), 0.14);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size;
    const a = (r() < direction ? 0.15 * (r() - 0.5) : r() * Math.PI);
    const len = 3 + r() * r() * 30, bend = (r() - 0.5) * len * 0.5;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    g.strokeStyle = r() < 0.72 ? lightF : darkF;
    g.lineWidth = 0.6 + r() * 1.0; // wide enough to survive minification (sub-pixel fibres read as felt)
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox + len < 0 || x + ox - len > size || y + oy + len < 0 || y + oy - len > size) continue;
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + dx * 0.5 - dy / len * bend, y + oy + dy * 0.5 + dx / len * bend, x + ox + dx, y + oy + dy);
      g.stroke();
    }
  }
  // inclusions: rare dark specks and tiny light flecks (recycled pulp)
  const k = Math.round((size * size) / 9000 * inclusions);
  for (let i = 0; i < k; i++) {
    g.fillStyle = r() < 0.6 ? rgba(shade(color, -0.6), 0.25 + r() * 0.3) : rgba('#ffffff', 0.35);
    g.beginPath();
    g.ellipse(r() * size, r() * size, 0.4 + r() * 0.9, 0.3 + r() * 0.6, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}
const stock=paperSheet({size:256,color:'#808080',fibres:1.2,tooth:.085,grain:.08});
function print(g,w,h){
 g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.82;g.fillStyle=g.createPattern(stock,'repeat');g.fillRect(0,0,w,h);g.restore()
}
const ink='#623724',ivory='#ffe5a6';
function poly(g,p,color,d=0){
 g.save();g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();
 if(d){g.shadowColor='#56281586';g.shadowOffsetX=d*.84;g.shadowOffsetY=d;g.shadowBlur=d*1.1}
 g.fillStyle=color;g.fill();g.shadowColor='transparent';
 if(d){g.lineWidth=1.5;g.strokeStyle='#5d321fc4';g.stroke();g.clip();g.translate(1.2,1.6);g.strokeStyle='#ffedbad0';g.lineWidth=2;g.stroke()}
 g.restore()
}
function leaf(g,x,y,r,a,k){
 g.save();g.translate(x,y);g.rotate(a);g.scale(r,r);
 const blade=new Path2D('M0 0 Q-0.81 -0.51 0 -1.53 Q0.78 -0.64 0 0Z');
 g.shadowColor='#54251499';g.shadowBlur=3;g.shadowOffsetX=2;g.shadowOffsetY=3;g.fillStyle=k;g.fill(blade);g.shadowColor='transparent';g.clip(blade);
 g.fillStyle='#7a24194c';g.fillRect(0,-1.6,.6,2);
 g.translate(.064,.036);g.lineWidth=.083;g.strokeStyle='#fff1b592';g.stroke(blade);g.restore()
}
const rooms=[
 [[244,275,419,426,'home'],[426,275,592,426,'home'],[599,275,768,426,'home'],[244,438,419,588,'home'],[599,438,768,588,'home'],[87,601,235,755,'home'],[244,601,419,755,'home'],[426,601,592,755,'home'],[599,601,768,755,'home']],
 [[0,276,332,426,'home'],[0,438,332,588,'home'],[0,600,332,755,'home']],
 [[43,696,259,761,'shop']],
 [[34,551,341,785,'service'],[358,551,744,785,'nightshop']],
 [[48,644,276,780,'nightshop'],[310,291,768,397,'public'],[310,406,768,574,'public'],[310,587,768,785,'public']],
 [[0,291,768,397,'public'],[0,406,768,574,'public'],[12,594,312,779,'shop'],[319,594,501,779,'shop'],[508,594,753,779,'public']],
 [[35,626,178,778,'public'],[185,626,364,778,'public'],[371,626,474,778,'public']],
 [[143,135,732,275,'public'],[143,284,732,434,'public'],[143,443,732,598,'public'],[143,607,732,778,'public']],
 [[25,590,190,774,'shop'],[210,590,393,774,'shop'],[413,590,591,774,'shop']],
 [[30,310,222,452,'shop'],[33,640,219,754,'shop'],[271,304,527,470,'shop'],[274,640,524,754,'shop'],[568,366,743,502,'shop'],[568,640,743,754,'shop']],
 [[13,139,353,305,'service'],[13,329,353,495,'service'],[13,519,353,685,'service'],[13,707,353,785,'service'],[379,139,768,312,'shop'],[379,329,768,502,'shop'],[379,519,768,692,'shop'],[379,707,768,785,'shop']],
 [[0,139,618,312,'shop'],[0,329,618,502,'shop'],[0,519,618,692,'shop'],[0,707,618,785,'shop'],[635,145,747,690,'service'],[635,707,747,785,'public']],
 [],
 [[337,627,744,782,'nightshop']]
];
const terra=['#913b29','#b94b2e','#d26b36','#df883f','#a84029'], gold=['#cb6925','#e89932','#efac38','#f5c759','#ae4927'],pine=['#355852','#55715b','#8a923e','#a4a24b','#ca7832'];
const colors=[terra,gold,pine];
function bar(g,x,y,w,h,k){g.fillStyle=k;g.fillRect(x,y,w,h)}
function groove(g,p,w,k){
 g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.strokeStyle=k;g.lineWidth=w;g.stroke()
}
function shelf(g,l,y,r,col){
 const d=11;
 poly(g,[l,y-d,r,y-d,r,y,l,y],'#d7a465',6);
 for(let u=l+23;u<r-4;u+=39)groove(g,[u,y-10,u-4,y],1,'#73482788');
 bar(g,l,y,r-l,6,col);bar(g,l,y,r-l,1.6,ivory);bar(g,l,y+6,r-l,2,ink)
}
function recess(g,z,i){
 const [a,y,b,end,t]=z,l=a? a:-40,r=b===768?808:b,h=end-y;
 const k=t==='home'?'#9d4f31':t==='service'?'#47716d':['#90442e','#35605c','#945435'][i%3];
 const cast=g.createLinearGradient(0,y,0,y+Math.min(60,h*.4));cast.addColorStop(0,'#44201a9c');cast.addColorStop(1,'#62241100');bar(g,l,y,r-l,h,cast);
 const wash=g.createLinearGradient(l,0,l+42,0);wash.addColorStop(0,'#67271182');wash.addColorStop(1,'#75281200');bar(g,l,y,r-l,h,wash);
 poly(g,[l-4,y-2,l+11,y+11,l+11,end-12,l-4,end+1],k,3);
 poly(g,[r-9,y+10,r+3,y-3,r+3,end,r-9,end-12],'#dfb473',2);
 poly(g,[l-4,y-3,r+2,y-3,r-9,y+9,l+11,y+9],'#794428',3);
 bar(g,l-3,y,2,h,ivory);bar(g,r-2,y,2,h,'#ffe6ad');
 shelf(g,l-4,end,r+4,k)
}
// Ridgelines traced in local coordinates. Each slope gets a folded return and a second ink.
const roofs=[
 [[218,270,485,74,767,224]],[[0,224,330,264]],[[79,440,229,311,423,393],[415,380,518,328,673,404],[19,699,63,650,241,650,277,699]],
 [[18,511,752,511]],[[35,356,161,277,288,356],[300,281,777,281]], [[-9,281,760,281]],
 [[12,368,82,301,227,301,299,368],[81,210,137,84,192,210],[305,368,392,307,511,368],[17,589,78,536,431,536,485,589]],
 [[122,119,149,99,722,99,755,119]],
 [[1,332,105,242,207,332],[195,247,299,152,416,247],[398,340,497,243,600,340],[603,277,680,169,760,277]],
 [[3,205,85,126,166,136,245,205],[249,292,278,226,466,204,548,292],[547,358,650,275,762,358]],
 [[-8,127,775,127]], [[-7,127,770,127]],[[48,368,143,310,249,368]], [[319,609,506,550,748,609]]
];
function roof(g,p,i,j){
 const k=[0,1,2,6,8,9,12,13].includes(i)?terra:pine;
 g.save();g.lineJoin='round';
 for(let n=2;n<p.length;n+=2){
  let [x,y,u,v]=p.slice(n-2,n+2);
  poly(g,[x,y,x+10,y-13,u+10,v-13,u,v],k[2],7);
  for(let m=.03;m<.99;m+=21/Math.hypot(u-x,v-y)){
   const a=x+(u-x)*m,b=y+(v-y)*m;
   groove(g,[a,b,a+9,b-12],2,k[0]);groove(g,[a+2,b,a+11,b-12],1,ivory)
  }
 }
 groove(g,p,10,ink);groove(g,p,7,k[1]);groove(g,p.map((v,n)=>n%2?v-3:v),1.8,ivory);g.restore()
}
function spray(g,x,y,s,seed,pal){
 const rnd=rng(seed);g.save();g.translate(x,y);g.scale(s,s);
 for(let j=-2;j<=2;j++){
  let a=j*.48+rnd()*.22,d=38+rnd()*29,u=d*Math.sin(a),v=-d*Math.cos(a);
  groove(g,[0,0,u,v],4,ink);
  for(let h=0;h<4;h++)leaf(g,u*(.38+h*.2),v*(.38+h*.2),13+rnd()*10,a+(h===3?0:h%2?.85:-.85),pal[Math.floor(rnd()*5)])
 }
 for(let j=0;j<6;j++){let a=rnd()*42-21,b=-rnd()*26-7;
 g.beginPath();g.arc(a,b,4.5,0,7);g.fillStyle=j%2?'#9d3425':'#df5832';g.fill();bar(g,a-2,b-3,2.5,2,ivory)}
 g.restore()
}
const gardens=[
 [[48,211,1.9,0],[96,294,1.1,1],[39,764,.86,2]],
 [[643,504,1.65,0],[717,589,1.35,1],[508,766,.75,2]],
 [[69,579,1.18,1],[723,453,1.35,0],[342,784,.7,2],[649,776,.9,1]],
 [[331,368,.96,1],[692,394,1.02,0]],
 [[20,501,.87,1],[285,771,.52,2]],[[41,281,.53,1],[736,281,.5,0]],
 [[526,481,.84,0],[723,432,1.05,1],[602,770,.68,2]],
 [[54,771,1.11,0],[94,775,.6,2]],[[182,499,.98,1],[209,430,.71,0]],
 [[278,228,.85,0],[737,282,1.04,1]],
 [[40,111,.58,2],[280,117,.62,0]],[[445,115,.64,1],[674,116,.56,2]],
 [[52,450,1.05,1],[565,365,.95,0],[699,439,.66,1],[458,777,.85,2]],
 [[91,363,.86,1],[506,325,.89,0],[645,352,.85,1],[295,775,.73,2]]
];
// Folded fabric cards above the open shop fronts, with an overhanging scalloped valance.
const awnings={
 2:[[46,705,258,0]],4:[[44,654,274,2]],5:[[16,604,308,0],[325,604,495,1]],
 6:[[37,635,175,2],[189,635,360,1],[376,635,473,0]],
 8:[[24,601,190,2],[211,601,390,0],[411,601,590,1]],
 9:[[33,648,220,0],[272,648,525,2],[564,648,746,0]],
 13:[[342,620,539,2],[552,620,737,0]]
};
function canopy(g,l,y,r,k){
 const n=Math.round((r-l)/23)|1,d=(r-l)/n;
 for(let j=0;j<n;j++){
  const u=l+d*j,v=u+d,co=j%2?'#f6d99b':colors[k][1];
  poly(g,[u,y-10,v+.4,y-10,v+5,y+3,u+5,y+3],co,2);
  const a=u+5,b=v+5;
  poly(g,[a,y+3,b,y+3,b,y+10,b-4,y+14,a+4,y+14,a,y+10],j%2?'#e9bd77':colors[k][0],4);
  groove(g,[a,y+3,b,y+3],2,'#ffefbc')
 }
}

function board(i,img,ratio){
 const out=makeCanvas(768*ratio,1024*ratio),g=out.getContext('2d');g.scale(ratio,ratio);
 g.filter='saturate(1.38) contrast(1.12) brightness(.976)';g.drawImage(img,0,0,768,1024);g.filter='none';
 const random=rng(981+i);
 // pavement flags, laid on a staggered grid across the panorama
 for(let r=0;r<7;r++)for(let j=-1;j<12;j++){
  const x=j*64+r%2*32,y=799+34*r;
  poly(g,[x+2,y,x+63,y,x+57,y+32,x-5,y+32],random()>.5?'#fff2cf29':'#894c2412');
  groove(g,[x+2,y,x+62,y],1.4,'#fff0c577')
 }
 shelf(g,-35,794,804,'#995335');
 if(i===13||i===12){
  const p=i===12?[584,541,601,492,652,453,702,448,789,452]:[-21,452,69,462,172,461,299,446,427,448,573,462,780,476];
  g.save();g.lineJoin='round';groove(g,p,9,'#775332');groove(g,p,6,'#abb15a');groove(g,p,2,'#e5d393');g.restore()
 }
 rooms[i].forEach(z=>recess(g,z,i));
 roofs[i].forEach((p,j)=>roof(g,p,i,j));
 for(const [x,y,s,k] of gardens[i]){
  const length=({3:68,12:38,13:34,6:43,8:48,9:29})[i]||16;
  if(y>720||y<150)continue;
  const b=y+length;
  poly(g,[x-3,y-12,x+3,y-12,x+6,b,x-6,b],ink,2);groove(g,[x-1,y-11,x-2,b],2,'#ce8d51');
  if([3,12,13].includes(i)){g.fillStyle='#5e3f2744';g.beginPath();g.ellipse(x+12,b,25,4,0,0,7);g.fill()}
 }
 for(let j=0;j<24;j++)leaf(g,12+random()*744,810+random()*206,3+random()*5,random()*6,gold[j%5]);
 for(const row of awnings[i]||[])canopy(g,...row);
 print(g,768,1024);return out
}
const tiles=new Map(),cards=new Map(),ids=new WeakMap();let serial=0,area=0;
function base(i,img,low){
 if(!tiles.has(i)){
  if(tiles.size>=6)tiles.delete(tiles.keys().next().value);
  tiles.set(i,board(i,img,low?1:1.5))
 }
 const v=tiles.get(i);tiles.delete(i);tiles.set(i,v);return v
}
let tilt=0,clock=0,opened=0;
const folds=new Map();
function touch(id,t){folds.set(id,t)}
function hinge(c,id,t,paused){
 const born=folds.get(id);if(paused||born===undefined)return;
 const dt=t-born;if(dt>=.8||dt<0){folds.delete(id);return}
 const a=.63*Math.sin(11*dt)*Math.exp(-4.6*dt);
 c.transform(1,0,.14*Math.sin(a),Math.cos(a)-.28*Math.sin(a),0,0)
}
function card(c,a,sx,sy,sw,sh,x,y,w,h){
 if(!a||w<5||h<5||w*h>180000)return blit(c,a,sx,sy,sw,sh,x,y,w,h);
 if(!ids.has(a))ids.set(a,++serial);
 const key=[ids.get(a),sx,sy,sw,sh,Math.round(w),Math.round(h),c.getTransform().a<0].join('/');
 let v=cards.get(key);
 if(!v){
  const S=1.6,P=21,W=Math.ceil(w*S),H=Math.ceil(h*S),D=c.getTransform().a<0?-1:1;
  const cut=makeCanvas(W,H),t=cut.getContext('2d');
  t.filter='saturate(1.43) contrast(1.13)';blit(t,a,sx,sy,sw,sh,0,0,W,H);t.filter='none';
  const out=makeCanvas(W+P*2,H+P*2),g=out.getContext('2d');
  g.shadowColor='#522416a8';g.shadowBlur=6;g.shadowOffsetX=D*6;g.shadowOffsetY=7;
  g.drawImage(cut,P,P);g.shadowColor='transparent';
  t.globalCompositeOperation='source-in';bar(t,0,0,W,H,'#593222');
  g.drawImage(cut,P+D*2,P+2);g.drawImage(cut,P+D,P+1);
  bar(t,0,0,W,H,'#ffe5a7');g.drawImage(cut,P-D*1.45,P-1.7);
  t.clearRect(0,0,W,H);t.globalCompositeOperation='source-over';t.filter='saturate(1.46) contrast(1.16)';
  blit(t,a,sx,sy,sw,sh,0,0,W,H);t.filter='none';
  t.globalCompositeOperation='source-atop';t.globalAlpha=.105;t.fillStyle=t.createPattern(stock,'repeat');t.fillRect(0,0,W,H);
  g.drawImage(cut,P,P);v={out,P,W,H};area+=out.width*out.height;
  while(area>4100000&&cards.size){const k=cards.keys().next().value,f=cards.get(k).out;area-=f.width*f.height;cards.delete(k)}
  cards.set(key,v)
 }
 const {out,P,W,H}=v;
 c.save();
 if(y<0&&Math.abs(y+h)<1&&h>24){
  const dt=Math.max(0,clock-(ids.get(a)%4)*.06);
  const angle=dt<1?1.24*Math.exp(-5*dt)*Math.cos(8*dt):0;
  c.transform(1,0,tilt+.13*Math.sin(angle),Math.cos(angle)-.24*Math.sin(angle),0,0)
 }
 c.drawImage(out,x-P*w/W,y-P*h/H,out.width*w/W,out.height*h/H);c.restore()
}
const bouquets=[];
for(let n=0;n<9;n++){
 const b=makeCanvas(290,170),g=b.getContext('2d');
 spray(g,138,151,1.43,311+n,colors[n%3]);spray(g,78,162,.92,849+n,colors[(n+1)%3]);
 const soft=makeCanvas(290,170),s=soft.getContext('2d');s.filter='blur(2.3px)';s.drawImage(b,0,0);bouquets.push(soft)
}
const clouds=[];
for(let j=0;j<5;j++){
 const b=makeCanvas(240,85),g=b.getContext('2d'),rnd=rng(357+j);
 for(let n=0;n<2;n++){
  g.beginPath();g.moveTo(14+n*20,62+n*7);
  for(let z=0;z<4;z++){
   const x=z*47+14+n*20,y=62+n*7,h=(z===1?45:18)+rnd()*13;
   g.bezierCurveTo(x,y-h,x+46,y-h,x+47,y)
  }
  g.closePath();g.fillStyle=n?'#e6d6b8':'#fff0cc';g.shadowColor='#55412459';g.shadowBlur=5;g.shadowOffsetY=4;g.fill()
 }
 clouds.push(b)
}
// A second, travelling paper theatre behind the original skyline stencil.
const panorama=makeCanvas(2048,330),hills=panorama.getContext('2d');
for(let n=0;n<3;n++){
 const path=[-8,340],rnd=rng(n+455);
 for(let j=-1;j<=257;j++){
  const u=j*8,a=Math.PI*u/1024;
  path.push(u,126+n*39+Math.sin(a*3+n*2)*22+Math.cos(a*5+n)*14+Math.sin(a*8+n)*4+rnd()*2)
 }
 path.push(2056,340);poly(hills,path,['#a1aea0','#899b7c','#a7aa65'][n],8);
 for(let j=0;j<95;j++){
  let m=2+Math.floor(rnd()*254),u=8*m,y=path[(m+2)*2+1]+9;
  if(Math.sin(m*.18+n)<.18||u<18||u>2027)continue;
  const h=12+rnd()*23;
  poly(hills,[u-9,y,u,y-h,u+9,y],n===0?'#758e80':'#617e63',2);
  poly(hills,[u,y,u,y-h,u+9,y],'#314a3c55')
 }
}
hills.globalCompositeOperation='source-atop';hills.globalAlpha=.12;hills.fillStyle=hills.createPattern(stock,'repeat');hills.fillRect(0,0,2048,330);
const travel=makeCanvas(1,330),sc=travel.getContext('2d'),crowns=new Map();
function backdrop(c,x,w,t,night,mask){
 if(travel.width!==Math.ceil(w))travel.width=Math.ceil(w);
 sc.clearRect(0,0,w,330);sc.save();sc.globalAlpha=.91-night*.57;
 const pos=x*.46-t*1.6;
 for(let j=Math.floor(pos/410)-1;j<=(pos+w)/410;j++){
  const k=(j%5+5)%5;sc.drawImage(clouds[k],j*410-pos+33,7+Math.sin(j*2)*20,128+k*16,45+k*5)
 }
 sc.restore();
 for(let j=-(x*.68%2048);j<w;j+=2048)sc.drawImage(panorama,Math.round(j),0);
 const scale=mask.width/3072;
 sc.globalCompositeOperation='destination-in';
 // A single composite is needed at seams; clip each stencil to its own page.
 for(let i=Math.floor(x/768);i<Math.min(14,(x+w)/768);i++){
  const l=Math.round(i*768-x);
  sc.save();sc.beginPath();sc.rect(l,0,768,330);sc.clip();
  sc.drawImage(mask,i%4*768*scale,Math.floor(i/4)*330*scale,768*scale,330*scale,l,0,768,330);sc.restore()
 }
 sc.globalCompositeOperation='source-over';c.drawImage(travel,0,0)
}
function sky(c,x,w,t,night,mask,stop){
 clock=stop?2:t-opened;tilt=.019*Math.sin(x/224);
 backdrop(c,x,w,t,night,mask);
 for(let i=Math.max(0,Math.floor((x-180)/768));i<Math.min(14,(x+w+180)/768);i++){
  const ox=i*768-x;
  gardens[i].forEach(([u,y,s,k],j)=>{
   const id=i*10+j;
   if(!crowns.has(id)){
    const b=makeCanvas(226,132),g=b.getContext('2d');spray(g,113,124,1,41+i*31+j,colors[k]);crowns.set(id,b)
   }
   c.save();c.translate(ox+u,y);
   c.rotate(.024*Math.sin(t*1.13+id)+Math.sin((ox+u-w*.5)*.003)*.044);
   c.drawImage(crowns.get(id),-113*s,-124*s,226*s,132*s);c.restore()
  });
  // Front lip of each room projects towards the viewer around the back wall.
  for(const [l,a,r,b] of rooms[i]){
   const u=ox+l,v=ox+r,shift=7*Math.tanh((w*.5-(u+v)*.5)/360);
   if(v<0||u>w)continue;
   if(l>0)poly(c,[u-3,a,u+shift+6,a+9,u+shift+6,b-10,u-3,b],'#82421fa3');
   if(r<768)poly(c,[v+2,a,v+shift-6,a+9,v+shift-6,b-10,v+2,b],'#ffd492a6');
   groove(c,[u,b-1,v,b-1],1.6,'#ffdead')
  }
 }
}
function near(c,x,w,t){
 const pos=x*1.15;
 for(let j=Math.floor(pos/390)-1;j<=(pos+w)/390+1;j++){
  const k=(j*7+9)%9;
  c.save();c.translate(j*390-pos+52*Math.sin(j*43),1088+10*Math.sin(j*7));c.rotate(Math.sin(j+t*.8)*.045);
  c.drawImage(bouquets[k],-145,-157,290,170);c.restore()
 }
}
return {base,card,sky,near,hinge,touch,open(t){opened=t}}
}
export function setupAutumn(app,resources){
 const launch=document.createElement('button');launch.id='openautumn';launch.textContent='🍂 秋季小镇 · 14 场景';launch.style.cssText='background:#906f3f;color:#fff1d3;border-color:#bda477;font-weight:650';document.querySelector('#worldmode').after(launch);
 const dialog=document.createElement('dialog');dialog.id='autumntown';dialog.innerHTML=`<header class="au-head"><div><small>AUTUMNTOWN / V9.2.0</small><h2>秋日小镇 · 纸上长街</h2><p>绘本参考 / 原创分层场景扩展 · 拖动地图，发现秋日故事</p></div><button id="auClose">关闭小镇 ✕</button></header><div class="au-toolbar"><button id="auPrev">←</button><select id="auPage" aria-label="场景"></select><button id="auNext">→</button><button id="auMode">单页模式</button><button id="auPause">暂停</button><button id="auMarkers">热点：关</button><button id="auMaterial">材质：关</button><button id="auWeather">落叶：开</button><select id="auStoryRate" aria-label="故事速度"><option value="1">故事速度 1×</option><option value="4">故事速度 4×</option><option value="12">故事速度 12×</option></select><button id="auReplay">重演队伍</button><button id="auSave">导出存档</button><label class="au-file">导入存档<input id="auLoad" type="file" accept="application/json,.json"></label></div><input type="range" id="auRange" min="0" step="1" value="0" aria-label="世界位置"><div class="au-layout"><div class="au-stage"><canvas id="auCanvas" width="1152" height="1024" tabindex="0" aria-label="秋季小镇游戏场景"></canvas><div class="au-status"><span id="auStatus">正在加载秋季场景…</span><span id="auMemory"></span></div></div><aside class="au-side"><div class="au-kicker">发现进度</div><div class="au-progress"><div id="auBar"></div></div><strong id="auCount"></strong><h3 id="auTitle"></h3><p id="auDesc"></p><div class="au-detail"><strong id="auSelected">点击场景中的物件</strong><p id="auAction">也可以从下面的场景物件清单选择。</p></div><h3>Niko 探索</h3><div id="auNiko"></div><button id="auNikoGo">前往提示场景</button><h3>连续人物故事</h3><div id="auStoryPanel"></div><h3>当前场景物件</h3><input id="auSearch" type="search" placeholder="搜索当前页物件"><div id="auList"></div><h3>原有故事登记</h3><div id="auStories"></div></aside></div><footer>V9.2.0 Papercraft · 240 秒昼夜循环 · Canvas2D 与 PixelCore 固定时间步 · 场景和物件为原创矢量原型，不包含原书扫描像素。</footer>`;
 const style=document.createElement('style');style.textContent=`#autumntown{width:min(1600px,98vw);max-width:98vw;max-height:97vh;padding:0;background:#292e29;color:#f0e5cd;border:1px solid #8e8e72;border-radius:12px;overflow:auto}#autumntown::backdrop{background:#0a1418ee}#autumntown .au-head{display:flex;justify-content:space-between;align-items:center;padding:13px 22px;background:#384b40;border-bottom:1px solid #75836a}#autumntown h2{font-size:23px;margin:3px 0}#autumntown h3{font-size:16px;margin:12px 0 5px}#autumntown p{margin:5px 0;font-size:12px;color:#d2cebb}#autumntown small,.au-kicker{font-size:10px;letter-spacing:1.8px;color:#d7bd82}#autumntown button,#autumntown select,#autumntown input,.au-file{background:#455547;color:#f3ead7;border:1px solid #788774;border-radius:5px;padding:6px 9px;font:inherit;font-size:12px}#autumntown button:hover{background:#766342}#autumntown button.au-done{border-color:#c5a76c;color:#f5d18f}#autumntown .au-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap;padding:10px 14px}#auPage{max-width:250px}#auRange{width:calc(100% - 28px);margin:0 14px;accent-color:#d5b56e}#autumntown .au-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;padding:10px 14px}#autumntown .au-stage{background:#1b2929;border:1px solid #677764;border-radius:8px;overflow:hidden;text-align:center}#auCanvas{display:block;max-width:100%;height:auto;max-height:70vh;margin:auto;cursor:grab;touch-action:none;object-fit:contain}#auCanvas:active{cursor:grabbing}#autumntown .au-status{display:flex;gap:8px;justify-content:space-between;text-align:left;padding:7px 10px;font-size:11px;color:#d9d1b6}#autumntown .au-side{background:#343e34;padding:12px;border:1px solid #687562;border-radius:7px;max-height:75vh;overflow:auto}#autumntown .au-progress{height:7px;background:#1f2c29;border-radius:9px;overflow:hidden;margin:8px 0}#auBar{height:100%;background:#d3ae64}#auCount{font-size:12px}#autumntown .au-detail{padding:10px;background:#4b5441;border-radius:6px;margin:9px 0;min-height:70px}#auSearch{width:100%}#auList{display:grid;grid-template-columns:1fr 1fr;gap:5px;max-height:290px;overflow:auto;margin-top:7px}#auList button{text-align:left;line-height:1.25}#auStories{font-size:12px;line-height:1.8;color:#d8d0b8}#autumntown footer{padding:8px 16px 14px;font-size:11px;color:#b9c1a8}#auLoad{display:none}.au-file{cursor:pointer}@media(max-width:800px){#autumntown .au-layout{grid-template-columns:1fr}#auCanvas{max-height:57vh}#autumntown .au-side{max-height:none}}`;
 style.textContent+='#auStoryPanel{display:grid;gap:5px}#auStoryPanel button{width:100%;text-align:left;display:flex;flex-direction:column;gap:3px}#auStoryPanel small{letter-spacing:0;color:#c4d4bd}#auStoryPanel .following{border-color:#efca7d;background:#665c3f}#auNiko{font-size:12px;line-height:1.7;color:#eadab6}';document.head.append(style);document.body.append(dialog);const $=id=>dialog.querySelector('#'+id),canvas=$('auCanvas'),c=canvas.getContext('2d',{alpha:false});
 const credit=document.createElement('div');credit.id='creative-credit';credit.textContent='© 小马特的大魔盒 · 游戏创意与交互设计';dialog.append(credit);dialog.addEventListener('cancel',e=>e.preventDefault());
 const entries=data.pages.flatMap((p,i)=>p.objects.map(o=>({...o,...(foregroundTraffic[o.id]?{action:"drive",name:"循环红色汽车",speed:foregroundTraffic[o.id].speed}:{}),page:i,gx:i*PW+o.x,baseX:o.x})));const byId=new Map(entries.map(o=>[o.id,o]));const progress=new Set(),states=new Map(),positions=new Map(entries.map(o=>[o.id,{x:o.x,direction:o.facing??1,distance:0,moving:false}]));
 const story=installStories(entries,data,states,positions,progress);for(const o of entries)byId.set(o.id,o);let following=null,lastRoster="";
 const paper=c.createPattern?makeStreet(blit):{card:blit,base:(i,img)=>img,sky(){},near(){},touch(){},hinge(){},open(){}};
 const sampleHit=new Map(),hitPixel=document.createElement('canvas');hitPixel.width=hitPixel.height=1;const hitCtx=hitPixel.getContext('2d',{willReadFrequently:true});const newCache=resources.sprites,backgrounds=resources.backgrounds,errors=[];let dayMaterial=false,view=fullWidth(),x=0,time=0,selected=null,marker=false,leaves=true,active=false,paused=false,wasRunning=false,lastDraw=0,dirty=true,currentPage=-1,drag=null,renderCount=0;
 // A small, non-interactive time indicator preserves the full-screen canvas and hit testing.
 const worldClock=createWorldClock(),environment=createEnvironment(resources.skyMask);
 const lightControls=createLightControls(),lighting=createStaticLighting(resources.staticEmission,resources.compact,lightControls);
 let renderMinute=480,renderEnv={ambient:1},chimeState={active:false};const chime=createChime(),deviceAudit=new Map(),clockAudit=new Map();const mobilePools=[],mobileAudit=new Map();let waterAudit=[];
 const lightPanel=document.createElement('label');lightPanel.hidden=true;lightPanel.textContent='照明模式：';const lightSelect=document.createElement('select');lightSelect.setAttribute('aria-label','当前物件照明模式');for(const [v,t] of [['auto','自动（昼夜）'],['on','强制开启'],['off','强制关闭']]){const opt=document.createElement('option');opt.value=v;opt.textContent=t;lightSelect.append(opt);}lightPanel.append(lightSelect);dialog.querySelector('.au-detail').append(lightPanel);
 function updateLightPanel(){lightPanel.hidden=!lightControls.known(selected);if(!lightPanel.hidden)lightSelect.value=lightControls.mode(selected);}
 lightSelect.onchange=()=>{if(!lightControls.known(selected))return;lightControls.set(selected,lightSelect.value);$('auAction').textContent='照明 · '+({'auto':'跟随昼夜时间','on':'强制开启','off':'强制关闭'}[lightSelect.value]);dirty=true;render(true);};
 const clockHUD=document.createElement('div');clockHUD.id='auWorldClock';clockHUD.setAttribute('aria-label','小镇时间');
 clockHUD.innerHTML='<div class="au-clock-row"><span id="auClockTime">08:00</span><span id="auClockPhase">白昼</span><button id="auClockExpand" aria-expanded="false" aria-controls="auClockSettings" title="时间与灯光设置">⋯</button></div><div class="au-clock-track" aria-hidden="true"><i id="auClockCursor"></i></div><div id="auClockSettings" hidden><label for="auClockSeek">调整世界时间</label><input id="auClockSeek" type="range" min="0" max="1439" step="1" value="480"><div class="au-clock-actions"><button id="auClockPause">暂停</button><button id="auClockSave">保存</button><button id="auClockLoad">载入</button></div></div>';
 dialog.append(clockHUD);let lastClockLabel='';
 $('auClockSettings').append(lightPanel);
 $('auClockExpand').onclick=()=>{const panel=$('auClockSettings');panel.hidden=!panel.hidden;$('auClockExpand').setAttribute('aria-expanded',String(!panel.hidden));};
 $('auClockSeek').oninput=e=>{chime.reset();worldClock.seek(Number(e.target.value));dirty=true;render(true);};
 $('auClockPause').onclick=()=>$('auPause').click();$('auClockSave').onclick=()=>$('auSave').click();$('auClockLoad').onclick=()=>$('auLoad').click();

 function syncClock(){const running=active&&!paused&&!document.hidden;if(worldClock.sample().running!==running)chime.reset();worldClock.setRunning(running);}
 function updateClockHUD(){const sample=worldClock.sample();if(lastClockLabel!==sample.label){lastClockLabel=sample.label;if(clockObjects[selected])$('auAction').textContent='世界时间 · '+sample.label+'（钟表自动同步）';$('auClockTime').textContent=sample.label;$('auClockPhase').textContent=sample.phase;$('auClockCursor').style.left=(sample.progress*100)+'%';$('auClockSeek').value=String(Math.floor(sample.minute));}return sample;}
 const storyTotals={};for(const o of entries)if(o.story)storyTotals[o.story]=(storyTotals[o.story]??0)+1;
 const missing=new Set();
 function asset(k,alternate=false){
  const def=data.newAssets[k];
  if(!def)return resources.cache.get(k);
  const suffix=alternate==='gesture'&&def.gesture?'@gesture':alternate==='animation'&&def.animation?'@dance':alternate&&def.alternate?'@on':'';
  const id=k+suffix,im=newCache.get(id);
  if(!im&&!missing.has(id)){missing.add(id);errors.push('Missing '+id)}
  return im||newCache.get(k);
 }

 function pageNo(){return clamp(Math.floor((x+view*.42)/PW),0,N-1);}
 function visible(withLighting=false){return story.visibleEntries().filter(o=>{const gx=(trafficIds.has(o.id)||foregroundTraffic[o.id])?distantGX(o,positions.get(o.id)):story.pose(o)?.gx??(o.page*PW+positions.get(o.id).x);const margin=trafficIds.has(o.id)?Math.max(24,Math.min(160,o.w*1.03)):withLighting&&mobileLights[o.id]?170:withLighting&&staticLights[o.id]?110:24;return gx+o.w>=x-margin&&gx<=x+view+margin;});}

 const natureLeafPaths=data.natureLibrary.leafShapes.map(d=>new Path2D(d)),natureLeafVeins=data.natureLibrary.leafVeins.map(d=>new Path2D(d));
 function leaf(px,py,ang,k,col,ctx=c,variant=null){const c=ctx;const i=variant===null?(col.charCodeAt(2)+col.charCodeAt(4))%3:variant%3;c.save();c.translate(px,py);c.rotate(ang);c.scale(k,k);c.fillStyle=col;c.strokeStyle='#8c6d47';c.lineWidth=.6;c.fill(natureLeafPaths[i]);c.stroke(natureLeafPaths[i]);c.strokeStyle='#9b774c';c.lineWidth=.48;c.stroke(natureLeafVeins[i]);c.restore();}
 function weather(){for(let j=0;j<55;j++){const px=((rand(j+64)*WW+time*(16+rand(j)*18))%WW)-x;const py=45+(rand(j+6)*H+time*(12+rand(j+29)*30))%950;if(px>-20&&px<view+20)leaf(px,py,time*.7+j,.5+rand(j+100)*.7,['#bb784e','#cba352','#9a9c62'][j%3],c,j%3);}for(let j=0;j<14;j++){const px=((rand(j+230)*WW+time*32)%WW)-x,py=65+rand(j+71)*80;if(px>-40&&px<view+40){if(drawAmbientGoose(px,py,j))continue;c.strokeStyle='#eef0e2';c.lineWidth=3;c.beginPath();c.moveTo(px-12,py+Math.sin(time*5+j)*6);c.quadraticCurveTo(px-4,py-7,px,py+3);c.quadraticCurveTo(px+4,py-7,px+12,py+Math.sin(time*5+j)*6);c.stroke();c.strokeStyle='#63797c';c.lineWidth=1;c.stroke();}}}
 let mallLiftY=696;
 function position(o){const sp=story.pose(o);if(sp)return {x:sp.gx-x,y:sp.y,w:o.w,h:o.h,dir:sp.dir,on:sp.on,moving:sp.moving,distance:sp.distance,flight:sp.flight,done:sp.done};const p=positions.get(o.id),on=states.get(o.id)===true;let yy=o.y,xx=p.x;
 if(foregroundTraffic[o.id])return {x:distantGX(o,p)-x,y:o.y,w:o.w,h:o.h,dir:p.direction,on,moving:!on&&!!p.moving,distance:p.distance};
 if(trafficIds.has(o.id)){const v=distantPose(o,p);return {x:v.gx-x,y:v.y,w:o.w,h:o.h,dir:v.dir,on,moving:!!p.moving&&!on,distance:p.distance};}
 if(o.action==='swim')yy+=Math.sin(time*1.7+o.x)*1.6;
 if(o.id==='a12-10')yy=mallLiftY-o.h;else if(o.action==='elevate'&&on)yy-=((1+Math.sin(time*.8))/2)*(o.travel??175);
 if(o.action==='dance'&&on&&!data.newAssets[o.key]?.animation)yy-=Math.abs(Math.sin(time*4+o.x)) * 5;
 return {x:o.page*PW+xx-x,y:yy,w:o.w,h:o.h,dir:p.direction,on,moving:!!p.moving&&!!o.route&&!p.blocked&&!(on&&(o.action==='drive'||o.action==='swim'||o.walkToggle)),distance:p.distance,done:!!o.oneWay&&p.x>=o.route[1]-.001};}
 function drawWind(o,q){const cx=q.x+q.w/2,cy=q.y+q.h*.23; c.fillStyle='#e9e6d4';c.strokeStyle='#7f8d85';c.lineWidth=1.3;c.beginPath();c.moveTo(cx-5,q.y+q.h);c.lineTo(cx-2,cy);c.lineTo(cx+2,cy);c.lineTo(cx+5,q.y+q.h);c.closePath();c.fill();c.stroke();c.save();c.translate(cx,cy);c.rotate(time*(q.on?2.4:.7));for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.moveTo(-2,0);c.lineTo(-4,-q.h*.22);c.lineTo(3,-q.h*.24);c.lineTo(5,-2);c.closePath();c.fill();c.stroke();}c.restore();c.beginPath();c.arc(cx,cy,4,0,7);c.fill();c.stroke();}
 function frame(o,a,q){if(!a?.frames)return 0;if(o.repairRole)return 0;const distance=q.distance??positions.get(o.id).distance;const moving=q.moving!==undefined?q.moving:!!o.route&&!(q.on&&o.action==='drive');const gait=!!a.gaitHeight||['walker','blue_walker','floral_walker','runner','traveler','platform_traveler'].includes(o.key);const active=gait?(moving||(o.action==='sweep'&&q.on)):moving||q.on||o.action==='flap';if(a.mechanical&&(o.route||foregroundTraffic[o.id])){if(!moving)return Math.floor(distance/Math.max(1,(a.mechanical.wheelRadius||12)*q.h/(a.logicalSize?.[1]||q.h))/(2*Math.PI)*a.frames)%a.frames;return Math.floor(distance/Math.max(1,(a.mechanical.wheelRadius||12)*q.h/(a.logicalSize?.[1]||q.h))/(2*Math.PI)*a.frames)%a.frames;}const clip=a.clips?.[active?'action':'idle'];if(clip){const phase=moving?distance*clip.length/Math.max(20,(a.gaitHeight? q.h*.78: q.h*.66)):time*clip.fps;return clip.start+Math.floor(phase)%clip.length;}if(a.frames===2)return q.on?1:0;return active?Math.floor(time*a.fps)%a.frames:0;}
 function pipe(o,q){const cx=q.x+q.w*.5,base=q.y+q.h-22; c.save();
 // Fixed water main below the floor, valve centre (page x 509, y 766). Pipe has independent stable structure in both states.
 c.lineCap='round';c.lineJoin='round';c.strokeStyle='#546761';c.lineWidth=18;c.beginPath();c.moveTo(cx-68,base+16);c.lineTo(cx-33,base+16);c.lineTo(cx-19,base);c.lineTo(cx+18,base);c.lineTo(cx+35,base+16);c.lineTo(cx+68,base+16);c.stroke();c.strokeStyle='#a3b2a6';c.lineWidth=10;c.stroke();c.strokeStyle='#c2c9b5';c.lineWidth=2;c.beginPath();c.moveTo(cx-67,base+12);c.lineTo(cx-35,base+12);c.lineTo(cx-19,base-4);c.lineTo(cx+19,base-4);c.stroke();
 for(const dx of [-25,25]){c.fillStyle='#7d9084';c.strokeStyle='#4e665f';c.lineWidth=1.5;c.fillRect(cx+dx-4,base-12,8,24);c.strokeRect(cx+dx-4,base-12,8,24);}
 c.fillStyle='#a08b5d';c.strokeStyle='#655944';c.lineWidth=1.5;c.fillRect(cx-11,base-9,22,18);c.strokeRect(cx-11,base-9,22,18);c.beginPath();c.ellipse(cx,base-8,12,5,0,0,Math.PI*2);c.fill();c.stroke();
 if(!q.on){c.fillStyle='rgba(117,164,165,.35)';c.beginPath();c.ellipse(cx,base+26,41,6,0,0,Math.PI*2);c.fill();for(let j=0;j<32;j++){const u=(time*1.15+j/32)%1,side=Math.sin(j*2.399);const py=base-9-152*Math.sin(Math.PI*u),px=cx+side*(4+u*38)*u;c.strokeStyle=j%3?'rgba(225,244,234,.75)':'rgba(116,178,185,.68)';c.lineWidth=1.4+j%3*.55;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+side*3,py-4,px+side*4,py-9);c.stroke();}c.strokeStyle='rgba(190,228,224,.6)';c.lineWidth=3;c.beginPath();c.moveTo(cx,base-10);c.quadraticCurveTo(cx-11,base-75,cx-5,base-105);c.stroke();}else{c.fillStyle='#899a83';c.strokeStyle='#52695a';c.lineWidth=1.5;c.fillRect(cx-10,base-16,20,11);c.strokeRect(cx-10,base-16,20,11);c.fillStyle='#bdc5ad';c.fillRect(cx-7,base-15,14,3);}
 c.restore();}
 function drawFlyingCrow(o,q){const p=q.moving?Math.sin(time*8.5):.12;const lift=p*15; c.save();c.translate(q.x+q.w*.5,q.y+q.h*.53);c.scale(q.w/60,q.h/44);if(q.dir===-1)c.scale(-1,1);c.lineJoin='round';c.lineCap='round';const shape=(d,fill,stroke='#283b42')=>{const p=new Path2D(d);c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=1.2;c.fill(p);c.stroke(p);};shape(`M-4 -1 Q-13 ${-11-lift*.6} -29 ${-9-lift*.75} L-25 ${-4-lift*.7} L-20 ${-1-lift*.55} L-17 ${4-lift*.3} L-5 6Z`,'#43545a');shape('M-13 -2 L-29 1 -25 6 -30 9 -9 8Z','#35464e');shape('M-16 0 Q-10 -8 5 -6 Q11 -9 14 -12 Q24 -16 28 -7 L27 -1 Q23 5 16 7 Q-3 13 -16 5Z','#354950');shape(`M3 -2 Q-7 ${-8-lift} -18 ${-17-lift} Q-24 ${-20-lift} -28 ${-16-lift} L-24 ${-10-lift} -27 ${-8-lift} -19 ${-4-lift*.6} -22 ${-2-lift*.4} -12 ${4-lift*.2} -4 9 Q6 6 3 -2Z`,'#52636a');c.strokeStyle='#748188';c.lineWidth=.9;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-4-i*3,2-i*1.2);c.lineTo(-18-i*2,-6-lift*.65-i*2);c.stroke();}shape('M27 -8 L35 -4 27 -2Z','#768078');c.fillStyle='#d9c887';c.beginPath();c.arc(22,-7,1.6,0,Math.PI*2);c.fill();c.fillStyle='#1c3038';c.beginPath();c.arc(22.4,-7,.8,0,Math.PI*2);c.fill();c.restore();}
 function drawRepairTool(o,q){if(o.repairRole!=='wrench')return;const handX=q.x+q.w*(q.dir===-1?.30:.70),handY=q.y+q.h*.52; c.save();c.translate(handX,handY);c.scale(q.dir,1);c.rotate(-.22+(q.on?Math.sin(time*1.7)*.14:0));c.strokeStyle='#394d51';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,20);c.stroke();c.strokeStyle='#a3b1ad';c.lineWidth=2.6;c.stroke();c.strokeStyle='#53686a';c.lineWidth=3;c.beginPath();c.moveTo(-4,23);c.lineTo(-4,18);c.lineTo(0,15);c.lineTo(4,18);c.lineTo(4,23);c.stroke();c.restore();}
 function drawAnimal(o,q,key){
  const a=data.newAssets[key];if(!a)return false;
  const moving=!!q.moving,kind=a.animalMotion;
  const flying=kind==='flight'&&(o.key==='bat'||o.key==='crow'&&q.flight||o.story==='niko'&&moving);
  const playing=flying||(kind==='walk'&&moving)||(kind==='swim'&&(moving||q.on));
  const anim=playing?asset(key,'animation'):null;
  const im=anim||asset(key,!!q.on)||asset(key,false);if(!im)return false;
  const b=anim?a.animationBounds:a.bounds,aw=b[2]-b[0],ah=b[3]-b[1];const sc=Math.min(q.w/aw,q.h/ah),w=aw*sc,h=ah*sc;
  const dist=q.distance??0;let f=0;if(anim){const phase=kind==='walk'?dist*a.animationFrames/Math.max(1,a.strideSourcePx*sc):time*a.animationFPS+o.x*.025;f=Math.floor(phase)%a.animationFrames;}
  const ax=b[0]+f*a.w*2,ay=b[1],cx=q.x+q.w/2,cy=q.y+q.h;
  c.save();c.translate(cx,cy);if(q.dir===-1)c.scale(-1,1);paper.card(c,im,ax,ay,aw,ah,-w/2,-h,w,h);lighting.sprite(c,o.id,key,false,im,ax,ay,aw,ah,-w/2,-h,w,h);c.restore();
  sampleHit.set(o.id,{src:im,ax,ay,aw,ah,w,h,cx,cy,dir:q.dir===-1?-1:1,theta:0});return true;
 }
 // Redraw the legacy 78x59 treehouse as vector housing and a separately scaled original tabby sprite.
 function drawTreehouse(o,q){const w=q.w,h=q.h,L=q.x,T=q.y;const catKey='v893_cat_tabby',a=data.newAssets[catKey],im=asset(catKey,!!q.on);if(!im)return false;c.save();c.translate(L,T);c.scale(w/78,h/59);c.lineJoin='round';c.lineCap='round';const rect=(x,y,w,h,fill,stroke='#65594d')=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle=stroke;c.lineWidth=.85;c.strokeRect(x,y,w,h);};const path=(pts,fill,stroke)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1;c.stroke();};
 rect(2,12,74,45,'#a78568');path([[1,12],[10,3],[68,3],[77,12]],'#818a80','#5b6b66');rect(7,16,31,25,'#657e82');rect(43,16,29,25,'#91b0b0');c.strokeStyle='#d3bc98';c.lineWidth=1;c.beginPath();c.moveTo(44,39);c.lineTo(66,18);c.stroke();rect(4,43,70,4,'#c5a783');rect(4,51,70,2,'#c4a57f');path([[15,57],[27,57],[27,59],[15,59]],'#8a765d','#6c604e');path([[52,57],[63,57],[63,59],[52,59]],'#8a765d','#6c604e');
 // Fit cat entirely within the open aperture; sill stays in front of the paws.
 const [ax,ay,ar,ab]=a.bounds,aw=ar-ax,ah=ab-ay,sc=Math.min(27/aw,19/ah),cw=aw*sc,ch=ah*sc;c.save();c.beginPath();c.rect(8,17,29,26);c.clip();paper.card(c,im,ax,ay,aw,ah,8+(29-cw)/2,41-ch,cw,ch);c.restore();rect(6,41,34,2.4,'#d1b58d');c.restore();
 // Clear covered background emitters using the original opaque house silhouette; no old cat pixels are drawn.
 const old=asset('treehouse');if(old){lighting.sprite(c,'','treehouse',false,old.im,0,0,old.w,old.h,L,T,w,h);}return true;}
 function drawAmbientGoose(px,py,j){const key=data.animalLibrary?.ambient,a=data.newAssets[key];if(!a)return false;const im=asset(key,'animation');if(!im)return false;const b=a.animationBounds,aw=b[2]-b[0],ah=b[3]-b[1],f=Math.floor(time*6+j*.8)%a.animationFrames;const scale=Math.min(34/aw,25/ah),w=aw*scale,h=ah*scale;paper.card(c,im,b[0]+f*a.w*2,b[1],aw,ah,px-w/2,py-h/2,w,h);return true;}

 let garageLiftY=null;
 const garageAudit={lift:null,hoses:[],mechanic:null};
 function garageRect(px,py,w,h,f,stroke='#52685f'){c.fillStyle=f;c.fillRect(px,py,w,h);c.strokeStyle=stroke;c.lineWidth=1;c.strokeRect(px,py,w,h);}
 function garageLine(points,stroke,width){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.stroke();}
 function liftTarget(){const z=data.garageLibrary.lift;return states.get(z.id)?z.platformHigh:z.platformLow;}
 function drawGarageLift(o,q){const z=data.garageLibrary.lift,ox=3*PW-x;if(garageLiftY===null)garageLiftY=liftTarget();const y=paused?liftTarget():garageLiftY;const car=asset(z.carKey),plat=asset(z.platformKey);if(!car||!plat)return;
 c.save();for(const xx of z.columns){garageRect(ox+xx-5,z.columnTop,10,z.columnBottom-z.columnTop,'#8da69b');garageRect(ox+xx-2,z.columnTop+3,4,z.columnBottom-z.columnTop-6,'#c1d0bf');garageRect(ox+xx-10,z.columnBottom-7,20,7,'#778b7d');garageRect(ox+xx-8,y-9,16,18,'#c0ab73','#77694d');}
 // precise tire bottom y=152 in 2x source; platform source top y=16. Both are transformed from declared anchors.
 const a=data.newAssets[z.carKey],p=data.newAssets[z.platformKey],sc=z.carWidth/(a.w*2),ps=1/2;const carX=ox+(z.columns[0]+z.columns[1])/2-z.carWidth/2;
 paper.card(c,plat,0,0,p.w*2,p.h*2,ox+z.columns[0]-12,y-p.supportY*ps,p.w,p.h);
 paper.card(c,car,0,0,a.w*2,a.h*2,carX,y-a.wheelContactY*sc,a.w*2*sc,a.h*2*sc);
 const carY=y-a.wheelContactY*sc,b=a.bounds,power=lightControls.intensity(o.id,renderMinute,q);lighting.sprite(c,o.id,z.carKey,false,car,0,0,a.w*2,a.h*2,carX,carY,a.w*2*sc,a.h*2*sc);lighting.emit(c,lc=>drawVehicleEmission(lc,z.carKey,null,carX+b[0]*sc,carY+b[1]*sc,(b[2]-b[0])*sc,(b[3]-b[1])*sc,power,(lc,...a)=>lighting.directional(c,lc,...a)));mobileAudit.set(o.id,{key:z.carKey,type:'parked',power,dir:1,x:carX,y:carY});
 const panelX=ox+z.columns[1]-2,panelY=729;garageRect(panelX-5,panelY-7,12,16,'#dacaa3','#786b52');c.fillStyle=states.get(o.id)?'#76956b':'#bb7857';c.beginPath();c.arc(panelX+1,panelY,2.8,0,Math.PI*2);c.fill();c.restore();
 garageAudit.lift={platformY:y,wheelContactY:y,columnTop:z.columnTop,columnBottom:z.columnBottom,target:liftTarget(),carKey:z.carKey,platformKey:z.platformKey,panel:[panelX+1,panelY]};
 }
 function garageAnchor(o,key,point){const q=position(o),a=data.newAssets[key],b=a.bounds,sc=Math.min(q.w/(b[2]-b[0]),q.h/(b[3]-b[1]));return [q.x+q.w/2+(point[0]-(b[0]+b[2])/2)*sc,q.y+q.h-(b[3]-point[1])*sc];}
 function drawGarageConnections(){if(x+view<3*PW||x>=4*PW)return;garageAudit.hoses=[];garageAudit.mechanic=null;const z=data.garageLibrary,pumpKey='v8910_pump',personKey='v8910_attendant',p=data.newAssets[pumpKey],a=data.newAssets[personKey];
 c.save();for(const id of z.pump.ids){const o=byId.get(id),q=position(o);if(q.x+q.w<0||q.x>view)continue;if(!asset(pumpKey,!!q.on))continue;const from=garageAnchor(o,pumpKey,p.hoseSource),dock=garageAnchor(o,pumpKey,p.dockSource);const attendant=byId.get(z.pump.attendant);const held=id==='a04-08'&&states.get(id)===true;const hand=held?garageAnchor(attendant,personKey,a.activeHandAnchor):dock;const end=held?hand:dock;
 const dx=1;c.beginPath();c.moveTo(...from);c.bezierCurveTo(from[0]+17,from[1]+4,from[0]+20,from[1]+38,from[0]+7,from[1]+34);c.bezierCurveTo(from[0]-6,from[1]+30,end[0]+dx*12,end[1]+16,end[0],end[1]);c.strokeStyle='#505e52';c.lineWidth=2.7;c.lineCap='round';c.stroke();garageLine([end,[end[0]+dx*6,end[1]-5]],'#4b6055',4.2);garageLine([[end[0]+dx*6,end[1]-5],[end[0]+dx*12,end[1]-5]],'#b8c5b8',2.3);garageAudit.hoses.push({id,held,from,end,dock,hand});}
 const mech=byId.get('a04-06'),ma=data.newAssets.v8910_mechanic,mq=position(mech),on=!!states.get(mech.id);if(mq.x+mq.w>=0&&mq.x<=view&&asset('v8910_mechanic',on)){const hand=garageAnchor(mech,'v8910_mechanic',on?ma.activeHandAnchor:ma.handAnchor);const target=on?[3*PW-x+z.lift.columns[1]-1,729]:[hand[0]-7,hand[1]+13];if(!on){garageLine([hand,target],'#647970',4);garageLine([hand,target],'#c4cdb9',2);c.strokeStyle='#657970';c.lineWidth=2;c.beginPath();c.arc(target[0],target[1],3,0,Math.PI*2);c.stroke();}garageAudit.mechanic={on,hand,target};}const clerk=byId.get(z.pump.attendant),cq=position(clerk);if(states.get(clerk.id)&&cq.x+cq.w>=0&&cq.x<=view){garageRect(cq.x+cq.w*.47,cq.y+cq.h*.34,5,3,'#e8d4a0','#76694f');}c.restore();
 }

 const stationAudit={};let stationPhase={};
 function drawStationEscalator(o,q){const z=data.stationLibrary.escalators[o.id]||data.mallLibrary.escalators[o.id],ox=o.page*PW-x,L=[ox+z.low[0],z.low[1]],U=[ox+z.high[0],z.high[1]],dir=Math.sign(U[0]-L[0]),dx=U[0]-L[0],dy=U[1]-L[1],phase=stationPhase[o.id]||0,n=24;
 c.save();const poly=(pts,f,st,w=1)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=f;c.fill();if(st){c.strokeStyle=st;c.lineWidth=w;c.stroke();}};
 // slender fixed stringer, transparent rear guard and independently moving treads
 poly([[L[0],L[1]],[U[0],U[1]],[U[0],U[1]+6],[L[0],L[1]+6]],'#899a8e','#647a6e',.9);
 poly([[L[0],L[1]-2],[U[0],U[1]-2],[U[0],U[1]-21],[L[0],L[1]-21]],'rgba(174,202,192,.25)','#9caf9f',.55);
 c.save();c.beginPath();c.rect(Math.min(L[0],U[0]),U[1]-15,Math.abs(dx),-dy+17);c.clip();
 for(let j=-1;j<=n;j++){const t=(j+phase)/n,xx=L[0]+dx*t,yy=L[1]+dy*t,nx=xx+dx/n,ny=yy+dy/n;
 poly([[xx,yy-5],[nx,yy-5],[nx,ny-5],[xx,ny-5]],'#a2b0a1','#65786c',.6);
 garageLine([[xx,yy-5],[nx,yy-5]],'#e0deca',2.2);garageLine([[nx,yy-5],[nx,ny-5]],'#62776a',1);}
 c.restore();garageLine([[L[0]-dir*10,L[1]-24],[L[0],L[1]-24],[U[0],U[1]-24],[U[0]+dir*9,U[1]-24]],'#5d7168',3.2);
 for(const t of [0,.25,.5,.75,1]){let xx=L[0]+dx*t,yy=L[1]+dy*t;garageLine([[xx,yy-23],[xx,yy-7]],'#8fa397',.85);}
 for(const p of [L,U]){c.fillStyle='#bbbca7';c.fillRect(p[0]-10,p[1]-3,20,3);c.strokeStyle='#65766c';c.strokeRect(p[0]-10,p[1]-3,20,3);}
 c.fillStyle=q.on?'#71966e':'#b68a61';c.beginPath();c.arc(L[0]-dir*8,L[1]-18,1.8,0,Math.PI*2);c.fill();if(c.globalAlpha>=.99){const power=devicePower(o.id,q,renderEnv);if(power>0)lighting.emit(c,lc=>{lc.save();lc.globalAlpha=power;lc.fillStyle='#c4e3a7';lc.beginPath();lc.arc(L[0]-dir*8,L[1]-18,1.8,0,Math.PI*2);lc.fill();lc.restore();});deviceAudit.set(o.id,{key:'escalator-indicator',power,on:!!q.on});}c.restore();stationAudit[o.id]={low:z.low,high:z.high,phase,on:!!q.on,stepCount:n,railHeight:24,stringerDepth:6};}
 const resolveRole=o=>data.cafeLibrary?.roles?.[o.id]||data.parkLibrary?.roles?.[o.id]||data.mallLibrary?.roles?.[o.id]||data.streetLibrary?.roles?.[o.id]||data.plazaLibrary?.roles?.[o.id]||data.cultureLibrary?.roles?.[o.id]||data.churchLibrary?.roles?.[o.id]||data.stationLibrary?.roles?.[o.id]||data.garageLibrary?.roles?.[o.id]||data.characterRoles?.[o.id]||data.furnitureRoles?.[o.id]||data.furnitureKeyMap?.[o.key]||data.natureRoles?.[o.id]||data.transportRoles?.[o.id]||data.transportKeyMap?.[o.key];
 function sprite(o,q){if(o.id==='a02-12'&&drawTreehouse(o,q))return;if(o.id==='a07-01'&&chimeState.active)q={...q,on:true};if(clockObjects[o.id])q={...q,on:false,dir:1};const staticDef=staticLights[o.id],pureLight=staticDef&&!staticDef.mechanical,lightPower=pureLight?lightControls.intensity(o.id,renderMinute):0;if(pureLight)q={...q,on:false};if(data.stationLibrary?.escalators?.[o.id]||data.mallLibrary?.escalators?.[o.id]){drawStationEscalator(o,q);return;}if(o.id==='a04-04'){drawGarageLift(o,q);return;}if(o.id==='a04-25'&&states.get('a04-08'))q={...q,on:true};const animal=data.animalRoles?.[o.id]||data.animalKeyMap?.[o.key];if(animal&&drawAnimal(o,q,animal))return;const replacement=resolveRole(o);if(replacement)o={...o,key:replacement};if(o.key==='crow'&&q.flight){drawFlyingCrow(o,q);return;}if(o.custom==='pipe'){pipe(o,q);return;}if(o.key==='windmill'){drawWind(o,q);return;}const a2=data.newAssets[o.key];const mobileDef=mobileLights[o.id],mobilePower=mobileDef?lightControls.intensity(o.id,renderMinute,q):0;if(mobileDef?.type==='rail')q={...q,on:false};const p={distance:q.distance??positions.get(o.id).distance};const alternate=!!a2?.alternate&&o.key!=='v8920_chestnut_tray'&&!((mobileDef?.type==='road'||mobileDef?.type==='parked')&&['v8917_car_sage','v8917_car_rust'].includes(o.key))&&( o.key==='v8920_chestnut_cart'?!!q.on:o.key.startsWith('v896_')?!!q.on:(['v8919_tire_swing','v8919_park_seesaw','v8913_bell','v8913_swing','v8913_seesaw','a3_bell','a3_swing','a3_seesaw','a4_violin','a4_accordion','a4_violinist','a4_accordionist','v892_shannon','v892_accordion'].includes(o.key)?q.on&&(paused||Math.floor(time*2)%2===0):o.animate?(o.action==='drive'?Math.floor(p.distance/6)%2:(q.on?true:o.route?Math.floor(p.distance/6)%2:Math.floor(time*4)%2)):q.on));const continuousA6=o.key.startsWith('a6_')&&!!o.route;const localWalk=!!a2?.localWalk&&q.moving;const gestureAtlas=q.on&&!q.moving&&a2?.gesture&&!paused?asset(o.key,'gesture'):null;const danceAtlas=gestureAtlas||((localWalk||(q.on||continuousA6)&&!a2?.localWalk)&&a2?.animation&&!paused?asset(o.key,'animation'):null);const im=danceAtlas||asset(o.key,!!alternate)||asset(o.key,false);if(!im)return;let src,w,h,ax,ay,aw,ah,logicalFrame=0,legacy=!data.newAssets[o.key];if(legacy){const a=im;src=a.im;const f=logicalFrame=frame(o,a,q),pf=a.frameMap?.[f]??f;[ax,ay,aw,ah]=a.contentBounds??[0,0,a.w,a.h];ax+=pf*a.w;}else{src=im;[ax,ay,w,h]=data.newAssets[o.key].bounds;aw=w-ax;ah=h-ay;if(danceAtlas){const frameScale=Math.min(q.w/aw,q.h/ah),phase=localWalk&&a2.strideSourcePx?p.distance*a2.animationFrames/(a2.strideSourcePx*frameScale):(localWalk?p.distance*.18:continuousA6&&o.action==='walk'?p.distance*.23:time*a2.animationFPS)+o.x*.01;logicalFrame=gestureAtlas?Math.floor(time*a2.gestureFPS)%a2.gestureFrames:Math.floor(phase%a2.animationFrames);ax+=logicalFrame*a2.w*2;}}const scale=Math.min(q.w/aw,q.h/ah)*(o.key==='v894_teacup'?.43:1);w=aw*scale;h=ah*scale;const dx=(q.w-w)/2,dy=q.h-h;
 c.save();c.translate(q.x+q.w/2,q.y+q.h);paper.hinge(c,o.id,time,paused);if(q.dir===-1)c.scale(-1,1);
 let theta=0;if(q.on&&!a2?.alternate){if(o.action==='spin'||o.action==='wheel'&&!legacy&&o.key==='tire')theta=time*1.8;else if(['wiggle','swing','music','dance'].includes(o.action))theta=Math.sin(time*3+o.x)*.13;else if(o.action==='flap'&&!legacy)theta=Math.sin(time*6)*.13;}
 if(o.action==='swing'&&o.key!=='swing'&&!q.on&&!o.key.startsWith('v8913_')&&!o.key.startsWith('v8918_')&&!o.key.startsWith('v8919_'))theta=Math.sin(time+o.x)*.045;
 if(theta){c.translate(0,-h/2);c.rotate(theta);c.translate(0,h/2);}
 if(q.on&&o.action==='glow'&&!staticDef){c.shadowColor='#ffb33d';c.shadowBlur=18;}
 if(!clockObjects[o.id]||!drawClockFace(c,resources.clockFaces,o.key,-w/2,-h,w,h))paper.card(c,src,ax,ay,aw,ah,-q.w/2+dx,-q.h+dy,w,h);
 if(pureLight&&lightPower>0){const onAsset=legacy?im:(a2?.alternate?asset(o.key,true):null);if(onAsset&&(!legacy||im.frames>1)){c.save();c.globalAlpha*=lightPower;paper.card(c,legacy?onAsset.im:onAsset,legacy?ax+((im.frameMap?.[1]??1)-(im.frameMap?.[logicalFrame]??logicalFrame))*im.w:ax,ay,aw,ah,-q.w/2+dx,-q.h+dy,w,h);c.restore();}}
 lighting.sprite(c,o.id,o.key,pureLight?true:!!alternate,src,ax,ay,aw,ah,-q.w/2+dx,-q.h+dy,w,h);
 if(clockObjects[o.id]===o.key){drawClockHands(c,o.key,renderMinute,ax,ay,-w/2,-h,scale);if(c.globalAlpha>=.99)clockAudit.set(o.id,{worldMinute:renderMinute,hourAngle:clockAngles(renderMinute).hour,minuteAngle:clockAngles(renderMinute).minute});}
 if(o.key==='v8920_chestnut_cart'){const power=lightControls.intensity(o.id,renderMinute);if(power>0&&c.globalAlpha>=.99){const lx=-w/2+(42*2-ax)*scale,ly=-h+(42*2-ay)*scale;lighting.emit(c,lc=>{lc.save();lc.globalAlpha=power*.95;lc.fillStyle='#fff0bd';lc.fillRect(lx,ly,80*2*scale,2.5*scale);lc.restore();});mobilePools.push({x:q.x+q.w/2,y:q.y+q.h*.37,r:65,strength:power*.68,color:[255,215,145]});}}
 if(o.key==='v8920_chestnut_tray'&&q.on)drawChestnutSteam(c,ax,ay,-w/2,-h,scale,time);
 if(deviceObjects[o.id]===o.key&&c.globalAlpha>=.99){const power=devicePower(o.id,q,renderEnv);let indicator=null;if(o.id==='a12-10'){const z=data.fashionLibrary.lift;indicator=liftDirection(mallLiftY,q.on?z.high:z.low);drawLiftIndicator(c,ax,ay,-w/2,-h,scale,indicator);lighting.emit(c,lc=>drawLiftIndicator(lc,ax,ay,-w/2,-h,scale,indicator,power));}else lighting.emit(c,lc=>drawDeviceEmission(lc,o.key,src,ax,ay,aw,ah,-w/2,-h,w,h,power));deviceAudit.set(o.id,{key:o.key,power,on:!!q.on,indicator});if(power>0&&heatDevice(o.key))mobilePools.push({x:q.x+q.w/2,y:q.y+q.h*.65,r:Math.max(18,Math.min(45,q.w*.65)),strength:power*.22,color:lightStyle(o.key,'heat').color});}
 if(mobileDef&&['road','parked','rail'].includes(mobileDef.type)&&c.globalAlpha>=.99){lighting.emit(c,lc=>drawVehicleEmission(lc,o.key,legacy?im:null,-w/2,-h,w,h,mobilePower,(lc,...a)=>lighting.directional(c,lc,...a,trafficIds.has(o.id))));mobileAudit.set(o.id,{key:o.key,type:mobileDef.type,power:mobilePower,dir:q.dir,x:q.x,y:q.y});}
 if(o.key.startsWith('v891_')||o.key.startsWith('v892_')||o.key.startsWith('v894_')||o.key.startsWith('v895_')||o.key.startsWith('v896_')||o.key.startsWith('v897_')||o.key.startsWith('v899_')||o.key.startsWith('v8910_')||o.key.startsWith('v8911_')||o.key.startsWith('v8912_')||o.key.startsWith('v8913_')||o.key.startsWith('v8914_')||o.key.startsWith('v8915_')||o.key.startsWith('v8916_')||o.key.startsWith('v8917_')||o.key.startsWith('v8918_')||o.key.startsWith('v8919_')||o.key.startsWith('v8920_')||o.key.startsWith('v8921_')||trafficIds.has(o.id))sampleHit.set(o.id,{src,ax,ay,aw,ah,w,h,cx:q.x+q.w/2,cy:q.y+q.h,dir:q.dir===-1?-1:1,theta});
 if(!clockObjects[o.id]&&!deviceObjects[o.id]&&dayMaterial&&!danceAtlas&&materials.enabled&&!o.key.startsWith('v896_')&&!o.key.startsWith('v897_')&&!o.key.startsWith('v8910_')&&!o.key.startsWith('v8911_')&&!o.key.startsWith('v8912_')&&!o.key.startsWith('v8913_')&&!o.key.startsWith('v8914_')&&!o.key.startsWith('v8915_')&&!o.key.startsWith('v8916_')&&!o.key.startsWith('v8917_')&&!o.key.startsWith('v8918_')&&!o.key.startsWith('v8919_')&&!o.key.startsWith('v8920_')&&!o.key.startsWith('v8921_')){c.save();c.globalAlpha=.46;const mat=legacy?im:{file:a2.file};drawMaterialSprite(c,mat,legacy?logicalFrame:(alternate?1:0),-q.w/2+dx,-q.h+dy,w,h,1,q.dir===-1,{emissive:!!q.on});c.restore();}if(a2?.wheelAnchors?.length){for(const [wx,wy,wr] of a2.wheelAnchors){const rr=wr*scale,px=-w/2+(wx-ax)*scale,py=-h+(wy-ay)*scale;c.save();c.translate(px,py);c.rotate((q.distance??0)/Math.max(.001,rr)+(!o.route&&o.action==='wheel'&&q.on?time*2:0));c.strokeStyle='#73634f';c.lineWidth=Math.max(.5,rr*.085);for(let j=0;j<6;j++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(rr*.19,0);c.lineTo(rr*.57,0);c.stroke();}c.fillStyle='#76664e';c.beginPath();c.arc(0,0,rr*.16,0,Math.PI*2);c.fill();c.restore();}}if(!legacy&&['sweeper','wagon','pumpkin_wagon','wheelbarrow','flower_cart','chestnut_cart'].includes(o.key)){const wheels={sweeper:[[48,96,7],[117,96,7]],wagon:[[40,98,7],[101,98,7]],pumpkin_wagon:[[39,101,6],[106,101,6]],wheelbarrow:[[30,95,6]],flower_cart:[[39,100,6],[111,100,6]],chestnut_cart:[[105,97,10]]}[o.key];for(const [cx,cy,r] of wheels){const px=-w/2+(cx*2-ax)*scale,py=-h+(cy*2-ay)*scale,rr=r*2*scale;c.save();c.translate(px,py);const dist=q.distance??positions.get(o.id).distance;c.rotate(o.route?dist/Math.max(1,rr):q.on?time*2:0);c.strokeStyle='#c1ae87';c.lineWidth=Math.max(.65,rr*.16);for(let k=0;k<5;k++){c.rotate(Math.PI*2/5);c.beginPath();c.moveTo(rr*.25,0);c.lineTo(rr*.78,0);c.stroke();}c.restore();}}c.restore();
 if(o.key.startsWith('v897_repair_')){const hand=gestureAtlas?a2.gestureHandAnchors[logicalFrame]:alternate?a2.activeHandAnchor:a2.handAnchor,dir=q.dir===-1?-1:1;const hx=q.x+q.w/2+dir*((hand[0]-(ax%(a2.w*2)))*scale-w/2),hy=q.y+q.h-h+(hand[1]-ay)*scale;const vx=data.residenceLibrary.valve[0]-x,vy=data.residenceLibrary.valve[1];if(o.repairRole==='wrench'){c.save();c.lineCap='round';c.strokeStyle='#465854';c.lineWidth=6;c.beginPath();c.moveTo(hx,hy);c.lineTo(vx,vy);c.stroke();c.strokeStyle='#c0c9ba';c.lineWidth=3;c.stroke();c.beginPath();c.arc(vx,vy,5,0,Math.PI*2);c.strokeStyle='#53635b';c.lineWidth=2.5;c.stroke();c.restore();}else if(o.repairRole==='inspect'&&c.globalAlpha>=.99){const fx=hx+dir*20*scale,fy=hy+2*scale,tx=(vx-fx)*dir>0?vx:fx+dir*42,ty=(vx-fx)*dir>0?vy:fy+8;lighting.emit(c,lc=>drawTorchEmission(lc,fx,fy,tx,ty,mobilePower,scale,(lc,...a)=>lighting.directional(c,lc,...a)));if(mobilePower>0){mobilePools.push({x:vx,y:vy+8,r:75,strength:mobilePower*.92,color:[255,224,170],clip:[410-x,750,196,53]});mobilePools.push({x:fx,y:fy,r:27,strength:mobilePower*.55,color:[255,225,176]});}mobileAudit.set(o.id,{key:o.key,type:'torch',power:mobilePower,dir,x:fx,y:fy,target:[tx,ty]});}}else if(o.repairRole&&!o.key.startsWith('v892_'))drawRepairTool(o,q);if(o.lantern!==undefined){const key=o.lanternKey??'festival_lantern_'+o.lantern,li=asset(key);if(li){const a=data.newAssets[key].bounds,hand=a2?.handAnchor?(gestureAtlas?a2.gestureHandAnchors?.[logicalFrame]??a2.handAnchor:danceAtlas?a2.frameHandAnchors?.[logicalFrame]??a2.handAnchor:alternate?a2.activeHandAnchor??a2.handAnchor:a2.handAnchor):null,dir=q.dir===-1?-1:1,px=hand?q.x+q.w/2+dir*((hand[0]-(ax%(a2.w*2)))*scale-w/2):q.x+q.w*(q.dir===-1?.14:.86),py=hand?q.y+q.h-h+(hand[1]-ay)*scale:q.y+q.h*.55,px2=px+dir*22,py2=py+20;c.strokeStyle='#7d6747';c.lineWidth=1.6;c.beginPath();c.moveTo(px,py);c.lineTo(px2,py-6);c.stroke();c.save();const lw=a[2]-a[0],lh=a[3]-a[1];let lx,ly,ww,hh;
 if(a2?.handAnchor){const ls=Math.min(30/lw,40/lh);c.translate(px2,py-6);const mount=a2.lanternMounts?.[key]??[(a[0]+a[2])/2,a[1]];lx=-(mount[0]-a[0])*ls;ly=-(mount[1]-a[1])*ls;ww=lw*ls;hh=lh*ls;}else{c.translate(px2,py2);lx=-15;ly=-24;ww=30;hh=40;}
 c.rotate(Math.sin(time*2+o.x)*.12);paper.card(c,li,a[0],a[1],lw,lh,lx,ly,ww,hh);lighting.carried(c,key,li,a[0],a[1],lw,lh,lx,ly,ww,hh,mobilePower);
 if(c.globalAlpha>=.99){const m=c.getTransform(),u=lx+ww*.5,v=ly+hh*.55,xx=(m.a*u+m.c*v+m.e)*view/canvas.width,yy=(m.b*u+m.d*v+m.f)*H/canvas.height;mobileAudit.set(o.id,{key,type:'lantern',power:mobilePower,dir,x:xx,y:yy});if(mobilePower>0)mobilePools.push({x:xx,y:yy,r:42,strength:mobilePower*.36,color:lightStyle(key,'decor').color});}c.restore();}}

 if(o.key==='v8915_fountain'&&q.on){const fc=data.plazaLibrary.fountain,tx=u=>q.x+q.w/2+(u*2-ax)*scale-w/2,ty=v=>q.y+q.h-h+(v*2-ay)*scale;const nx=tx(fc.nozzle[0]),ny=ty(fc.nozzle[1]);c.save();c.lineCap='round';for(let k=0;k<5;k++){let t=(k-2)/2,ex=tx(90+t*55),ey=ty(64+5*Math.abs(t)),cy=ny-14-Math.abs(t)*6;c.strokeStyle='rgba(216,240,231,.72)';c.lineWidth=1.2;c.beginPath();c.moveTo(nx,ny);c.quadraticCurveTo((nx+ex)/2,cy,ex,ey);c.stroke();for(let j=0;j<3;j++){const u=(time*.8+j/3+k*.11)%1,px=(1-u)*(1-u)*nx+2*(1-u)*u*(nx+ex)/2+u*u*ex,py=(1-u)*(1-u)*ny+2*(1-u)*u*cy+u*u*ey;c.fillStyle='rgba(241,250,235,.85)';c.beginPath();c.ellipse(px,py,1,1.7,0,0,Math.PI*2);c.fill();}c.strokeStyle='rgba(224,241,225,.6)';c.beginPath();c.ellipse(ex,ey,3+(time*8+k)%5,1.3,0,0,Math.PI*2);c.stroke();}c.restore();}if(q.on){if(o.action==='jet'&&o.key!=='v8915_fountain'){c.strokeStyle='rgba(216,241,235,.85)';c.lineWidth=2;for(let j=0;j<12;j++){const a=(time*2+j/12)%1,px=q.x+q.w/2+Math.sin(j*2)*q.w*.27*a,py=q.y+q.h*(.28+a*.62);c.beginPath();c.moveTo(px,py);c.lineTo(px+2,py+7);c.stroke();}}if(o.action==='music'){c.fillStyle='#865d44';c.font='20px serif';for(let j=0;j<3;j++)c.fillText(['♪','♫','♩'][j],q.x+q.w/2+j*13,q.y-((time*15+j*11)%38));}if(o.action==='sweep'){for(let j=0;j<9;j++)leaf(q.x+q.w+(time*28+j*8)%75,q.y+q.h-9-Math.abs(Math.sin(time+j))*12,time+j,.8,'#ba8950');}if(o.action==='escalate'&&o.key==='a3_escalator'){c.save();c.translate(q.x+q.w/2,q.y+q.h);if(q.dir===-1)c.scale(-1,1);c.strokeStyle='#f4e5b6';c.lineWidth=1.5;for(let j=0;j<17;j++){let u=(time*.35+j/17)%1;let xx=-w/2+w*(.08+.82*u),yy=-h*(.16+.74*u);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+w*.045,yy);c.stroke();}c.restore();}else if(o.action==='escalate'&&o.key!=='a5_escalator'){c.strokeStyle='#dfbe80';c.lineWidth=2;for(let j=0;j<9;j++){let z=(time*.4+j/9)%1;if(o.facing===-1)z=1-z;c.beginPath();c.moveTo(q.x+z*q.w,q.y+q.h*(1-z));c.lineTo(q.x+z*q.w+12,q.y+q.h*(1-z));c.stroke();}}if(o.action==='glow'&&!staticDef){let glow=c.createRadialGradient(q.x+q.w/2,q.y+q.h/2,2,q.x+q.w/2,q.y+q.h/2,q.w*.9);glow.addColorStop(0,'#ffd78c60');glow.addColorStop(1,'#ffd78c00');c.fillStyle=glow;c.fillRect(q.x-q.w/2,q.y-q.w/2,q.w*2,q.h+q.w);}}
 }
 function drawParkFence(){if(x+view<12*PW||x>=13*PW)return;const im=asset(data.parkLibrary.frontFence.asset);if(im){paper.card(c,im,0,0,im.width,im.height,12*PW-x,0,PW,H);lighting.sprite(c,'','park-fence',false,im,0,0,im.width,im.height,12*PW-x,0,PW,H);}}
 let queuedX=null,lastPan=-Infinity;
 function pan(v){queuedX=clamp(v,0,WW-view);following=null;dirty=true;}
 function render(force=false){
  if(!active)return;
  const worldTime=updateClockHUD(),env=environmentAt(worldTime);renderMinute=worldTime.minute;renderEnv=worldTime;chimeState=chime.sample(renderMinute,time,worldTime.running);if(chimeState.fired)app.events.emit('autumn:hour',{hour:chimeState.hour});
  const now=performance.now();
  if(queuedX!==null){x=queuedX;queuedX=null;lastPan=now;}
  if(!force&&!dirty&&(paused||(!drag&&now-lastPan>160&&now-lastDraw<30)))return;
  lastDraw=now;dirty=false;renderCount++;
  const p0=Math.floor(x/PW),p1=Math.min(N-1,Math.floor((x+view-.001)/PW));
  const budget=resources.compact?1850000:4100000;
  const density=Math.min(1.65,Math.max(.65,innerHeight*(devicePixelRatio||1)/H),Math.sqrt(budget/(view*H)));
  const cw=Math.round(view*density),ch=Math.round(H*density);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  // Round both ends of each span in physical pixels so adjoining pages share one edge.
  c.setTransform(1,0,0,1,0,0);
  const edge=i=>Math.round((i*PW-x)*cw/view);
  for(let i=p0;i<=p1;i++)c.drawImage(paper.base(i,backgrounds.get(i).im,resources.compact),edge(i),0,edge(i+1)-edge(i),ch);
  c.setTransform(cw/view,0,0,ch/H,0,0);
  environment.drawSky(c,worldTime,env,x,view);paper.sky(c,x,view,time,env.night,resources.skyMask,paused);
  drawShopFixtureBodies(c,x,view);

 const visibleNow=visible(true);const framePos=new Map(visibleNow.map(o=>[o.id,position(o)]));const poseNow=o=>framePos.get(o.id)??position(o);

 const staticPoses=visibleNow.filter(o=>staticLights[o.id]).map(o=>({id:o.id,q:poseNow(o)}));lighting.begin(worldTime,x,view,visibleNow.filter(o=>staticLights[o.id]||mobileLights[o.id]||deviceObjects[o.id]).map(o=>({id:o.id,q:poseNow(o)})),visibleNow.map(o=>({id:o.id,q:poseNow(o)})));mobilePools.length=0;mobileAudit.clear();deviceAudit.clear();clockAudit.clear();
 sampleHit.clear();
 // The occlusion paths are built once, in local scene coordinates.
 const cars=visibleNow.filter(o=>trafficIds.has(o.id));
 for(let i=p0;i<=p1&&cars.length;i++){
  const offset=i*PW-x;
  const local=cars.filter(o=>{const q=poseNow(o);const reach=Math.min(160,q.w*1.03);return q.x+q.w+(q.dir===1?reach:0)>=offset&&q.x-(q.dir===-1?reach:0)<offset+PW});
  if(!local.length)continue;
  c.save();c.translate(offset,0);c.clip(resources.clips[i]);c.translate(-offset,0);
  lighting.clipRoad(resources.clips[i],offset,()=>{for(const o of local)sprite(o,poseNow(o));});
  c.restore();
 }

 const objs=visibleNow.filter(o=>!trafficIds.has(o.id)).sort((a,b)=>{const p=poseNow(a),q=poseNow(b);const depth=(o,z)=>o.id==='a14-27'?928.5:z.y+z.h;return depth(a,p)-depth(b,q);});waterAudit=drawLake(c,data,x,view,time,objs,poseNow,states,sprite,{sample:worldTime,env,sources:lighting.lakeSources(worldTime,id=>{const o=byId.get(id);return o?poseNow(o):null;}),compact:resources.compact});let parkFenceDrawn=false;for(const o of objs){if(o.story==='niko')continue;const q=poseNow(o);if(!parkFenceDrawn&&q.y+q.h>=586){drawParkFence();parkFenceDrawn=true;}if(o.page===12&&['a13-01','a13-02','a13-03','a13-04'].includes(o.id)){c.fillStyle='rgba(76,82,54,.18)';c.beginPath();c.ellipse(q.x+q.w/2,q.y+q.h,q.w*.36,3,0,0,7);c.fill();}if(q.y+q.h>810&&q.y+q.h<=H&&['drive','walk','wave','wheel','dance','sweep','music','wiggle','toggle'].includes(o.action)&&q.w<=220&&q.h<=145&&!['flap','glow'].includes(o.action)){drawGroundShadow(c,worldTime,q);c.fillStyle='rgba(76,73,62,.14)';c.beginPath();c.ellipse(q.x+q.w/2,q.y+q.h,Math.min(q.w*.37,62),Math.min(3.5,q.h*.085),0,0,7);c.fill();}sprite(o,q);}
 if(!parkFenceDrawn)drawParkFence();drawGarageConnections();if(leaves)weather();const nikoObj=objs.find(o=>o.story==='niko');if(nikoObj){const nk=data.animalKeyMap?.parrot;if(nk){asset(nk,false);asset(nk,'animation');}sprite(nikoObj,poseNow(nikoObj));}
 // Stage 2 diffuse pass: no object state or hit-test is modified. Stage 3+ emitters draw after this pass.
 paper.near(c,x,view,time);environment.applyAmbient(c,env,x,view,worldTime,[...lighting.pools(staticPoses,worldTime),...mobilePools]);
 lighting.composite(c);
 for(const o of []){if(!marker&&selected!==o.id)continue;const q=position(o);c.strokeStyle=selected===o.id?'#fff1a8':progress.has(o.id)?'#657c4f':'#af813d';c.lineWidth=selected===o.id?2.5:1.5;c.setLineDash(selected===o.id?[]:[3,4]);c.strokeRect(q.x,q.y,q.w,q.h);c.setLineDash([]);if(selected===o.id){c.font='14px sans-serif';const w=Math.min(230,c.measureText(o.name).width+14);c.fillStyle='#3c4e41';c.fillRect(clamp(q.x,0,view-w),Math.max(0,q.y-23),w,22);c.fillStyle='#f4e1b8';c.fillText(o.name,clamp(q.x,0,view-w)+7,Math.max(0,q.y-23)+16,w-10);}}

 }
 const movers=entries.filter(o=>!story.aliases.has(o.id)&&o.story!=='niko'&&(o.route||trafficIds.has(o.id)||foregroundTraffic[o.id]));
 const escalators=Object.keys({...data.stationLibrary.escalators,...data.mallLibrary.escalators});
 function update(dt){const ml=data.fashionLibrary.lift,mt=states.get(ml.id)?ml.high:ml.low;mallLiftY+=clamp(mt-mallLiftY,-ml.speed*dt,ml.speed*dt);time+=dt;story.tick(dt);for(const id of escalators){if(states.get(id))stationPhase[id]=((stationPhase[id]||0)+dt*3)%1;}const target=liftTarget();if(garageLiftY===null)garageLiftY=target;else garageLiftY+=clamp(target-garageLiftY,-data.garageLibrary.lift.speed*dt,data.garageLibrary.lift.speed*dt);if(following){const g=story.info().find(g=>g.id===following);if(g){x=clamp(g.gx-view*.64,0,WW-view);dirty=true;if(pageNo()!==currentPage)ui();$('auRange').value=x;}}for(const o of movers){const p=positions.get(o.id);p.moving=false;if(foregroundTraffic[o.id]){const cfg=foregroundTraffic[o.id];p.direction=cfg.dir;p.trafficX=distantGX(o,p);if(states.get(o.id)===true)continue;p.trafficX=advanceForeground(p.trafficX,p.direction,dt,cfg.speed,o.w,WW);p.distance+=cfg.speed*dt;p.moving=dt>0;continue;}if(trafficIds.has(o.id)){const g=distantGX(o,p),dir=Number.isFinite(p.trafficX)?p.direction:distantDirection(o);p.direction=dir;p.trafficX=g;if(states.get(o.id)===true)continue;const ds=trafficCfg.speed*dt,L=-trafficCfg.edgeMargin,R=WW+trafficCfg.edgeMargin,span=R-L;let next=g+dir*ds;if(next>R)next=L+(next-R)%span;if(next<L)next=R-(L-next)%span;p.trafficX=next;p.distance+=ds;p.moving=ds>0;continue;}if(!o.route||states.get(o.id)===true&&(o.action==='drive'||o.action==='swim'||o.walkToggle))continue;let [lo,hi]=o.route;const speed=o.speed??(o.action==='drive'?(o.y<400?24:34):o.action==='swim'?12:17);if(o.oneWay){p.direction=1;const gate=byId.get('a11-30');const limit=gate&&!states.get(gate.id)&&p.x<=gate.x-o.w-8+0.001?Math.min(hi,gate.x-o.w-8):hi;const next=Math.min(limit,p.x+speed*dt);const dx=Math.max(0,next-p.x);p.x+=dx;p.distance+=dx;p.moving=dx>0.00001;continue;}if(p.wait>0){p.wait=Math.max(0,p.wait-dt);if(p.wait===0&&p.turn){p.direction=p.turn;p.turn=0;}continue;}let next=clamp(p.x+p.direction*speed*dt,lo,hi);if(['walk','drive'].includes(o.action)&&o.y+o.h>=825&&o.y+o.h<=1024){const gx=o.page*PW+next,base=o.y+o.h;const blocked=story.actors.some(a=>{const z=story.pose(a.o);return Math.abs(base-(z.y+a.o.h))<16&&gx+o.w*.82>z.gx+a.o.w*.18&&gx+o.w*.18<z.gx+a.o.w*.82;});if(blocked){p.blocked=(p.blocked??0)+dt;if(p.blocked>1.2){p.direction*=-1;p.blocked=0;p.wait=.7;}continue;}p.blocked=0;}const dx=Math.abs(next-p.x);p.x=next;p.distance+=dx;p.moving=dx>0.00001;if((p.direction===1&&p.x>=hi)||(p.direction===-1&&p.x<=lo)){p.wait=o.waitAtEnd??.7;p.turn=-p.direction;}}}
 const loop=createLoop({update,render:()=>render()});
 document.addEventListener('visibilitychange',()=>{
  syncClock();
  if(document.hidden)loop.stop();
  else if(active){dirty=true;loop.resetAccumulator();loop.start();}
 });
 function ui(){let pi=pageNo();$('auPage').value=String(pi);$('auRange').max=WW-view;$('auRange').value=x;$('auCount').textContent=`${progress.size} / ${entries.length} 已发现`;$('auBar').style.width=`${progress.size/entries.length*100}%`;$('auTitle').textContent=`${pi+1}. ${data.pages[pi].title}`;$('auDesc').textContent=data.pages[pi].description;refreshRoster(true);$('auStories').replaceChildren(...Object.entries(data.stories).filter(([k])=>storyTotals[k]).map(([k,n])=>{const d=document.createElement('div');const seen=entries.filter(o=>o.story===k&&progress.has(o.id)).length;d.textContent=`${n} ${seen}/${storyTotals[k]}`;return d;}));currentPage=pi;storyUI();}
 function refreshRoster(force=false){const pi=pageNo(),q=$('auSearch').value.trim().toLowerCase();const roster=story.visibleEntries().filter(o=>{const p=story.pose(o);return (foregroundTraffic[o.id]||trafficIds.has(o.id)?Math.floor((distantGX(o,positions.get(o.id))+o.w/2)/PW)===pi:p?Math.floor((p.gx+o.w/2)/PW)===pi:o.page===pi)&&o.story!=='niko'&&(o.name.toLowerCase().includes(q)||o.id.includes(q));});const sig=roster.map(o=>o.id).join('|')+'|'+progress.size;if(!force&&sig===lastRoster)return;lastRoster=sig;$('auList').replaceChildren(...roster.map(o=>{const b=document.createElement('button');b.dataset.id=o.id;b.textContent=`${progress.has(o.id)?'✓ ':''}${o.name}`;if(progress.has(o.id))b.className='au-done';b.onclick=()=>activate(o.id,true);return b;}));}
 function storyUI(){refreshRoster();const panel=$('auStoryPanel');if(!panel.children.length){for(const g of story.info()){const b=document.createElement('button');b.dataset.story=g.id;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=g.title;b.append(strong,small);b.onclick=()=>{following=following===g.id?null:g.id;const z=story.info().find(t=>t.id===g.id);if(following)seek(z.gx-view*.64,true);storyUI();};panel.append(b);}}for(const g of story.info()){const b=panel.querySelector(`[data-story="${g.id}"]`);b.className=following===g.id?'following':'';b.lastChild.textContent=`第${g.page}场景 · ${g.done?'已抵达':g.paused?'已暂停':g.moving?'行进中':'活动 / 等候'} · 节点 ${g.stop+1}/${g.checkpoints} · ${g.actors}个实体${following===g.id?' · 正在跟随':' · 点击跟随'}`;}const n=story.current();$('auNiko').textContent=story.found.size===14?'14/14 · 全部找到！':`${story.found.size}/14 · ${story.flight()?'正在飞往下一处':'提示：'+data.pages[n.page].title+'，在场景中找小鹦鹉'}`;$('auNikoGo').disabled=story.flight()||story.found.size===14;$('auStoryRate').value=String(story.rate);}
 function seek(v,keepFollow=false){if(!keepFollow)following=null;queuedX=null;x=clamp(v,0,WW-view);dirty=true;if(pageNo()!==currentPage)ui();$('auRange').value=x;render(true);}
 function go(i){paper.open(time);i=clamp(i,0,N-1);seek(i*PW);currentPage=-1;ui();}
 function activate(id,focus=false,refresh=true){const o=byId.get(id);if(!o)return false;paper.touch(id,time);const event=story.activate(id,{legacy:!refresh});if(event){if(!event.noDiscover){progress.add(id);if(story.aliases.has(id))progress.add(event.id);}selected=event.id;updateLightPanel();if(focus){const gx=story.locate(id);if(gx!==null)seek(gx-view*.5);} $('auSelected').textContent=event.name;$('auAction').textContent=event.description;app.events.emit('autumn:activated',{id,scene:o.page,canonical:event.id});dirty=true;if(refresh){ui();render(true);}return true;}selected=id;progress.add(id);if(!clockObjects[id])states.set(id,!states.get(id));if((staticLights[id]&&!staticLights[id].mechanical)||mobileLights[id]?.type==='rail')lightControls.toggle(id,worldClock.sample().minute);updateLightPanel();if(focus&&(position(o).x<0||position(o).x+o.w>view))seek(((trafficIds.has(o.id)||foregroundTraffic[o.id])?distantGX(o,positions.get(o.id)):o.page*PW+o.x)-view*.5);$('auSelected').textContent=o.name;$('auAction').textContent=`${actionNames[o.action]??o.action} · ${o.custom==='pipe'?(states.get(id)?'已关闭水柱，管道已临时封堵':'水管重新喷水'):(o.name.startsWith('湖面观察牌')?(states.get(id)?'湖面平静模式':'自然波纹模式'):o.key==='a5_parking_gate'?(states.get(id)?'出口栏杆已抬起，车辆可通过':'出口栏杆已放下，车辆在入口前受限'):['a5_checkout','v891_checkout'].includes(o.key)?(states.get(id)?'模拟结账并打印小票':'结账台已复位'):o.key==='a5_fitting_room'?(states.get(id)?'试衣帘已拉开':'试衣帘已关闭'):o.key==='a5_lift_cabin'?(states.get(id)?'轿厢在井道内运行':'轿厢返回底层'):o.key==='a5_escalator'?(states.get(id)?'扶梯踏板运行':'扶梯停止'):o.key==='a4_ballot_box'?(states.get(id)?'已投出一票（演示，可撤回）':'已撤回演示投票'):o.key==='a4_library_desk'?(states.get(id)?'图书检索终端已开启':'图书检索终端已关闭'):o.key==='a3_lift_car'?(states.get(id)?'举升平台已升起':'举升平台已下降'):o.key==='a3_fuel_pump'?(states.get(id)?'模拟加油 · 18.60 L（演示读数）':'加油机已复位'):o.key==='a3_engine'?(states.get(id)?'机车前灯开启':'机车前灯关闭'):o.key==='a3_coach'?(states.get(id)?'车厢灯光开启':'车厢灯光关闭'):o.key==='a3_escalator'?(states.get(id)?'扶梯运行':'扶梯停止'):(states.get(id)?'已开启 / 切换':'已复位'))}${o.story?' · '+data.stories[o.story]:''}`;if(clockObjects[id])$('auAction').textContent='世界时间 · '+worldClock.sample().label+'（钟表自动同步）';if((staticLights[id]&&!staticLights[id].mechanical)||mobileLights[id]?.type==='rail')$('auAction').textContent='照明 · '+(lightControls.mode(id)==='on'?'强制开启':'强制关闭')+'（可恢复自动）';app.events.emit('autumn:activated',{id,scene:o.page});dirty=true;if(refresh){ui();render(true);}return true;}
 function snapshot(){return {schema:1,edition:'8.8-A8-autumn',x,view,time,foregroundTrafficVersion:1,worldClock:worldClock.snapshot(),lighting:lightControls.snapshot(),progress:[...progress],states:[...states],positions:[...positions],leaves,marker,story:story.snapshot()};}
 function restore(s){lightControls.validate(s?.lighting);if(s?.worldClock!=null&&(s.worldClock.schema!==1||!Number.isFinite(s.worldClock.minute)||s.worldClock.minute<0||s.worldClock.minute>=1440))throw Error('昼夜时间存档无效');garageLiftY=null;mallLiftY=(s?.states??[]).some(([k,v])=>k==='a12-10'&&v)?316:696;stationPhase={};if(s?.schema!==1||!['8.8-A1-autumn','8.8-A2-autumn','8.8-A3-autumn','8.8-A4-autumn','8.8-A5-autumn','8.8-A6-autumn','8.8-A7-autumn','8.8-A8-autumn'].includes(s.edition)||!Array.isArray(s.progress)||!Array.isArray(s.states)||!Array.isArray(s.positions)||!Number.isFinite(s.x)||!Number.isFinite(s.time)||s.time<0||!Number.isInteger(s.view)||s.view<2||s.view>3072)throw Error('秋季存档格式无效');for(const id of s.progress)if(!byId.has(id))throw Error('未知物件');for(const [id,v] of s.states)if(!byId.has(id)||typeof v!=='boolean')throw Error('状态无效');for(const [id,p] of s.positions){const o=byId.get(id);if(!o||!Number.isFinite(p.x)||p.x<0||p.x>PW||![-1,1].includes(p.direction)||!Number.isFinite(p.distance)||p.distance<0)throw Error('位置无效');}progress.clear();states.clear();s.progress.forEach(v=>progress.add(v));s.states.forEach(([k,v])=>{if(!foregroundTraffic[k]||s.foregroundTrafficVersion===1)states.set(k,v);});for(const o of entries)positions.set(o.id,{x:o.x,direction:o.facing??1,distance:0,moving:false});s.positions.forEach(([k,v])=>{const o=byId.get(k);const migrated=!['8.8-A6-autumn','8.8-A7-autumn','8.8-A8-autumn'].includes(s.edition);const fixed=!o.route&&(data.kitchenLibrary?.localLayoutOverrides?.[k]||data.kitchenLibrary?.localStoryLayout?.[k]||data.farmLibrary?.localLayoutOverrides?.[k]||data.garageLibrary?.localLayoutOverrides?.[k]||data.stationLibrary?.localLayoutOverrides?.[k]||data.churchLibrary?.localLayoutOverrides?.[k]||data.cultureLibrary?.localLayoutOverrides?.[k]||data.plazaLibrary?.localLayoutOverrides?.[k]||data.streetLibrary?.localLayoutOverrides?.[k]||data.mallLibrary?.localLayoutOverrides?.[k]||data.parkLibrary?.localLayoutOverrides?.[k]||data.cafeLibrary?.localLayoutOverrides?.[k]);const plazaRoute=(data.plazaLibrary?.localLayoutOverrides?.[k]||data.parkLibrary?.localLayoutOverrides?.[k]||data.cafeLibrary?.localLayoutOverrides?.[k])&&o.route&&!story.aliases.has(k);const px=fixed?o.x:plazaRoute?clamp(v.x,o.route[0],o.route[1]):migrated?(!o.route?o.x:clamp(v.x,o.route[0],o.route[1])):clamp(v.x,0,PW-o.w);const tv=foregroundTraffic[k]?(Number.isFinite(v.trafficX)?clamp(v.trafficX,-Math.max(o.w,180)-170,WW+170):o.page*PW+o.x):trafficIds.has(k)?(Number.isFinite(v.trafficX)?clamp(v.trafficX,-trafficCfg.edgeMargin,WW+trafficCfg.edgeMargin):o.page*PW+px):undefined;positions.set(k,{...v,x:o.oneWay?clamp(px,o.route[0],o.route[1]):px,direction:foregroundTraffic[k]?foregroundTraffic[k].dir:trafficIds.has(k)&&!Number.isFinite(v.trafficX)?distantDirection(o):o.oneWay?1:((k==='a14-07'||k==='a14-12')?-1:v.direction),moving:false,...((trafficIds.has(k)||foregroundTraffic[k])?{trafficX:tv}:{})});});story.restore(['8.8-A7-autumn','8.8-A8-autumn'].includes(s.edition)?s.story:null);following=null;view=fullWidth();time=s.time;chime.reset();worldClock.restore(s.worldClock);lightControls.restore(s.lighting,s.states);updateLightPanel();leaves=!!s.leaves;marker=!!s.marker;$('auMode').textContent=view===768?'连续模式':'单页模式';$('auWeather').textContent='落叶：'+(leaves?'开':'关');$('auMarkers').textContent='热点：'+(marker?'开':'关');seek(s.x);ui();}
 $('auStoryRate').onchange=e=>story.setRate(+e.target.value);$('auReplay').onclick=()=>{story.replay();dirty=true;ui();render(true);};$('auNikoGo').onclick=()=>{if(!story.flight())go(story.current().page);};$('auPage').replaceChildren(...data.pages.map((p,i)=>new Option(`${String(i+1).padStart(2,'0')} · ${p.title}`,String(i))));$('auPage').onchange=e=>go(+e.target.value);$('auPrev').onclick=()=>go(pageNo()-1);$('auNext').onclick=()=>go(pageNo()+1);$('auRange').oninput=e=>seek(+e.target.value);$('auMode').onclick=()=>{const p=pageNo();view=view===768?1152:768;$('auMode').textContent=view===768?'连续模式':'单页模式';go(p);};$('auPause').onclick=()=>{paused=!paused;syncClock();loop.pause(paused);$('auPause').textContent=$('auClockPause').textContent=paused?'继续':'暂停';dirty=true;render(true);};$('auMarkers').onclick=()=>{marker=!marker;$('auMarkers').textContent='热点：'+(marker?'开':'关');render(true);};$('auMaterial').onclick=()=>{dayMaterial=!dayMaterial;$('auMaterial').textContent='材质：'+(dayMaterial?'开':'关');render(true);};$('auWeather').onclick=()=>{leaves=!leaves;$('auWeather').textContent='落叶：'+(leaves?'开':'关');render(true);};$('auSearch').oninput=ui;$('auSave').onclick=()=>dl('AutumnTown_V9.1_Save.json',snapshot());$('auLoad').onchange=async e=>{try{restore(JSON.parse(await e.target.files[0].text()));$('auSelected').textContent='秋季存档已读取';}catch(err){$('auSelected').textContent=err.message;}e.target.value='';};
 function sampleAlpha(id,px,py){const a=sampleHit.get(id);if(!a)return null;let u=(px-a.cx)*a.dir,v=py-a.cy+a.h/2;const co=Math.cos(a.theta),si=Math.sin(a.theta),lx=u*co+v*si+a.w/2,ly=-u*si+v*co+a.h/2;if(lx<0||ly<0||lx>=a.w||ly>=a.h)return 0;try{hitCtx.clearRect(0,0,1,1);blit(hitCtx,a.src,Math.floor(a.ax+lx/a.w*a.aw),Math.floor(a.ay+ly/a.h*a.ah),1,1,0,0,1,1);return hitCtx.getImageData(0,0,1,1).data[3];}catch{return null;}}
 function point(e){const r=canvas.getBoundingClientRect();const s=Math.min(r.width/view,r.height/H);return [(e.clientX-r.left-(r.width-view*s)/2)/s,(e.clientY-r.top-(r.height-H*s)/2)/s];}canvas.onpointerdown=e=>{const [px,py]=point(e);if(drag)return;drag={id:e.pointerId,px,py,x:queuedX??x,moved:false};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const [px,py]=point(e);if(Math.abs(px-drag.px)>7)drag.moved=true;if(drag.moved)pan(drag.x+drag.px-px);};canvas.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(d.moved){pan(d.x+d.px-point(e)[0]);return;}const [px,py]=point(e);const no=story.current();if(!story.flight()&&story.found.size<story.niko.length&&sampleHit.has(no.id)){const nq=position(no);if(px>=nq.x-4&&px<=nq.x+nq.w+4&&py>=nq.y-4&&py<=nq.y+nq.h+4){activate(no.id);return;}}const hits=visible().filter(o=>{const q=position(o);if(trafficIds.has(o.id)){const gx=x+px,pi=Math.floor(gx/PW),lx=Math.floor(gx-pi*PW),ly=Math.floor(py),mask=backgrounds.get(pi)?.roadAlpha;if(!mask||ly<0||ly>=330||lx<0||lx>=PW||mask[ly*PW+lx]>=128)return false;}return px>=q.x&&px<=q.x+q.w&&py>=q.y&&py<=q.y+q.h;}).sort((a,b)=>{if((a.custom==='pipe')!==(b.custom==='pipe'))return a.custom==='pipe'?1:-1;return (a.w*a.h)-(b.w*b.h);});if(hits.length){const first=hits[0],a=sampleAlpha(first.id,px,py);if(a!==null&&a<24){const better=hits.find(o=>o.id!==first.id&&(sampleAlpha(o.id,px,py)??255)>=24);activate((better??first).id);}else activate(first.id);}};canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};canvas.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(x+(e.key==='ArrowRight'?1:-1)*100);}};
 canvas.addEventListener('wheel',e=>{e.preventDefault();pan((queuedX??x)+(e.deltaX||e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?view:1));},{passive:false});document.addEventListener('keydown',e=>{if(e.target===canvas||['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target?.tagName))return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(x+(e.key==='ArrowRight'?1:-1)*180);}});let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{const nw=fullWidth();if(nw===view){dirty=true;return};const center=x+view/2;view=nw;seek(center-view/2);ui();},100);});
 function open(){if(active)return;active=true;syncClock();wasRunning=app.loop.running;app.stop();dialog.showModal();canvas.focus({preventScroll:true});ui();dirty=true;loop.pause(paused);loop.start();render(true);}
 function close(){active=false;syncClock();loop.stop();drag=null;queuedX=null;if(wasRunning)app.start();wasRunning=false;}
 launch.onclick=open;$('auClose').onclick=()=>dialog.close();dialog.addEventListener('close',close);ui();
 window.autumntown={fineLighting:{waterProbe:()=>waterAudit.map(r=>({...r}))},timeDevices:{clocks:Object.keys(clockObjects),devices:Object.keys(deviceObjects),clockProbe:()=>[...clockAudit],deviceProbe:()=>[...deviceAudit],chime:()=>({...chimeState})},lighting:{mode:id=>lightControls.mode(story.aliases.get(id)??id),intensity:id=>{id=story.aliases.get(id)??id;const o=story.visibleEntries().find(o=>o.id===id);return lightControls.intensity(id,worldClock.sample().minute,o?position(o):undefined);},setMode:(id,mode)=>{lightControls.set(story.aliases.get(id)??id,mode);updateLightPanel();dirty=true;render(true);},registered:Object.keys(staticLights),mobileRegistered:Object.keys(mobileLights),mobileProbe:()=>[...mobileAudit].map(([id,v])=>({id,...v}))},dayNight:{sample:()=>worldClock.sample(),environment:()=>environmentAt(worldClock.sample()),seekMinute:m=>{chime.reset();const result=worldClock.seek(m);dirty=true;render(true);return result;}},fashionLiftGeometry:()=>({bottom:mallLiftY,target:states.get('a12-10')?316:696}),distantRoadY,trafficGeometry:()=>[...trafficIds].map(id=>{const o=byId.get(id),p=positions.get(id),v=distantPose(o,p);return {id,...v,roadY:distantRoadY(v.gx+o.w/2),width:o.w,height:o.h,distance:p.distance,moving:p.moving}}),data,entries,progress,states,positions,story,visualProbe:(id)=>{const a=sampleHit.get(id);return a?{w:a.w,h:a.h,cx:a.cx,cy:a.cy,ax:a.ax,ay:a.ay,aw:a.aw,ah:a.ah}:null;},pixelAlpha:sampleAlpha,visibleIds:()=>visible().map(o=>o.id),stationGeometry:()=>JSON.parse(JSON.stringify(stationAudit)),garageGeometry:()=>JSON.parse(JSON.stringify(garageAudit)),motionPose:id=>{const o=story.visibleEntries().find(o=>o.id===id);return o?{...position(o),key:o.key,frame:nightAssets[o.key]?frame(o,nightAssets[o.key],position(o)):null}:null;},storyPositions:()=>story.actors.map(a=>({id:a.o.id,identity:a.d.id,...story.pose(a.o)})),open,close:()=>dialog.close(),go,seek,activate,snapshot,restore,render:()=>render(true),loop,get active(){return active;},stats:()=>({material:dayMaterial,materialCache:materials.stats(),pages:N,entries:entries.length,progress:progress.size,backgroundCache:backgrounds.size,newCache:newCache.size,spriteCache:{resident:newCache.size},pending:0,backingSize:[canvas.width,canvas.height],decodedBytes:resources.decodedBytes,errors:[...errors],renderCount,view,x,time}),capture:()=>canvas.toDataURL('image/png')};
 return window.autumntown;
}