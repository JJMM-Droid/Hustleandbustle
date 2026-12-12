import {drawSoftPool,drawSoftBeam,lightRegion,clipLightRegion,twilightAccent} from './fine-lighting.js';
import {roomZones} from './environment-zones.js';
import {scheduledLight} from './lighting.js';
const PW=768,H=1024,SKY_H=330;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgb=a=>`rgb(${a.map(v=>Math.round(clamp(v,0,255))).join(',')})`;
// Pure, continuous lighting curves. Interior values represent diffuse ambient only,
// not switched-on lamps: individual emissive states are a separate later pass.
export function environmentAt(sample){
 const n=1-sample.ambient, deep=clamp(n/.68),tw=sample.twilight;
 const outdoor=[1-.60*deep,1-.51*deep-.09*tw,1-.33*deep-.18*tw];
 const interiors={home:[1-.43*deep,1-.44*deep-.04*tw,1-.40*deep-.08*tw],shop:[1-.49*deep,1-.49*deep-.04*tw,1-.43*deep-.08*tw],public:[1-.52*deep,1-.49*deep-.04*tw,1-.40*deep-.08*tw],service:[1-.54*deep,1-.51*deep-.04*tw,1-.40*deep-.07*tw]};
 interiors.nightshop=interiors.shop;
 // Preserve exact original white-day rendering from 08:00 to 16:00.
 const skyAlpha=clamp(deep*1.45+tw*.58), night=smooth((deep-.45)/.55);
 const dawn=sample.hour<12;
 const top=mix(mix([145,183,192],dawn?[125,143,177]:[155,129,157],tw),[24,35,65],night);
 const bottom=mix(mix([229,217,181],dawn?[255,187,141]:[255,171,105],tw),[49,67,97],night);
 const sun=smooth((sample.hour-5)/.9)*(1-smooth((sample.hour-18)/1.3))*tw;
 const moon=night;
 return {outdoor,interiors,skyAlpha,night,top,bottom,sun,moon,identity:deep===0&&tw===0};
}
export function visibleRoomZones(x,view){const result=[];for(let i=Math.max(0,Math.floor(x/PW));i<Math.min(roomZones.length,Math.ceil((x+view)/PW));i++)for(const [l,t,r,b,type] of roomZones[i])result.push([i*PW-x+l,t,r-l,b-t,type]);return result;}
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453123;return v-Math.floor(v);};
export function createEnvironment(mask){
 const sky=document.createElement('canvas'),sc=sky.getContext('2d');
 const field=document.createElement('canvas'),fc=field.getContext('2d',{alpha:false});
 const masks=document.createElement('canvas'),mc=masks.getContext('2d');
 const maskScale=mask?mask.width/(4*PW):1;
 let cacheKey='',fieldKey='';
 function size(c,w,h){if(c.width!==w||c.height!==h){c.width=w;c.height=h;return true;}return false;}
 function drawSky(c,sample,env,x,view){
  if(!mask||env.skyAlpha<=0)return;
  const w=Math.ceil(view),h=SKY_H;
  if(size(sky,w,h))cacheKey='';if(size(masks,w,h))cacheKey='';
  // Match tile edges and maintain continuous world-space occlusion across seams.
  const key=`${x}:${view}`;
  if(cacheKey!==key){mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,w,h);for(let i=Math.max(0,Math.floor(x/PW));i<Math.min(roomZones.length,Math.ceil((x+view)/PW));i++)mc.drawImage(mask,(i%4)*PW*maskScale,Math.floor(i/4)*SKY_H*maskScale,PW*maskScale,SKY_H*maskScale,Math.round(i*PW-x),0,PW,SKY_H);cacheKey=key;}
  sc.setTransform(1,0,0,1,0,0);sc.globalCompositeOperation='source-over';sc.globalAlpha=1;sc.clearRect(0,0,w,h);
  // Ambient multiply is applied after scene sprites; compensate sky palette here.
  const pre=a=>rgb(a.map((v,i)=>v/env.outdoor[i]));
  const g=sc.createLinearGradient(0,0,0,SKY_H);g.addColorStop(0,pre(env.top));g.addColorStop(1,pre(env.bottom));sc.fillStyle=g;sc.fillRect(0,0,w,h);
  // Deterministic stars in world coordinates. No random per-frame flicker.
  if(env.night>0){sc.fillStyle='#fff3d6';for(let i=Math.floor(x/47)-1;i<=Math.ceil((x+view)/47);i++){const px=i*47+hash(i)*40-x,py=8+hash(i+900)*215;sc.globalAlpha=env.night*(.42+.58*hash(i+400));sc.beginPath();sc.arc(px,py,.65+hash(i+50)*.85,0,Math.PI*2);sc.fill();}}
  // Distant celestial plane uses slow parallax; body remains behind all silhouettes.
  const celestial=(px,py,r,opacity,color,halo)=>{if(opacity<=0)return;sc.globalAlpha=opacity;const g=sc.createRadialGradient(px,py,0,px,py,r*3);g.addColorStop(0,halo);g.addColorStop(1,'rgba(255,220,160,0)');sc.fillStyle=g;sc.fillRect(px-r*3,py-r*3,r*6,r*6);sc.fillStyle=color;sc.beginPath();sc.arc(px,py,r,0,Math.PI*2);sc.fill();};
  const t=clamp((sample.hour-5.5)/13),sx=view*(.14+.72*t)-x*.008,sy=165-Math.sin(t*Math.PI)*130;
  celestial(sx,sy,13,env.sun,'#ffedbd','rgba(255,216,134,.35)');
  const lunarAngle=sample.hour*Math.PI/12,mx=view*(.69+.09*Math.sin(lunarAngle))-x*.006,my=38+22*(1-Math.cos(lunarAngle));
  celestial(mx,my,12,env.moon,'#f5f0dd','rgba(200,220,255,.22)');
  sc.globalAlpha=1;sc.globalCompositeOperation='destination-in';sc.drawImage(masks,0,0);sc.globalCompositeOperation='source-over';
  c.save();c.globalAlpha=env.skyAlpha;c.drawImage(sky,0,0,view,SKY_H);c.restore();
 }
 function applyAmbient(c,env,x,view,sample=null,pools=[]){
  if(env.identity)return;
  const w=Math.ceil(view/2),h=H/2;
  if(size(field,w,h))fieldKey='';
  const key=`${x}:${view}:${env.outdoor}:${Object.values(env.interiors).flat()}:${sample?.minute}:${JSON.stringify(pools)}`;
  if(fieldKey!==key){fc.setTransform(w/view,0,0,h/H,0,0);fc.fillStyle=rgb(env.outdoor.map(v=>v*255));fc.fillRect(0,0,view,H);for(const [l,t,r,b,type] of visibleRoomZones(x,view)){const room=env.interiors[type],power=sample?scheduledLight(type,sample.minute)*(type==='nightshop'?.96:.64):0;
 fc.fillStyle=rgb(mix(room,type==='nightshop'?[1,.96,.86]:[.97,.88,.72],power).map(v=>v*255));fc.fillRect(l,t,r,b);}
 const accent=sample?twilightAccent(sample):null;if(accent?.strength){fc.save();fc.globalCompositeOperation='screen';const g=fc.createLinearGradient(0,0,0,H*.75);g.addColorStop(0,`rgba(${accent.color.join(',')},${accent.strength})`);g.addColorStop(1,`rgba(${accent.color.join(',')},0)`);fc.fillStyle=g;fc.fillRect(0,0,view,H);fc.restore();}
 for(const pool of pools){if(pool.beam){fc.save();clipLightRegion(fc,lightRegion(pool.x,pool.y,x,view),view);fc.globalCompositeOperation='screen';drawSoftBeam(fc,pool.x,pool.y,pool.tx,pool.ty,pool.width,pool.strength);fc.restore();}else drawSoftPool(fc,pool,view,x);}fieldKey=key;}
  c.save();c.globalCompositeOperation='multiply';c.drawImage(field,0,0,view,H);c.restore();
 }
 return {drawSky,applyAmbient};
}
