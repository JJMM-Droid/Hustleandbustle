export function drawLake(ctx, data, cameraX, view, t, objects, position, states, sprite) {
 const d=data.a6;if(!d||cameraX+view<d.lakeOrigin||cameraX>d.lakeOrigin+1536)return;
 const ox=d.lakeOrigin-cameraX;
 ctx.save();ctx.translate(ox,0);const path=new Path2D(d.lakePath);ctx.clip(path);
 const land=new Path2D();land.rect(0,0,1536,1024);land.moveTo(1098,604);land.lineTo(1273,551);land.lineTo(1519,600);land.lineTo(1519,795);land.lineTo(1098,795);land.closePath();ctx.clip(land,'evenodd');
 const calm=states.get('a14-25')===true;const speed=calm?0:t;
 // Fixed world-coordinate water bands, continuous at the page seam. Fine wavelets never replace the lake base.
 for(let i=0;i<76;i++){
  const xx=595+((i*73.37+speed*(2+i%4))%950),yy=472+(i*37.13)%242;
  const len=9+(i%7)*5,phase=Math.sin(speed*1.25+i*.63),depth=(yy-470)/244;
  ctx.lineWidth=.55+depth*.6;ctx.strokeStyle=`rgba(224,239,227,${calm?.09:.10+phase*.055+depth*.025})`;ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+len*.5,yy+phase*(.7+depth),xx+len,yy);ctx.stroke();
  if(i%4===0){ctx.strokeStyle='rgba(64,111,118,.10)';ctx.beginPath();ctx.moveTo(xx+5,yy+2);ctx.lineTo(xx+len*.7,yy+2);ctx.stroke();}
 }
 ctx.translate(-ox,0);
 for(const o of objects){if(o.page<12||o.action!=='swim')continue;const q=position(o),base=q.y+q.h-1;
  // Same animation pose for bird and reflection, reflected about the contact line; clipped to the common lake.
  ctx.save();ctx.globalAlpha=.16;ctx.translate(0,base*1.42);ctx.scale(1,-.42);sprite(o,q);ctx.restore();
  ctx.strokeStyle='rgba(218,235,224,.35)';ctx.lineWidth=.85;ctx.beginPath();ctx.ellipse(q.x+q.w*.5,base,q.w*.31,2.2,0,0,Math.PI*2);ctx.stroke();
  if(calm||!q.moving)continue;
  const tail=q.x+q.w*(q.dir===1?.13:.87),dir=q.dir;
  for(let j=0;j<3;j++){const r=(speed*7+j*8)%24+4;ctx.strokeStyle=`rgba(216,231,223,${.23-j*.05})`;ctx.beginPath();ctx.moveTo(tail-dir*r,base+2+j*2);ctx.quadraticCurveTo(tail-dir*(r+10),base+4+j*3,tail-dir*(r+19),base+1+j*3);ctx.stroke();}
 }
 ctx.restore();
}
