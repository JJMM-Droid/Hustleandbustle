import {roomZones} from './environment-zones.js';
const PW=768,H=1024;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// Use the existing cutaway geometry as conservative wall boundaries. No ray tracing
// through baked walls; outdoor sources cannot brighten the interior of another room.
export function lightRegion(x,y,camera,view){
 const page=Math.floor((camera+x)/PW),room=roomZones[page]?.find(([l,t,r,b])=>x+camera-page*PW>=l&&x+camera-page*PW<r&&y>=t&&y<b);
 if(room){let [l,t,r,b,kind]=room,L=page*PW+l,R=page*PW+r;
 // A room that is cut by the panorama page boundary is still one room.
 for(let p=page-1;l===0&&p>=0;p--){const neighbor=roomZones[p].find(z=>z[2]===PW&&Math.abs(z[1]-t)<=1&&Math.abs(z[3]-b)<=1&&z[4]===kind);if(!neighbor)break;l=neighbor[0];L=p*PW+l;t=Math.min(t,neighbor[1]);b=Math.max(b,neighbor[3]);}
 for(let p=page+1;r===PW&&p<roomZones.length;p++){const neighbor=roomZones[p].find(z=>z[0]===0&&Math.abs(z[1]-t)<=1&&Math.abs(z[3]-b)<=1&&z[4]===kind);if(!neighbor)break;r=neighbor[2];R=p*PW+r;t=Math.min(t,neighbor[1]);b=Math.max(b,neighbor[3]);}
 return {room:[L-camera,t,R-L,b-t],outside:[]};}
 const outside=[];for(let p=Math.max(0,Math.floor(camera/PW));p<Math.min(roomZones.length,Math.ceil((camera+view)/PW));p++)for(const [l,t,r,b] of roomZones[p])outside.push([p*PW-camera+l,t,r-l,b-t]);
 return {room:null,outside};
}
export function clipLightRegion(ctx,region,view){
 ctx.beginPath();if(region.room){ctx.rect(...region.room);ctx.clip();}else{ctx.rect(0,0,view,H);for(const r of region.outside)ctx.rect(...r);ctx.clip('evenodd');}
}
// Palette and falloff tuned for the existing warm illustrated assets, not neon bloom.
export function lightStyle(key,kind=''){
 if(key==='street_lamp')return {color:[255,220,158],radius:1.2,strength:.60};
 if(key.includes('pumpkin'))return {color:[255,168,83],radius:.85,strength:.44};
 if(key.includes('pig')||key.endsWith('_0')&&key.includes('paper'))return {color:[255,171,155],radius:.90,strength:.40};
 if(key.includes('fish'))return {color:[230,221,135],radius:.95,strength:.41};
 if(key.includes('moon'))return {color:[245,228,170],radius:.95,strength:.42};
 if(key.includes('lantern'))return {color:[255,201,130],radius:.95,strength:.43};
 if(kind==='window'||key.includes('window'))return {color:[255,214,158],radius:1.10,strength:.30};
 if(kind==='heat')return {color:[255,166,96],radius:.8,strength:.34};
 return {color:[255,219,164],radius:1,strength:.52};
}
export function drawSoftPool(ctx,pool,view,camera){
 if(!(pool.strength>0&&pool.r>0))return;
 const color=pool.color??[255,211,142],s=clamp(pool.strength),a=pool.x,b=pool.y,r=pool.r;
 ctx.save();clipLightRegion(ctx,lightRegion(a,b,camera,view),view);if(pool.clip){ctx.beginPath();ctx.rect(...pool.clip);ctx.clip();}
 ctx.globalCompositeOperation='screen';const g=ctx.createRadialGradient(a,b,0,a,b,r);for(const [offset,alpha] of [[0,s],[.22,s*.72],[.48,s*.34],[.76,s*.09],[1,0]])g.addColorStop(offset,`rgba(${color.join(',')},${alpha})`);ctx.fillStyle=g;ctx.fillRect(a-r,b-r,r*2,r*2);ctx.restore();
}
// Soft concentric cone, each shell falls to zero along its axis. Coordinates
// can be the sprite's own transformed space or world-view coordinates.
export function drawSoftBeam(ctx,x,y,tx,ty,width,power){
 const length=Math.hypot(tx-x,ty-y);if(!(power>0&&width>0&&length>.01))return;
 const nx=-(ty-y)/length*width,ny=(tx-x)/length*width;
 for(const [spread,weight] of [[1.20,.13],[.86,.19],[.48,.23]]){
  const g=ctx.createLinearGradient(x,y,tx,ty);g.addColorStop(0,`rgba(255,237,184,${power*weight})`);g.addColorStop(.40,`rgba(255,224,153,${power*weight*.49})`);g.addColorStop(1,'rgba(255,220,144,0)');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx+nx*spread,ty+ny*spread);ctx.lineTo(tx-nx*spread,ty-ny*spread);ctx.closePath();ctx.fill();
 }
}
export function transformLightPoint(m,x,y,sx=1,sy=1){return [(m.a*x+m.c*y+m.e)*sx,(m.b*x+m.d*y+m.f)*sy];}
// Color-temperature accent for existing ambient curve, zero at full daylight.
export function twilightAccent(sample){const a=sample.twilight*.075;return {strength:a,dawn:sample.hour<12,color:sample.hour<12?[244,213,184]:[255,200,142]};}

// A conservative opaque core for known large fixtures, deliberately excluding
// glass, thin rails, people and animated doors. All entries refer to source IDs.
export const solidFixtureIds=Object.freeze(['a01-02','a01-26','a01-30','a01-33','a02-05','a02-24','a02-30','a04-07','a04-08','a06-09','a10-04','a10-22','a11-28']);
const solidSet=new Set(solidFixtureIds);
export function solidFixtureBounds(poses){return poses.filter(({id,q})=>solidSet.has(id)&&q.w>0&&q.h>0).map(({id,q})=>({id,rect:[q.x+q.w*.18,q.y+q.h*.16,q.w*.64,q.h*.74]}));}
// Parametric slab intersection. Ignore a containing rectangle (e.g. the lamp
// itself); otherwise stop the cone at the nearest wall/fixture along its axis.
export function beamHit(x,y,tx,ty,rect){
 const [l,t,w,h]=rect,r=l+w,b=t+h;if(x>=l&&x<=r&&y>=t&&y<=b)return 1;
 let low=0,high=1;for(const [start,delta,min,max] of [[x,tx-x,l,r],[y,ty-y,t,b]]){if(Math.abs(delta)<1e-9){if(start<min||start>max)return 1;continue;}const a=(min-start)/delta,z=(max-start)/delta;low=Math.max(low,Math.min(a,z));high=Math.min(high,Math.max(a,z));if(low>high)return 1;}return clamp(low);
}
export function beamFraction(x,y,tx,ty,region,blockers=[]){
 let ratio=1;for(const rect of region.outside)ratio=Math.min(ratio,beamHit(x,y,tx,ty,rect));
 for(const {rect} of blockers)ratio=Math.min(ratio,beamHit(x,y,tx,ty,rect));return ratio;
}

// Retain the original contact shadow; add only a small low-sun directional lobe
// on the ground. The dawn/dusk phase fades to zero in full day and deep night.
export function groundShadow(sample,q){const strength=sample.twilight*Math.sqrt(sample.sunlight)*.16;if(strength<=0)return null;const direction=sample.hour<12?1:-1,extent=Math.min(37,q.h*.32)*sample.twilight;return {x:q.x+q.w/2+direction*extent*.45,y:q.y+q.h+1,rx:Math.min(75,q.w*.36+extent*.6),ry:Math.min(6,Math.max(2,q.h*.055)),angle:direction*.045,strength};}
export function drawGroundShadow(ctx,sample,q){const a=groundShadow(sample,q);if(!a)return;ctx.save();ctx.fillStyle=`rgba(76,66,61,${a.strength})`;ctx.beginPath();ctx.ellipse(a.x,a.y,a.rx,a.ry,a.angle,0,Math.PI*2);ctx.fill();ctx.restore();}
