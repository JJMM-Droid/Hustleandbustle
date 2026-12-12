"""Build cropped emissive atlas using actual V8 sprites and V9 baked backgrounds.
Usage: python scripts/build-static-lights.py /path/to/standalone_source
Only curated window apertures and luminous sprite pixels are extracted; original art is untouched.
"""
import json,sys,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]; master=Path(sys.argv[1]);out=root/'site/assets/day-night'
source_script='''import {autumnData as d} from './site/code/autumn/data.js';import {assets} from './site/code/asset-manifest.js';import fs from 'node:fs';const rows=fs.readFileSync('docs/light-audit-candidates.csv','utf8').split('\\n');const out=[];for(const o of d.pages.flatMap((p,i)=>p.objects.map(o=>({...o,page:i})))){if(o.action!=='glow'&&!['a01-29','a01-35','a02-35','a03-32','a07-24','a07-25','a14-26','a14-11'].includes(o.id))continue;const row=rows.find(s=>s.includes('"'+o.id+'"')).split('"').filter((s,i)=>i%2===1);const key=row[4];out.push({...o,actualKey:key,def:d.newAssets[key]||assets[key],legacy:!d.newAssets[key]});}console.log(JSON.stringify(out));'''
objects=json.loads(subprocess.check_output(['node','--input-type=module','-e',source_script],cwd=root))
keys={o['actualKey']:o for o in objects}; items=[]; sprites={}; windows=[[] for _ in range(14)];fixtures=[[] for _ in range(14)]
def add(im):
 # Keep exact logical rectangle, even for an irregular alpha silhouette.
 assert im.getchannel('A').getbbox(), 'empty emitter'
 i=len(items);items.append(im);return i

def clamp(x):return np.clip(x,0,1)
def mask_sprite(im,key):
 a=np.array(im).astype(float);r,g,b,alpha=a.transpose(2,0,1);h,w=r.shape;Y,X=np.mgrid[:h,:w];X=X/max(1,w-1);Y=Y/max(1,h-1)
 # Different apertures preserve bases, stems, outlines and window hardware.
 bright=clamp((np.minimum(r,g)-125)/65); warm=clamp((r-b+2)/46)
 lum=bright*(.45+.55*warm)
 if key in ['res_44','lamp']:lum*= (Y<.49)
 elif key=='res_04':lum*= (Y>.25)&(Y<.86)&(X>.2)&(X<.82)
 elif key=='street_lamp':lum*= (Y<.28)&(X>.55)
 elif key=='v896_lantern_3':
  # Both paper faces: source alternate illuminates only the left face. Pink paper is also translucent.
  lum=clamp((r-115)/45)*clamp((r-g+35)/40)*(Y>.15)*(Y<.89)
 elif key=='v8920_chestnut_cart':
  # Existing sign and the open service aperture beneath the roof, not the wood body or wheels.
  lum=clamp((r-110)/50)*clamp((g-80)/55)*(X>.08)*(X<.89)*(Y>.18)*(Y<.49)
 elif 'window' in key:
  lum=clamp((g-r+8)/25)*clamp((g-105)/45)*(X>.08)*(X<.92)*(Y>.11)*(Y<.88)
  if key=='v8920_opening_window':lum=np.maximum(lum,.85*clamp((g-r+12)/24)*clamp((np.minimum(r,g)-80)/50)*(X>.04)*(X<.96)*(Y>.04)*(Y<.96))
 elif 'pumpkin' in key and 'display' not in key:
  lum=clamp((g-158)/40)*clamp((r-195)/35)*clamp((b-70)/65)*(Y>.27)*(Y<.84)
 elif key=='v8914_display':lum*= (Y>.28)&(Y<.65)&(X>.38)&(X<.62)
 elif key=='v896_pumpkin_display':lum=clamp((g-155)/45)*clamp((b-80)/55)*(Y<.60)
 elif key=='a5_lantern_sign':lum*= (Y>.2)&(Y<.8)&(X>.06)&(X<.94)
 elif key in ['v891_penguin','lantern_penguin']:lum*= (Y>.20)&(Y<.90)&(X>.17)&(X<.83)
 elif 'lantern' in key:lum*= (Y>.12)&(Y<.91)
 # Broad coloured paper keeps its original hue; warm light does not bleach it white.
 color=np.stack([np.minimum(255,r*.52+132),np.minimum(245,g*.65+94),np.minimum(216,b*.8+44)],2)
 if key=='v896_lantern_3':
  color=np.stack([np.minimum(255,r*.38+166),np.minimum(240,g*.65+110),np.minimum(210,b*.58+91)],2)
  lum=np.maximum(lum,clamp((r-120)/55)*clamp((g-90)/50)*(Y>.15)*(Y<.89))
 if 'window' in key:color=np.stack([np.minimum(255,r*.25+192),np.minimum(240,g*.43+119),np.minimum(200,b*.40+78)],2)
 result=np.dstack([color,alpha*lum*.94]).clip(0,255).astype('uint8')
 return Image.fromarray(result,'RGBA')
for key,o in keys.items():
 d=o['def'];variants=[]
 for on in [False,True]:
  im=Image.open(master/(d.get('alternate',d['file']) if on else d['file'])).convert('RGBA')
  if o['legacy']:
   x,y,w,h=d.get('contentBounds',[0,0,d['w'],d['h']]);x+=d['w']*int(on and d['frames']>1);im=im.crop((x,y,x+w,y+h))
  else:im=im.crop(d['bounds'])
  m=mask_sprite(im,key)
  if not m.getchannel('A').getbbox():raise ValueError(key)
  m=m.resize((max(1,(m.width+1)//2),max(1,(m.height+1)//2)),Image.Resampling.LANCZOS)
  variants.append(variants[0] if on and m.tobytes()==items[variants[0]].tobytes() else add(m))
 sprites[key]=variants
# Window apertures selected from source SVG rectangles with explicit glass fills.
names=['v897/house','v898/kitchen','v899/farm','v8910/garage','v8912/station_corrected','v8914/market_bridge_clean','v8914/church_bridge_clean','v8914/culture_center','v8916/festival_square_transition','v8917/street_proportion_fix','v8917/parking_mall','v8918/fashion_mall','v8919/park_terrain','v8920/cafe_building']
colors={'#a8c1b9','#a9c2b6','#a8c2b6','#a8c0b4','#5c7773','#9bb4a9','#afc5b7','#b7cbc5','#b0c4b6'}
# Additional curved church windows and large dance studio window, bounded by source drawing.
extra={3:[(491,573,52,65)],6:[(42,393,35,78),(235,393,35,78),(124,418,27,37),(124,481,27,37)],7:[(429,455,211,111)]}
# Inspect original dance studio geometry; coordinates above are conservative crop; mask rejects non-glass.
folio=json.loads((root/'site/code/folio.js').read_text().split('=',1)[1].rstrip().rstrip(';'))
for i,name in enumerate(names):
 tree=ET.parse(master/'art-source/autumn'/f'{name}.svg');rects=[]
 for e in tree.iter():
  if e.tag.endswith('}rect') and e.get('fill') in colors:
   q=tuple(round(float(e.get(k,'0'))) for k in ['x','y','width','height'])
   if q[2]>=18 and q[3]>=17:rects.append(q)
 rects+=extra.get(i,[])
 tile=Image.open(root/'site/assets/folio'/folio['files'][f'h{i}'][0]).convert('RGB').resize((768,1024),Image.Resampling.LANCZOS)
 for x,y,w,h in dict.fromkeys(rects):
  if not(0<=x<x+w<=768 and 0<=y<y+h<=1024):continue
  a=np.array(tile.crop((x,y,x+w,y+h))).astype(float);r,g,b=a.transpose(2,0,1)
  # Colour gate excludes brown mullions, curtains and surrounding masonry; retain glass texture.
  strength=clamp((g-r-1)/14)*clamp((b-r+2)/10)*clamp((g-94)/38)
  # The selected storefront panes include reflected landscape in the glass.
  if (i==3 and x>=370) or (i==4 and x<300) or i==13:
   strength=np.maximum(strength,.84*clamp((np.minimum(r,g)-75)/50))
  strength[[0,-1],:]*=.25;strength[:,[0,-1]]*=.25
  if np.count_nonzero(strength>.3)<w*h*.09:continue
  target=np.stack([np.minimum(255,r*.28+190),np.minimum(240,g*.45+112),np.minimum(210,b*.55+68),strength*220],2).astype('uint8')
  idx=add(Image.fromarray(target,'RGBA'))
  kind='home' if i in [0,1,2,8] and y<590 or i==4 and x<300 or i==6 and x>=300 and y<600 else 'public' if i in [4,5,6,7,12] else 'service' if i==10 and x<355 else 'shop'
  if (i==3 and x>=370) or (i==4 and x<300) or i==13:kind='nightshop'
  windows[i].append([x,y,w,h,kind,idx])
 # Identify only documented ceiling lamps and fluorescent strips, not yellow goods or awnings.
 for e in tree.iter():
  f=e.get('fill');tag=e.tag.split('}')[-1]
  if tag=='ellipse' and (i,f) in {(1,'#f3dd9a'),(5,'#f2dfae'),(7,'#f3dfad'),(10,'#e8d9b1')}:
   cx,cy,rx,ry=[float(e.get(k)) for k in ['cx','cy','rx','ry']];x,y=int(cx-rx-1),int(cy-ry-1);w,h=int(2*rx+2),int(2*ry+2)
  elif tag=='rect' and (i,f) in {(3,'#f3e3bc'),(10,'#eee0b6')}:
   x,y,w,h=[int(float(e.get(k))) for k in ['x','y','width','height']]
  else:continue
  if not(0<=x<x+w<=768 and 0<=y<y+h<=1024):continue
  a=np.array(tile.crop((x,y,x+w,y+h))).astype(float);r,g,b=a.transpose(2,0,1);ref=np.array(list(bytes.fromhex(f[1:])))
  # Use the actual visible fixture's pixels; occluded portions remain transparent.
  dist=np.max(np.abs(a-ref),axis=2);strength=clamp((50-dist)/35)*clamp((g-135)/45)
  if strength.max()<.25:continue
  target=np.stack([np.full_like(r,255),np.minimum(245,g*.5+130),np.minimum(218,b*.5+105),strength*240],2).astype('uint8')
  idx=add(Image.fromarray(target,'RGBA'));kind='home' if i==1 else 'service' if i==3 or i==10 and x<350 else 'shop' if i==10 else 'public'
  fixtures[i].append([x,y,w,h,kind,idx])
# Three explicit, small ceiling luminaires requested for the open shop interiors.
# These are new artwork, located just below existing beams, not invented glowing walls.
addedFixtures=[[] for _ in range(14)]
for page,x,y,w,h in [(3,590,555,62,6),(4,159,648,60,6),(13,576,627,60,5)]:
 im=Image.new('RGBA',(w,h));draw=ImageDraw.Draw(im);draw.rounded_rectangle((1,1,w-2,h-2),radius=2,fill=(255,235,183,255));idx=add(im);row=[x,y,w,h,'nightshop',idx];fixtures[page].append(row);addedFixtures[page].append(row)
# Shelf pack with 2px gutters; dimensions multiples of 2 so compact atlas stays aligned.
W=1024;rects=[];x=y=2;row=0
for im in items:
 w,h=im.size;pw=(w+3)//2*2+2;ph=(h+3)//2*2+2
 if x+pw>W:x=2;y+=row;row=0
 rects.append([x,y,w,h]);x+=pw;row=max(row,ph)
H=(y+row+1)//2*2;atlas=Image.new('RGBA',(W,H))
for im,(x,y,w,h) in zip(items,rects):atlas.paste(im,(x,y))
atlas.save(out/'static-emission.png',optimize=True);atlas.resize((W//2,H//2),Image.Resampling.LANCZOS).save(out/'static-emission-compact.png',optimize=True)
registry={}
for o in objects:
 id=o['id'];key=o['actualKey'];name=o['name'];
 kind='home' if id in ['a01-29','a01-35'] else 'street' if key=='street_lamp' or id=='a03-32' else 'shop' if 'window' in key or id in ['a10-29','a14-34','a12-33'] else 'public' if id=='a08-41' else 'festival' if o['page']==11 else 'decor'
 # Windows retain original open/close or curtain mechanics, not driven by illumination.
 if id in ['a14-11','a14-26','a14-34']:kind='nightshop'
 registry[id]={'key':key,'kind':kind,'mechanical':'window' in key or id=='a14-11','radius':1.55 if kind in ['home','street','shop','public','nightshop'] else .95}
result={'size':[W,H],'rects':rects,'sprites':sprites,'windows':windows,'fixtures':fixtures,'addedFixtures':addedFixtures,'objects':registry}
(root/'site/code/autumn/static-light-data.js').write_text('// Generated from V8 original assets and V9 art. Do not edit atlas coordinates by hand.\nexport const staticLightData='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n')
print('Emitters:',len(registry),'sprite types:',len(sprites),'window apertures:',sum(map(len,windows)),[len(z) for z in windows],'background fixtures:',sum(map(len,fixtures)),[len(z) for z in fixtures],'atlas:',W,H)
