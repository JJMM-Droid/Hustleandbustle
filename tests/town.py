from playwright.sync_api import sync_playwright
import os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for compact in [True,False]:
  w,h=(390,844) if compact else (1440,850)
  t=b.new_page(viewport={'width':w,'height':h},has_touch=compact,is_mobile=compact,device_scale_factor=2 if compact else 1)
  errors=[];req=[];bad=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('request',lambda r:req.append(r.url))
  def offline(r):
   bad.append(r.request.url);r.abort()
  t.route('**/folio/*0-*.webp',offline)
  t.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
  t.wait_for_function("Number(document.getElementById('meter').getAttribute('aria-valuenow'))>32")
  t.wait_for_selector('#retry',timeout=8000)
  assert len(bad)>=3
  t.unroute('**/folio/*0-*.webp');t.click('#retry')
  t.wait_for_function('window.autumnResources&&!document.getElementById("boot")')
  n=len(req)
  if compact:
   client=t.context.new_cdp_session(t)
   for k in range(5):
    for x in range(345,35,-15):
     client.send('Input.dispatchTouchEvent',dict(type='touchStart' if x==345 else 'touchMove',touchPoints=[dict(x=x,y=322)]))
    client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
   t.wait_for_timeout(120)
   pos=t.evaluate('autumntown.stats().x');print('touch moved',pos);assert pos>1000
   t.set_viewport_size({'width':844,'height':390});t.wait_for_timeout(300)
   assert t.evaluate('autumntown.stats().view')>2000
  result=t.evaluate("""()=>{const a=autumntown; a.loop.stop();let saved=a.snapshot();for(let o of a.entries)a.activate(o.id,false,false);
   for(let i=0;i<14;i++){a.go(i);a.loop.step(2)}
   a.restore(saved);
   for(let i=0;i<60;i++){a.story.tick(4);a.seek((i%14)*768);a.loop.step(1)}
   return [a.entries.length,a.stats().errors,a.stats().backgroundCache]}""")
  print(result,errors[:3],len(req)-n)
  assert result==[480,[],14]
  assert not errors and len(req)==n
  t.close()
server.shutdown()
