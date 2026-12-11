(async()=>{
  if(!window.isSecureContext || !navigator.serviceWorker)return;
  const scope=new URL('../',document.currentScript.src).href;
  const button=document.getElementById('update');
  try{
    const reg=await navigator.serviceWorker.register(new URL('sw.js',scope),{scope,updateViaCache:'none'});
    const show=()=>{if(button)button.hidden=!reg.waiting;};
    const watch=()=>{show();reg.installing?.addEventListener('statechange',show);};
    reg.addEventListener('updatefound',watch);watch();
    if(button)button.onclick=()=>{if(reg.waiting&&confirm('应用更新将重新加载当前页面，请先保存进度。')){navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});reg.waiting.postMessage('SKIP_WAITING');}};
  }catch(e){console.warn('离线引擎不可用，继续在线访问',e);}
})();
