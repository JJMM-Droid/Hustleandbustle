import {folio} from '../folio.js';
import {assets} from '../asset-manifest.js';

async function decode(blob){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob)}catch{}
 }
 const img=new Image(),url=URL.createObjectURL(blob);
 try{img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}

export async function loadFolio(progress){
 const start=performance.now();
 const compact=navigator.connection?.saveData||navigator.deviceMemory<=4||
   (matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<600);
 const {files,rects,roads}=folio;
 const keys=Object.keys(files).filter(k=>(compact?'sm':'ha').includes(k[0]));
 const total=keys.reduce((n,k)=>n+files[k][1],0);
 const loaded=new Map(),images=new Map();
 let cursor=0,decodedBytes=0;
 function report(k,size){
  loaded.set(k,size);
  let bytes=0;for(const n of loaded.values())bytes+=n;
  progress(2+96*bytes/total);
 }
 async function read(k){
  const [name,size,w,h]=files[k];
  for(let attempt=0;attempt<3;attempt++){
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),45000);
   try{
    const res=await fetch(new URL('../../assets/folio/'+name,import.meta.url),{
     signal:controller.signal,cache:attempt?'reload':'default'
    });
    if(!res.ok)throw Error(name+' '+res.status);
    const parts=[];
    if(res.body?.getReader){
     const reader=res.body.getReader();let bytes=0;
     for(;;){
      const {done,value}=await reader.read();if(done)break;
      parts.push(value);bytes+=value.length;report(k,Math.min(size,bytes)*.87);
     }
    }else parts.push(await res.arrayBuffer());
    const im=await decode(new Blob(parts,{type:'image/webp'}));
    if(im.width!==w||im.height!==h)throw Error('Size mismatch: '+name);
    images.set(k,im);decodedBytes+=w*h*4;report(k,size);return;
   }catch(err){
    if(attempt===2)throw err;
    await new Promise(r=>setTimeout(r,300*(attempt+1)));
   }finally{clearTimeout(timeout)}
  }
 }
 await Promise.all(Array.from({length:compact?4:6},async()=>{
  while(cursor<keys.length)await read(keys[cursor++]);
 }));
 const sprites=new Map(),cache=new Map(),backgrounds=new Map();
 for(const [key,[id,x,y,w,h,l,t,sx,sy,width,height]] of Object.entries(rects)){
  const im=images.get(compact?id.replace('a','m'):id);
  const rx=im.width/files[id][2],ry=im.height/files[id][3];
  const item={im,x:x*rx,y:y*ry,w:w*rx,h:h*ry,l:l*rx,t:t*ry,sx:sx*rx,sy:sy*ry,width,height};
  if(assets[key])cache.set(key,{...assets[key],im:item});
  else sprites.set(key,item);
 }
 const clips=[];
 roads.forEach((rectangles,i)=>{
  const tile=images.get((compact?'s':'h')+i),path=new Path2D();
  const mask=new Uint8Array(768*330).fill(255);
  for(const [x,y,w,h] of rectangles){
   path.rect(x,y,w,h);
   for(let j=y;j<y+h;j++)mask.fill(0,j*768+x,j*768+x+w);
  }
  clips.push(path);backgrounds.set(i,{im:tile,width:tile.width,height:tile.height,roadAlpha:mask});
 });
 const preloadMs=performance.now()-start;
 return {compact,cache,sprites,backgrounds,clips,decodedBytes,
  stats:()=>({compact,loaded:images.size,expected:keys.length,downloadBytes:total,decodedBytes,preloadMs})};
}

// Restore the original logical frame coordinates after transparent margins were trimmed.
export function blit(ctx,a,sx,sy,sw,sh,dx,dy,dw,dh){
 if(!a)return;
 const u=sx*a.sx-a.l,v=sy*a.sy-a.t,w=sw*a.sx,h=sh*a.sy;
 const l=Math.max(0,u),t=Math.max(0,v),r=Math.min(a.w,u+w),b=Math.min(a.h,v+h);
 if(r<=l||b<=t)return;
 ctx.drawImage(a.im,a.x+l,a.y+t,r-l,b-t,dx+(l-u)*dw/w,dy+(t-v)*dh/h,(r-l)*dw/w,(b-t)*dh/h);
}
