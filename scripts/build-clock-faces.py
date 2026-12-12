"""Extract clean clock faces from exact V8 SVG masters; original folio untouched.
Usage: python scripts/build-clock-faces.py /path/to/standalone_source
"""
import sys,io,json,xml.etree.ElementTree as ET
from pathlib import Path
import cairosvg
from PIL import Image
root=Path(__file__).resolve().parents[1];master=Path(sys.argv[1]);out=root/'site/assets/day-night';atlas=Image.new('RGBA',(384,192));rects={}
for key,source,bounds,xy in [('a2_clock','a2_clock',[50,18,206,174],[0,0]),('v8912_clock','v8912/clock',[5,5,67,67],[160,0]),('v8913_clock','v8913/clock',[5,5,75,75],[224,0]),('v8915_tower_clock','v8915/tower_clock',[7,7,93,93],[296,0])]:
    tree=ET.parse(master/'art-source/autumn'/f'{source}.svg');svg=tree.getroot();children=list(svg);assert children[-1].tag.endswith('ellipse') and all(e.tag.endswith('path') for e in children[-3:-1]);
    for child in children[-3:]:svg.remove(child)
    left,top,right,bottom=bounds; view=[float(x) for x in svg.attrib['viewBox'].split()];im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=round(view[2]*2),output_height=round(view[3]*2)))).convert('RGBA').crop(bounds)
    atlas.paste(im,tuple(xy));rects[key]=[*xy,right-left,bottom-top]
atlas.save(out/'clock-faces.png',optimize=True)
(root/'site/code/autumn/clock-face-data.js').write_text('export const clockFaceData='+json.dumps({'size':list(atlas.size),'rects':rects},separators=(',',':'))+';\n')
