from playwright.sync_api import sync_playwright
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  for compact in [False,True]:
   w,h=(390,844) if compact else (1440,850)
   t=b.new_page(viewport={'width':w,'height':h},has_touch=compact,is_mobile=compact,device_scale_factor=2 if compact else 1)
   errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
   t.goto(f'http://127.0.0.1:{server.server_port}/')
   t.wait_for_function('window.autumnResources&&!document.getElementById("boot")',timeout=30000)
   result=t.evaluate('''()=>{const a=autumntown;document.querySelector('#auPause').click();a.dayNight.seekMinute(1080);const s=a.snapshot();for(let i=0;i<14;i++){a.go(i);a.loop.step(2);if(a.dayNight.sample().label!=='18:00')throw Error('Time changed across scene');}a.story.setRate(12);a.story.tick(10);if(a.dayNight.sample().label!=='18:00')throw Error('Story clock interfered');a.dayNight.seekMinute(0);a.restore(s);if(a.dayNight.sample().label!=='18:00')throw Error('restore');const old={...s};delete old.worldClock;a.restore(old);if(a.dayNight.sample().label!=='08:00')throw Error('legacy restore');a.dayNight.seekMinute(1439);document.querySelector('#auPause').click();return [a.entries.length,a.stats().errors,a.stats().backgroundCache]}''')
   assert result==[480,[],14],result
   light_result=t.evaluate('''()=>{const a=autumntown;a.dayNight.seekMinute(1200);const old=a.snapshot(),id='a11-14',windowId='a14-26';const before=a.progress.size,states=JSON.stringify([...a.states]);if(a.lighting.intensity(id)!==1)throw Error('street lamp schedule');a.dayNight.seekMinute(720);if(a.lighting.intensity(id)!==0||a.progress.size!==before||JSON.stringify([...a.states])!==states)throw Error('auto light changed gameplay');a.lighting.setMode(id,'on');a.lighting.setMode(windowId,'off');const saved=a.snapshot();a.lighting.setMode(id,'auto');a.restore(saved);if(a.lighting.mode(id)!=='on'||a.lighting.mode(windowId)!=='off'||JSON.stringify([...a.states])!==states)throw Error('lighting save or mechanical isolation');a.restore(old);a.dayNight.seekMinute(1439);return a.lighting.registered.length}''')
   assert light_result==41,light_result
   mobile_result=t.evaluate('''()=>{const a=autumntown;const old=a.snapshot();try{if(a.lighting.mobileRegistered.length!==28)throw Error('mobile registration');a.dayNight.seekMinute(1200);a.go(0);if(a.lighting.intensity('a01-13')!==1)throw Error('night torch');a.dayNight.seekMinute(720);if(a.lighting.intensity('a01-13')!==0)throw Error('idle day torch');a.activate('a01-13');if(a.lighting.intensity('a01-13')!==1)throw Error('day inspection');a.lighting.setMode('a01-13','off');if(a.lighting.intensity('a01-13')!==0)throw Error('torch override');a.dayNight.seekMinute(1200);a.go(4);if(a.lighting.intensity('a05-04')!==1)throw Error('engine automatic');a.lighting.setMode('a05-04','off');if(a.lighting.intensity('a05-04')!==0)throw Error('engine override');a.go(5);if(a.lighting.intensity('a06-04')!==1)throw Error('coach automatic');a.story.replay();a.go(0);a.lighting.setMode('a04-15','off');if(a.lighting.mode('a02-18')!=='off')throw Error('alias mode');a.lighting.setMode('a04-15','auto');const probe=a.lighting.mobileProbe();if(new Set(probe.map(p=>p.id)).size!==probe.length||probe.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('duplicate or invalid emitter');return a.lighting.mobileRegistered.length;}finally{a.restore(old);}}''')
   assert mobile_result==28,mobile_result
   devices_result=t.evaluate('''()=>{const a=autumntown,old=a.snapshot();const pause=document.querySelector('#auPause');const wasRunning=a.dayNight.sample().running;if(wasRunning)pause.click();try{a.dayNight.seekMinute(390);const expected=390*Math.PI/360;for(const [page,id] of [[0,'a01-27'],[4,'a05-27'],[5,'a06-29'],[6,'a07-22'],[8,'a09-24']]){a.seek(page*768+a.entries.find(o=>o.id===id).x-a.stats().view*.5);a.render();const value=a.timeDevices.clockProbe().find(([k])=>k===id)?.[1];if(!value||Math.abs(value.hourAngle-expected)>1e-6||value.worldMinute!==390)throw Error('clock geometry '+id);const state=a.states.get(id);a.activate(id);if(a.states.get(id)!==state)throw Error('clock toggled '+id);}const id='a02-01';a.seek(768+a.entries.find(o=>o.id===id).x-a.stats().view*.5);a.dayNight.seekMinute(720);if(a.states.get(id))a.activate(id);const get=()=>a.timeDevices.deviceProbe().find(([k])=>k===id)?.[1]?.power;if(get()!==0)throw Error('idle stove');a.activate(id);const day=get();if(!(day>0))throw Error('day stove');a.dayNight.seekMinute(0);if(!(get()>day)||!a.states.get(id))throw Error('night stove');a.activate(id);if(get()!==0)throw Error('stove off');a.dayNight.seekMinute(420);if(a.timeDevices.chime().active)throw Error('seek chime');return [a.timeDevices.clocks.length,a.timeDevices.devices.length];}finally{a.restore(old);if(wasRunning)pause.click();}}''')
   assert devices_result==[5,30],devices_result
   fine_result=t.evaluate('''()=>{const a=autumntown,old=a.snapshot();const pause=document.querySelector('#auPause');const wasRunning=a.dayNight.sample().running;if(wasRunning)pause.click();try{a.go(12);a.dayNight.seekMinute(1200);const get=()=>a.fineLighting.waterProbe();const first=get();if(!first.some(r=>r.id==='moon')||!first.some(r=>r.id==='a14-26'))throw Error('night reflections');a.go(13);a.render();if(JSON.stringify(get())!==JSON.stringify(first))throw Error('cross-page reflection coordinates');a.lighting.setMode('a14-26','off');if(get().some(r=>r.id==='a14-26'))throw Error('disabled reflection');a.dayNight.seekMinute(720);if(get().some(r=>r.id==='moon'||r.id==='sun'))throw Error('day reflection');a.lighting.setMode('a14-26','on');if(!get().some(r=>r.id==='a14-26'))throw Error('manual day reflection');a.dayNight.seekMinute(1080);if(!get().some(r=>r.id==='sun'))throw Error('sunset reflection');a.go(0);if(get().length)throw Error('reflection outside lake');return true;}finally{a.restore(old);if(wasRunning)pause.click();}}''')
   assert fine_result
   # Actual pixel check (pending on a browser with local navigation enabled).
   visual=t.evaluate('''()=>{const a=autumntown;let results=[];const old=a.snapshot();const c=document.querySelector('#auCanvas'),ctx=c.getContext('2d');for(let i=0;i<14;i++){a.go(i);a.dayNight.seekMinute(720);const day=ctx.getImageData(0,0,c.width,c.height).data;let totalDay=0,totalNight=0;a.dayNight.seekMinute(0);const night=ctx.getImageData(0,0,c.width,c.height).data;for(let k=0;k<day.length;k+=128){totalDay+=day[k]+day[k+1]+day[k+2];totalNight+=night[k]+night[k+1]+night[k+2];}results.push(totalNight/totalDay);}a.restore(old);return results}''')
   assert len(visual)==14 and all(.25<v<.85 for v in visual),visual
   t.wait_for_function("autumntown.dayNight.sample().hour<1",timeout=4000)
   t.wait_for_function("document.querySelector('#auClockTime').textContent.startsWith('00:')")
   assert t.locator('#auWorldClock').is_visible()
   before=t.evaluate('autumntown.dayNight.sample().minute');t.wait_for_timeout(1000);after=t.evaluate('autumntown.dayNight.sample().minute');assert 4.5<after-before<9,(before,after)
   t.evaluate("document.querySelector('#auPause').click()")
   before=t.evaluate('autumntown.dayNight.sample().minute');t.wait_for_timeout(400);assert t.evaluate('autumntown.dayNight.sample().minute')==before
   assert not errors,errors
   print('PASS', 'compact' if compact else 'desktop','14 scenes, HUD, independent story time, midnight, saves, real-time rate, pause')
   t.close()
  b.close()
finally:server.shutdown()
