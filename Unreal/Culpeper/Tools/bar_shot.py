from pxr import Usd,UsdGeom as G,Gf
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'SourceArt'
s=Usd.Stage.Open(str(src/'BarPreview.usdc'))
cam=G.Camera.Get(s,'/Culpeper/WalkCamera').GetCamera(150).frustum
count=0
for p in s.GetPrimAtPath('/Culpeper/People').GetChildren():
    bounds=Gf.Range3d()
    for obj in p.GetChildren():
        if not obj.IsA(G.Mesh):continue
        m=G.Mesh(obj)
        ext=G.PointBased.ComputeExtent(m.GetPointsAttr().Get())
        m.GetExtentAttr().Set(ext)
        bounds.UnionWith(Gf.Range3d(*map(Gf.Vec3d,ext)))
    if not cam.Intersects(Gf.BBox3d(bounds)):p.SetActive(False)
    else:count+=1
print(count)
clean=Usd.Stage.Open(s.Flatten())
for p in clean.Traverse():
    for name in p.GetPropertyNames():
        if 'skel:' in name:p.RemoveProperty(name)
clean.GetRootLayer().Export(str(src/'BarShot.usdc'))
