import {setupAutumn} from './autumn/runtime.js';
import {loadFolio} from './runtime/folio-loader.js';
import {createEvents} from './engine/core/events.js';
const $=id=>document.getElementById(id);
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export async function start(){
 const app={events:createEvents(),loop:{running:false},stop(){},start(){}};
 let last=-1;
 function progress(n){
  const p=Math.floor(n);
  if(p<=last||!$("retry").hidden)return;
  last=p;
  $('meter').setAttribute('aria-valuenow',p);
  $('ink').style.width=$('percent').textContent=p+'%';
  $('phase').textContent=p<40?'正在铺开小镇长卷':p<90?'小镇居民陆续到来':p<100?'正在翻开第一页':'左右拖动，轻点探索';
 }
 const resources=await loadFolio(progress);
 const town=setupAutumn(app,resources);
 const dialog=$('autumntown');
 dialog.classList.add('waiting');
 town.open();
 window.autumnResources=resources;
 await frame();await frame();
 progress(100);
 await new Promise(r=>setTimeout(r,220));
 dialog.classList.remove('waiting');
 $('boot').style.opacity='0';
 setTimeout(()=>$('boot').remove(),380);
}
