"""Validate each actor independently even though multiple guests share a skeleton."""
from pathlib import Path
import numpy as np,json
from pxr import Usd, UsdGeom as G, UsdSkel as K, UsdShade as S
base=Path(__file__).resolve().parents[1]
s=Usd.Stage.Open(str(base/'SourceArt/Live.usda'))
actors=json.loads((base/'Saved/capture.json').read_text())['actors']
count=0
moving=[]
subsets=0
for p in s.Traverse():
    if p.IsA(G.Subset):
        mat=S.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
        assert mat and mat.ComputeSurfaceSource()[0]
        subsets+=1
    if p.IsA(K.Root):
        cache=K.Cache()
        cache.Populate(K.Root(p),Usd.PrimDefaultPredicate)
        q=cache.GetSkelQuery(K.Skeleton(p.GetChild('Skeleton')))
        keys=np.array([q.ComputeSkinningTransforms(t) for t in (0,150,495,825,1224)])
        assert np.isfinite(keys).all()
        offset=1
        for a in actors[count:count+10]:
            sl=keys[:,offset:offset+a['count']]
            if np.ptp(sl,axis=0).max()>1e-5:moving.append(count)
            offset+=a['count']
            count+=1
        assert offset==keys.shape[1]
        for obj in p.GetChildren():
            if not obj.IsA(G.Mesh):continue
            skin=cache.GetSkinningQuery(obj)
            pt=G.Mesh(obj).GetPointsAttr().Get()
            assert skin.ComputeSkinnedPoints(q.ComputeSkinningTransforms(150),pt,150)
            assert np.isfinite(np.asarray(pt)).all() and np.abs(np.asarray(pt)).max()<20
print(count,'performers,',len(moving),'animated,',subsets,'material subsets')
assert count==len(moving)==129 and subsets==108
