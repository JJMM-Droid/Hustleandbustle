"""Optional real-browser pixel/screenshot acceptance, not a simulation.
Run npm run build then python tests/day-night-visual.py on a permitted local host.
Requires Playwright and a local Chromium; set CHROMIUM_PATH if necessary.
"""
import os,json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
out=Path('qa-visual');out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  args={'args':['--no-sandbox']}
  if os.getenv('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
  elif Path('/usr/bin/chromium').exists():args['executable_path']='/usr/bin/chromium'
  browser=p.chromium.launch(**args)
  for name,w,h in [('desktop',1440,850),('compact',390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h},has_touch=name=='compact',is_mobile=name=='compact',device_scale_factor=2 if name=='compact' else 1)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('window.autumnResources&&!document.getElementById("boot")',timeout=60000)
   page.evaluate('''()=>{const a=autumntown;if(a.dayNight.sample().running)document.querySelector('#auPause').click();if(a.stats().view!==768)document.querySelector('#auMode').click();}''')
   folder=out/name;folder.mkdir(exist_ok=True);records=[]
   for scene in range(14):
    for hour in [0,5,6,8,12,16,18,21]:
     stats=page.evaluate('''([scene,hour])=>{const a=autumntown;a.go(scene);a.dayNight.seekMinute(hour*60);a.render();const c=document.querySelector('#auCanvas'),ctx=c.getContext('2d');const p=ctx.getImageData(0,0,c.width,c.height).data;let n=0,sum=0;for(let i=0;i<p.length;i+=128){sum+=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];n++;}return {meanLuma:sum/n,errors:a.stats().errors,view:a.stats().view,minute:a.dayNight.sample().minute};}''',[scene,hour])
     assert not stats['errors'] and stats['minute']==hour*60 and stats['view']==768,stats
     page.locator('#auCanvas').screenshot(path=str(folder/f'{scene+1:02d}-{hour:02d}00.png'));records.append({'scene':scene+1,'hour':hour,**stats})
   assert not errors,errors
   (folder/'pixel-statistics.json').write_text(json.dumps(records,indent=2));print('PASS',name,len(records),'actual browser captures; inspect visual quality manually')
   page.close()
  browser.close()
finally:server.shutdown()
