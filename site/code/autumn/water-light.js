// The original shared lake path is defined in autumnData.a6; coordinates below
// sample its two cubic shorelines for conservative, camera-independent projection.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const cubic=(a,b,c,d,t)=>((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d);
const curves=[[[620,488],[677,447],[737,459],[768,466]],[[768,466],[864,484],[935,451],[1042,462]],[[1042,462],[1210,472],[1387,437],[1536,489]],[[1536,557],[1390,542],[1230,554],[1133,574]],[[1133,574],[1056,603],[1006,670],[903,696]],[[903,696],[848,712],[809,718],[768,714]],[[768,714],[699,714],[650,682],[633,646]],[[633,646],[612,606],[572,550],[620,488]]];
const shores=curves.flatMap((pts,i)=>Array.from({length:33},(_,j)=>({x:cubic(...pts.map(p=>p[0]),j/32),y:cubic(...pts.map(p=>p[1]),j/32),side:i<3?'far':'near'})));
export function nearestShore(x,y){let nearest=null,d=Infinity;for(const p of shores){const n=Math.hypot(p.x-x,p.y-y);if(n<d){d=n;nearest=p;}}return {...nearest,distance:d};}
export function clipLake(ctx,d){ctx.clip(new Path2D(d.lakePath));const land=new Path2D();land.rect(0,0,1536,1024);land.moveTo(1098,604);land.lineTo(1273,551);land.lineTo(1519,600);land.lineTo(1519,795);land.lineTo(1098,795);land.closePath();ctx.clip(land,'evenodd');}
// Near-bank sources reflect inward (up-screen); far-bank sources reflect down.
// The cutoff is smooth, with much shorter range for a small lantern than the café façade.
export function shoreReflection(source,origin){
 const x=source.x-origin,y=source.y;if(!(source.power>0))return null;
 const p=nearestShore(x,y),reach=source.reach??155;if(p.distance>=reach)return null;
 const distance=Math.max(0,1-p.distance/reach),power=source.power*distance*distance;
 if(power<.0001)return null;
 const dy=p.side==='far'?1:-1,dx=clamp((p.x-x)/Math.max(1,p.distance),-.9,.9)*.42;
 return {id:source.id,x:p.x,y:p.y,dx,dy,length:clamp(28+source.width*.35,30,85),width:clamp(source.width*.23,5,26),power:power*.88,color:source.color??[255,211,142]};
}
export function waterReflections(sample,env,sources,origin){
 const result=[];
 // World-stable painterly highlights use the same solar/lunar phase as the sky.
 // This is a local water-plane approximation, not a mirror of the screen-space sky.
 if(env.moon>0){const a=sample.hour*Math.PI/12;result.push({id:'moon',x:1000+145*Math.sin(a),y:465,dx:-.2,dy:1,length:225,width:19,power:env.moon*.76,color:[205,224,245]});}
 if(env.sun>0){const u=clamp((sample.hour-5.5)/13);result.push({id:'sun',x:675+720*u,y:468,dx:u<.5?.12:-.12,dy:1,length:155,width:24,power:env.sun*.85,color:[255,195,124]});}
 for(const s of sources){const r=shoreReflection(s,origin);if(r)result.push(r);}return result;
}
export function reflectionStrokes(ref,time,calm=false,compact=false){
 const rows=[],n=Math.max(5,Math.ceil(ref.length/(compact?7:4.5))),t=calm?0:time;
 for(let i=0;i<n;i++){const u=(i+.5+.24*Math.sin(i*2.41))/n,phase=t*1.45+i*1.73+ref.x*.017,wave=Math.sin(phase),spread=ref.width*(.45+u*1.2),x=ref.x+ref.dx*ref.length*u+wave*spread*.52*(calm?.3:1),y=ref.y+ref.dy*ref.length*u;
  const width=spread*(.28+.66*(.5+.5*Math.sin(i*3.11+t*.7))),opacity=ref.power*(1-u)**1.45*(.6+.4*(.5+.5*wave));
  rows.push({x,y,width,opacity,bend:wave*(calm?.25:1.35),lineWidth:compact?1.4:1.05+u*.8});
 }return rows;
}
export function drawWaterLight(ctx,sample,env,sources,origin,time,calm,compact=false){
 const refs=waterReflections(sample,env,sources,origin);ctx.save();ctx.globalCompositeOperation='screen';
 for(const r of refs)for(const s of reflectionStrokes(r,time,calm,compact)){ctx.strokeStyle=`rgba(${r.color.join(',')},${s.opacity})`;ctx.lineWidth=s.lineWidth;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x-s.width,s.y);ctx.quadraticCurveTo(s.x,s.y+s.bend,s.x+s.width,s.y);ctx.stroke();}
 ctx.restore();return refs;
}
