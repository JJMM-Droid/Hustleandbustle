import {drawSoftBeam} from './fine-lighting.js';
// Canonical mobile emitters, never the duplicated story registration entries.
// Parked motor vehicles can be switched on in the detail panel; auto is off.
export const mobileLights=Object.freeze(Object.fromEntries([
 ...['a01-20','a03-04','a04-02','a04-03','a05-03','a06-19','a07-18','a02-37','a03-33','a11-05','a01-17','a01-40','a14-14'].map(id=>[id,{type:'road',kind:'street'}]),
 ...['a02-09','a11-01','a11-02','a11-03','a11-04','a04-04'].map(id=>[id,{type:'parked',kind:'street'}]),
 ...['a05-04','a06-04'].map(id=>[id,{type:'rail',kind:'public'}]),
 ...['a7-leo','a02-39','a02-18','a02-19','a06-17','a06-18'].map(id=>[id,{type:'lantern',kind:'street'}]),
 ['a01-13',{type:'torch',kind:'street'}]
]));
// Foreground cars are independent of the masked distant road. They keep their own lanes and identity across all 14 pages.
export const foregroundTraffic=Object.freeze({'a01-40':{speed:78,dir:1},'a14-14':{speed:78,dir:1}});
export function advanceForeground(g,dir,dt,speed,width,world){const left=-Math.max(width,180)-170,right=world+170,span=right-left;return left+((g-left+dir*dt*speed)%span+span)%span;}
export function autoMobilePower(def,minute,pose,schedule){
 if(def.type==='parked')return 0;
 if(def.type==='torch'&&pose?.on)return 1; // inspection also works in daylight
 if(def.type==='road'&&(pose?.on||pose?.done))return 0; // explicit stop/terminal, not a temporary traffic wait
 return schedule(def.kind,minute);
}
// Local positions relative to the stable cropped body. Legacy assets expose exact anchors
// in asset-manifest.js; newer bodies use their SVG headlamp centers or reviewed bounds.
const roadAnchors={
 v896_tractor:[[.950,.400],[.035,.52]],v896_truck:[[.941,.609],[.024,.69]],v896_sweeper:[[.894,.50],[.023,.66]],
 v8917_car_sage:[[.944,.512],[.056,.520]],v8917_car_rust:[[.944,.512],[.056,.520]],v8921_mall_truck:[[.969,.642],[.023,.710]],v8910_lift_car:[[.939,.559],[.047,.625]]
};
export function vehicleAnchors(key,legacy){return legacy?.mechanical?.front?[legacy.mechanical.front,legacy.mechanical.rear]:roadAnchors[key]??null;}
export function beam(ctx,x,y,tx,ty,width,power){drawSoftBeam(ctx,x,y,tx,ty,width,power);}
function core(ctx,x,y,rx,ry,power,red=false){if(power<=0)return;ctx.save();ctx.globalAlpha=power;ctx.fillStyle=red?'#ef8065':'#fff0bb';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.restore();}
export function drawVehicleEmission(ctx,key,legacy,dx,dy,w,h,power,drawBeam=beam){
 if(power<=0)return;
 if(key==='v8912_coach'){
  // Six window apertures from the actual coach SVG; preserve center mullions and frame.
  const xx=u=>dx+(u*2-3)/378*w,yy=v=>dy+(v*2-19)/130*h;
  ctx.save();ctx.globalAlpha=power*.88;ctx.fillStyle='#f9dca1';
  for(const x of [21,47,73,99,125])for(const [a,b] of [[x+1,x+10],[x+12,x+21]])ctx.fillRect(xx(a),yy(25),xx(b)-xx(a),yy(38)-yy(25));
  ctx.fillRect(xx(160),yy(26),xx(169)-xx(160),yy(37)-yy(26));ctx.restore();return;
 }
 if(key==='v8912_engine'){
  const x=dx+(326-3)/338*w,y=dy+(84-21)/130*h,r=10/130*h;
  drawBeam(ctx,x,y,x+w*.55,y+h*.12,h*.18,power);core(ctx,x,y,r*.78,r*.78,power);return;
 }
 const a=vehicleAnchors(key,legacy);if(!a)return;
 const [[fx,fy],[rx,ry]]=a,x=dx+fx*w,y=dy+fy*h,r=Math.max(.65,Math.min(w*.04,h*.075));
 drawBeam(ctx,x,y,x+Math.min(160,w*1.03),y+h*.20,h*.33,power);core(ctx,x,y,r*1.05,r*.9,power);
 core(ctx,dx+rx*w,dy+ry*h,r*.48,r*.68,power,true);
}
export function drawTorchEmission(ctx,x,y,tx,ty,power,scale,drawBeam=beam){
 drawBeam(ctx,x,y,tx,ty,Math.max(5,Math.min(13,Math.hypot(tx-x,ty-y)*.22)),power);
 core(ctx,x,y,Math.max(.7,2*scale),Math.max(.9,3*scale),power);
}
