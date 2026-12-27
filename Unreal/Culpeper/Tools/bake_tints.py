"""Precompute linear base-color modulation for USD readers that skip texture scale."""
from pathlib import Path
from pxr import Usd, Sdf, Gf
from PIL import Image
import json
home=Path(__file__).resolve().parents[1]
folder=home/'SourceArt'
import sys
s=Usd.Stage.Open(str(folder/('Cast.usdc' if '--crowd' in sys.argv else 'BarShot.usdc')))
materials=json.loads((home/'Saved/capture.json').read_text())['materials']
seen={}
for p in s.Traverse():
    if p.GetName()!='map' or not p.GetParent().GetName().startswith('Finish'):continue
    i=int(p.GetParent().GetName()[6:])
    m=materials[i]
    tint=m['color']
    if min(tint)>.98:continue
    key=(m['map'],*tint)
    if key not in seen:
        name=f"Textures/Finish{i}.png"
        tex=Image.open(folder/'Textures'/(m['map']+'.png')).convert('RGBA')
        tex.thumbnail((1024,1024))
        def channel(v,c):
            x=v/255
            y=c*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)
            return min(255,round(255*(12.92*y if y<=.0031308 else 1.055*y**(1/2.4)-.055)))
        lut=[channel(v,c) for c in tint for v in range(256)]+list(range(256))
        tex.point(lut).save(folder/name,compress_level=1)
        seen[key]=name
    p.GetAttribute('inputs:file').Set(Sdf.AssetPath('./'+seen[key]))
    p.GetAttribute('inputs:scale').Set(Gf.Vec4f(1,1,1,m['alpha']))
print(len(seen))
s.GetRootLayer().Save()
for i in (62,63,64,70,71,72):
    attr=s.GetAttributeAtPath(f'/Culpeper/Looks/Finish{i}/Surface.inputs:emissiveColor')
    if attr:
        attr.Set(Gf.Vec3f(*materials[i]['emission'])*0.16)
s.GetRootLayer().Save()
