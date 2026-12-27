from pxr import Usd, UsdSkel as K, UsdGeom as G, UsdShade as S, UsdLux as L
import numpy as np, sys,json
from pathlib import Path
home=Path(sys.argv[1])
s=Usd.Stage.Open(str(home/'SourceArt/Culpeper.usdc'))
assert s.GetEndTimeCode()==1224 and s.GetTimeCodesPerSecond()==30
cam=G.Camera.Get(s,'/Culpeper/WalkCamera')
assert len(cam.GetFocalLengthAttr().GetTimeSamples())==1225
meshcount=triangles=lamps=rigs=moving=0
textures=set()
for p in s.Traverse():
 if p.IsA(G.Mesh):
  meshcount+=1
  m=G.Mesh(p)
  v=np.asarray(m.GetPointsAttr().Get());ii=np.asarray(m.GetFaceVertexIndicesAttr().Get())
  assert np.isfinite(v).all() and ii.min()>=0 and ii.max()<len(v)
  assert S.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
  triangles+=len(ii)//3
 if p.IsA(S.Shader) and p.HasAttribute('inputs:file'):
  a=p.GetAttribute('inputs:file').Get()
  assert a.resolvedPath,a.path
  textures.add(a.resolvedPath)
 if p.IsA(L.SphereLight):lamps+=1
 if not p.IsA(K.Root):continue
 rigs+=1
 cache=K.Cache();cache.Populate(K.Root(p),Usd.PrimDefaultPredicate)
 sk=cache.GetSkelQuery(K.Skeleton.Get(s,str(p.GetPath())+'/Skeleton'))
 assert sk.GetAnimQuery()
 transforms=[sk.ComputeSkinningTransforms(t) for t in (0,497,1224)]
 if not np.allclose(transforms[0],transforms[1]):moving+=1
 for obj in p.GetChildren():
  if not obj.IsA(G.Mesh):continue
  q=cache.GetSkinningQuery(obj);assert q
  for t,tr in zip((0,497,1224),transforms):
   points=G.Mesh(obj).GetPointsAttr().Get()
   assert q.ComputeSkinnedPoints(tr,points,t)
   arr=np.asarray(points)
   assert np.isfinite(arr).all() and np.abs(arr).max()<20,(obj,arr.min(0),arr.max(0))
report=dict(meshes=meshcount,triangles=triangles,lights=lamps,rigs=rigs,moving=moving,textures=len(textures),camera_frames=1225)
print(report)
(home/'Saved/stage-check.json').write_text(json.dumps(report,indent=2))
