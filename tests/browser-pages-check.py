import argparse, contextlib, functools, http.server, pathlib, threading, urllib.parse, os
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('dist',type=pathlib.Path);P.add_argument('--kind',choices=['pwa','retire'],required=True);P.add_argument('--old-worker',type=pathlib.Path);P.add_argument('--prefix',default='/');P.add_argument('--browser',default=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'));a=P.parse_args(); dist=a.dist.resolve(); prefix=a.prefix; assert prefix.startswith('/') and prefix.endswith('/')
legacy=False
seed_worker="self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(new Request(new URL('index.html',self.registration.scope),{redirect:'follow'})));});"
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  parsed=urllib.parse.urlsplit(self.path); p=parsed.path
  if not p.startswith(prefix):self.send_error(404);return
  rel=p[len(prefix):]
  if rel=='index.html' or rel.endswith('-lab.html'):
   self.send_response(308);self.send_header('Location',prefix+(rel[:-5] if rel!='index.html' else '')+('?' + parsed.query if parsed.query else ''));self.end_headers();return
  if rel=='':
   # Lightweight HTML fixture; actual worker, manifest and static assets are served unchanged.
   script='<script>navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).catch(console.error)</script>' if a.kind=='pwa' or legacy else ('<script defer src="./assets/legacy-sw-cleanup.js"></script>' if (dist/'assets/legacy-sw-cleanup.js').exists() else '<script defer src="./legacy-sw-cleanup.js"></script>')
   self.output(('<!doctype html><title>Regression fixture</title><h1>OK</h1>'+script).encode(),'text/html');return
  if rel=='sw.js' and legacy:
   self.output(a.old_worker.read_bytes() if a.old_worker else seed_worker.encode(),'text/javascript');return
  if rel.endswith('-lab') and (dist/(rel+'.html')).exists():rel+='.html'
  self.path='/'+rel;super().do_GET()
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def output(self,b,m):self.send_response(200);self.send_header('Content-Type',m);self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(dist)));threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}{prefix}'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=a.browser,args=['--no-sandbox']);context=browser.new_context();page=context.new_page()
 def controlled():page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=30000)
 def good(query='?quality=standard'):
  r=page.goto(url+query,wait_until='domcontentloaded');assert r and r.status==200;assert page.locator('h1').inner_text()=='OK'
 if a.old_worker or a.kind=='retire':
  legacy=True;good('');controlled()
  try:good();raise AssertionError('legacy redirect failure did not reproduce')
  except Exception as e:
   if 'ERR_FAILED' not in str(e):raise
   print('PASS: original/legacy worker reproduces ERR_FAILED')
  legacy=False
  # Chromium's forced reload bypasses the old controller. CDP provides the same bypass as DevTools.
  cdp=context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setBypassServiceWorker',{'bypass':True});good('')
  if a.kind=='pwa':
   page.evaluate('''async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();if(r.waiting){r.waiting.postMessage({type:'SKIP_WAITING'});return;}const w=r.installing;if(w){await new Promise((ok,bad)=>{const f=()=>{if(w.state==='installed'){w.postMessage({type:'SKIP_WAITING'});ok()}else if(w.state==='activated')ok();else if(w.state==='redundant')bad(Error('update redundant'))};w.addEventListener('statechange',f);f()})}}''')
   # Existing client must close for the standard waiting-worker lifecycle if needed.
   page.close();page=context.new_page();cdp=None
  else:
   page.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>!r)',timeout=30000)
   page.close();page=context.new_page();cdp=None
  good(); print('PASS: existing registration migrated')
 else:good('');controlled()
 for q in ['?quality=standard','?quality=mobile','?safe=1','']:
  good(q)
 page.close();page=context.new_page();good();print('PASS: repeated navigation, query parameters, closed/reopened tab')
 if a.kind=='pwa':
  controlled(); context.set_offline(True);good('?quality=standard');context.set_offline(False);print('PASS: offline navigation after install')
 else:
  assert page.evaluate('navigator.serviceWorker.getRegistration().then(r=>!r)');print('PASS: no fresh registration')
 browser.close()
server.shutdown()
