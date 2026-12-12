import {lightStyle,lightRegion,clipLightRegion,drawSoftBeam,transformLightPoint,solidFixtureBounds,beamFraction} from './fine-lighting.js';
import {staticLightData as data} from './static-light-data.js';
import {roomZones} from './environment-zones.js';
import {mobileLights,autoMobilePower} from './mobile-lighting.js';
import {devicePower} from './time-devices.js';
import {blit} from '../runtime/folio-loader.js';
const PW=768,H=1024;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
// Game minutes, half-hour fades, cyclic midnight. A home night-light circuit
// remains at low output after bedtime, rather than jumping at midnight.
export const circuits={home:[1020,1380,.22,360],shop:[1020,1320,0,0],nightshop:[1020,420,0,0],public:[1050,390,0,0],service:[1050,390,0,0],street:[1050,390,0,0],festival:[1050,1350,0,0],decor:[1050,360,0,0]};
export function scheduledLight(kind,minute){
 const [start,end,residual,morning]=circuits[kind];const m=((minute%1440)+1440)%1440;
 const pulse=(a,b)=>{const span=(b-a+1440)%1440,t=(m-a+1440)%1440;return t<span?smooth(t/30)*smooth((span-t)/30):0;};
 return Math.max(pulse(start,end),residual?residual*pulse(end-30,morning):0);
}
export function createLightControls(){
 const modes=new Map();const known=id=>Object.hasOwn(data.objects,id)||Object.hasOwn(mobileLights,id);
 const validMode=m=>['auto','on','off'].includes(m);
 return {known,mode:id=>modes.get(id)??'auto',intensity(id,minute,pose){if(!known(id))return 0;const mode=modes.get(id);return mode==='on'?1:mode==='off'?0:mobileLights[id]?autoMobilePower(mobileLights[id],minute,pose,scheduledLight):scheduledLight(data.objects[id].kind,minute);},
 set(id,mode){if(!known(id)||!validMode(mode))throw Error('灯光模式无效');if(mode==='auto')modes.delete(id);else modes.set(id,mode);},
 toggle(id,minute){const next=this.intensity(id,minute)>.5?'off':'on';this.set(id,next);return next;},
 snapshot(){return {schema:1,mobileVersion:1,modes:[...modes]};},validate(saved){if(saved==null)return;if(saved.schema!==1||(saved.mobileVersion!=null&&saved.mobileVersion!==1)||!Array.isArray(saved.modes)||saved.modes.some(v=>!Array.isArray(v)||v.length!==2||!known(v[0])||!validMode(v[1]))||new Set(saved.modes.map(v=>v[0])).size!==saved.modes.length)throw Error('灯光存档无效');},
 restore(saved,oldStates=[]){this.validate(saved);modes.clear();if(saved)for(const [id,mode] of saved.modes)this.set(id,mode);if(!saved)for(const [id,on] of oldStates)if(on&&data.objects[id]&&!data.objects[id].mechanical)this.set(id,'on');if(!saved?.mobileVersion)for(const [id,on] of oldStates)if(on&&mobileLights[id]?.type==='rail'&&!modes.has(id))this.set(id,'on');}
 };
}
export const staticLights=data.objects;
// Daytime fixture housing; the same geometry gets the independent emission mask at night.
export function drawShopFixtureBodies(ctx,camera,view){for(let p=Math.max(0,Math.floor(camera/PW));p<Math.min(14,Math.ceil((camera+view)/PW));p++)for(const [l,t,w,h] of data.addedFixtures[p]??[]){const x=p*PW-camera+l;ctx.save();ctx.fillStyle='#837b65';ctx.fillRect(x,t,w,h);ctx.fillStyle='#d7ccb1';ctx.fillRect(x+1,t+1,w-2,h-2);ctx.restore();}}
// Separate emissive surface composited AFTER diffuse light, with sprite-alpha
// occlusion in the same draw order. It is intentionally not a reflection pass.
export function createStaticLighting(atlas,compact,controls){
 const layer=document.createElement('canvas'),lc=layer.getContext('2d');
 const scale=compact?.5:1,atlasScale=atlas.width/data.size[0];let enabled=false,minute=0,view=0,camera=0;const directionalPools=[];let blockers=[];
 function mask(index,x,y,w,h,alpha){if(alpha<=0)return;const [a,b,c,d]=data.rects[index];lc.globalCompositeOperation='source-over';lc.globalAlpha=alpha;lc.drawImage(atlas,a*atlasScale,b*atlasScale,c*atlasScale,d*atlasScale,x,y,w,h);lc.globalAlpha=1;}
 function begin(sample,x,v,poses,allPoses=[]){minute=sample.minute;camera=x;view=v;directionalPools.length=0;blockers=solidFixtureBounds(allPoses);const p0=Math.max(0,Math.floor(x/PW)),p1=Math.min(13,Math.floor((x+v-.001)/PW));
  enabled=poses.some(({id,q})=>(controls.intensity(id,minute,q)>0||devicePower(id,q,sample)>0))||data.windows.slice(p0,p1+1).some((page,i)=>[...page,...data.fixtures[p0+i]].some(w=>scheduledLight(w[4],minute)>0));if(!enabled)return;
  const w=Math.ceil(v*scale),h=Math.ceil(H*scale);if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
  lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,w,h);lc.setTransform(w/v,0,0,h/H,0,0);
  for(let p=p0;p<=p1;p++)for(const [l,t,w,h,kind,i] of [...data.windows[p],...data.fixtures[p]])mask(i,p*PW-x+l,t,w,h,scheduledLight(kind,minute));
 }
 function sprite(ctx,id,key,on,src,ax,ay,aw,ah,dx,dy,w,h){
  if(!enabled||ctx.globalAlpha<.99)return;const m=ctx.getTransform(),sx=layer.width/ctx.canvas.width,sy=layer.height/ctx.canvas.height;lc.save();lc.setTransform(m.a*sx,m.b*sy,m.c*sx,m.d*sy,m.e*sx,m.f*sy);
  // Occlude only the sprite alpha, not its transparent bounding rectangle.
  lc.globalCompositeOperation='destination-out';lc.globalAlpha=ctx.globalAlpha;blit(lc,src,ax,ay,aw,ah,dx,dy,w,h);lc.globalAlpha=1;
  if(data.objects[id]?.key===key){const index=data.sprites[key][on?1:0];mask(index,dx,dy,w,h,controls.intensity(id,minute)*ctx.globalAlpha);}
  lc.restore();
 }
 function emit(ctx,draw){if(!enabled||ctx.globalAlpha<.99)return;const m=ctx.getTransform(),sx=layer.width/ctx.canvas.width,sy=layer.height/ctx.canvas.height;lc.save();lc.setTransform(m.a*sx,m.b*sy,m.c*sx,m.d*sy,m.e*sx,m.f*sy);try{draw(lc);}finally{lc.restore();}}
 // Preserve sprite transform for the light cone, but clip against world-space room walls.
 function directional(ctx,lc,x,y,tx,ty,width,power,distant=false){if(!(power>0))return;const m=ctx.getTransform(),sx=view/ctx.canvas.width,sy=H/ctx.canvas.height,[xx,yy]=transformLightPoint(m,x,y,sx,sy),[ex,ey]=transformLightPoint(m,tx,ty,sx,sy),region=lightRegion(xx,yy,camera,view);const fraction=distant?1:beamFraction(xx,yy,ex,ey,region,blockers);if(fraction<.015)return;
 const tx2=x+(tx-x)*fraction,ty2=y+(ty-y)*fraction;lc.save();const original=lc.getTransform();lc.setTransform(layer.width/view,0,0,layer.height/H,0,0);clipLightRegion(lc,region,view);lc.setTransform(original.a,original.b,original.c,original.d,original.e,original.f);drawSoftBeam(lc,x,y,tx2,ty2,width*fraction,power);lc.restore();
 // Far-road beams already have a precise road mask; don't add an unmasked diffuse cone.
 if(!distant){const scale=Math.hypot(m.a*sx,m.b*sy);directionalPools.push({beam:true,x:xx,y:yy,tx:xx+(ex-xx)*fraction,ty:yy+(ey-yy)*fraction,width:width*scale*fraction,strength:power*.42});}}
 function clipRoad(path,offset,draw){if(!enabled){draw();return;}lc.save();lc.translate(offset,0);lc.clip(path);lc.translate(-offset,0);try{draw();}finally{lc.restore();}}
 function carried(ctx,key,src,ax,ay,aw,ah,dx,dy,w,h,power){
  sprite(ctx,'',key,false,src,ax,ay,aw,ah,dx,dy,w,h);
  if(data.sprites[key]&&power>0)emit(ctx,()=>mask(data.sprites[key][0],dx,dy,w,h,power));
 }
 function composite(ctx){if(!enabled)return;ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0,view,H);ctx.restore();}
 // Local diffuse lights illuminate nearby scene art without painting a translucent
 // yellow circle over characters. Room boundaries clip their spill.
 function pools(poses,sample){const result=poses.flatMap(({id,q})=>{const def=data.objects[id];if(!def)return[];const strength=controls.intensity(id,sample.minute);if(strength<=0)return[];const posX=q.x+q.w*.5,posY=q.y+q.h*(def.key==='street_lamp'?.12:def.key==='lamp'||def.key==='res_44'?.23:.48),style=lightStyle(def.key,def.kind);return [{x:posX,y:posY,r:Math.max(23,Math.min(110,Math.max(q.w,q.h)*def.radius*style.radius)),strength:strength*style.strength,color:style.color}];});
 for(let p=Math.max(0,Math.floor((camera-110)/PW));p<Math.min(14,Math.ceil((camera+view+110)/PW));p++)for(const [l,t,w,h,kind] of data.fixtures[p]){const strength=scheduledLight(kind,sample.minute);if(strength<=0)continue;const style=lightStyle('fixture',kind);result.push({x:p*PW-camera+l+w/2,y:t+h/2+12,r:Math.max(34,Math.min(80,w*1.4)),strength:strength*.32,color:style.color});}
 // Window spill is restrained to the aperture's own region; not all distant panes are bright enough to light a street.
 for(let p=Math.max(0,Math.floor((camera-110)/PW));p<Math.min(14,Math.ceil((camera+view+110)/PW));p++)for(const [l,t,w,h,kind] of data.windows[p]){const strength=scheduledLight(kind,sample.minute);if(strength<=0)continue;result.push({x:p*PW-camera+l+w/2,y:t+h/2,r:Math.max(18,Math.min(55,Math.max(w,h)*.75)),strength:strength*.19,color:[255,214,158]});}
 return [...result,...directionalPools];}
 // The lake spans two pages; collect the registered near-bank sources even when
 // the source itself is outside the current viewport. Coordinates are world-space.
 function lakeSources(sample,poseFor){const result=[];for(const id of ['a13-12','a14-26','a14-34']){const q=poseFor(id);if(!q)continue;const def=data.objects[id],style=lightStyle(def.key,def.kind);result.push({id,x:camera+q.x+q.w/2,y:q.y+q.h*(def.key==='lamp'?.23:.48),width:q.w,power:controls.intensity(id,sample.minute),color:style.color,reach:id==='a13-12'?235:265});}
 for(const [l,t,w,h,kind] of data.windows[13])result.push({id:'cafe-background-window',x:13*PW+l+w/2,y:t+h/2,width:w,power:scheduledLight(kind,sample.minute),color:[255,214,158],reach:265});return result;}
 return {begin,sprite,emit,clipRoad,carried,composite,pools,directional,lakeSources};
}
