"""Build a sky alpha atlas from V8 art-source PNG transparency and V9 baked tiles.
Usage: python scripts/build-sky-masks.py /path/to/standalone_source
Requires Pillow and NumPy. The runtime does not require Python or source assets.
"""
import sys, json
from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parents[1]; master=Path(sys.argv[1]); W,H=768,330
names=['v897/house','v898/kitchen','v899/farm','v8910/garage','v8912/station_corrected','v8914/market_bridge_clean','v8914/church_bridge_clean','v8914/culture_center','v8916/festival_square_transition','v8917/street_proportion_fix','v8917/parking_mall','v8918/fashion_mall','v8919/park_terrain','v8920/cafe_scene']
folio=json.loads((root/'site/code/folio.js').read_text().split('=',1)[1].rstrip().rstrip(';'))
# A sky pixel must be above the original first hill, match the baked sky gradient,
# and not be covered by a source-art object. Color confidence excludes the global bridge/road.
ys=np.arange(H)[:,None]; grad=np.array([145,183,192])[None,None,:]+ys[:,:,None]/350*np.array([84,34,-11])[None,None,:]
atlas=Image.new('RGBA',(4*W,4*H)); coverage=[]
for i,name in enumerate(names):
 src=Image.open(master/'assets/autumn'/f'{name}.png').convert('RGBA').resize((W,1024),Image.Resampling.LANCZOS)
 a=np.asarray(src)[:H,:,3]/255
 tile=Image.open(root/'site/assets/folio'/folio['files'][f's{i}'][0]).convert('RGB')
 pix=np.asarray(tile)[:H].astype(float); dist=np.max(np.abs(pix-grad),axis=2)
 gx=np.arange(W)+i*W; hill=225+37*np.sin(gx/630)+19*np.cos(gx/211)
 horizon=np.clip(hill[None,:]-ys,0,1)
 confidence=np.clip((19-dist)/11,0,1)
 mask=np.round(255*(1-a)*confidence*horizon).astype('uint8')
 im=Image.new('RGBA',(W,H),(255,255,255,0));im.putalpha(Image.fromarray(mask));atlas.paste(im,(i%4*W,i//4*H))
 coverage.append(round(float(mask.mean()/255),3))
 assert mask[:5].mean()>200 and mask[-1].max()==0,(i,coverage[-1])
out=root/'site/assets/day-night/sky-mask.png';atlas.save(out,optimize=True)
small=atlas.resize((2*W,2*H),Image.Resampling.LANCZOS)
small.save(out.with_name('sky-mask-compact.png'),optimize=True)
print(out, out.stat().st_size,'bytes; compact:',out.with_name('sky-mask-compact.png').stat().st_size,'bytes; per-page sky coverage:',coverage)
