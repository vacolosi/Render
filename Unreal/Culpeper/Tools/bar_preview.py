"""Freeze only the cast at frame 150 for an inexpensive lighting preview."""
from pathlib import Path
from pxr import Usd, UsdGeom as G, UsdSkel as K, Vt
import numpy as np
folder = Path(__file__).resolve().parents[1] / "SourceArt"
s = Usd.Stage.CreateNew(str(folder / "BarPreview.usdc"))
s.GetRootLayer().subLayerPaths = ["./Night.usda"]
s.SetDefaultPrim(s.GetPrimAtPath("/Culpeper"))
G.SetStageUpAxis(s, G.Tokens.y)
G.SetStageMetersPerUnit(s, 1)
s.SetTimeCodesPerSecond(30)
s.SetFramesPerSecond(30)
s.SetStartTimeCode(0)
s.SetEndTimeCode(1224)
people = s.GetPrimAtPath("/Culpeper/People").GetChildren()
assert len(people)==129
for p in people:
    cache = K.Cache()
    cache.Populate(K.Root(p),Usd.PrimDefaultPredicate)
    skeleton = p.GetChild("Skeleton")
    bones = cache.GetSkelQuery(K.Skeleton(skeleton)).ComputeSkinningTransforms(150)
    for obj in p.GetChildren():
        if not obj.IsA(G.Mesh): continue
        m = G.Mesh(obj)
        skin = cache.GetSkinningQuery(obj)
        pts = m.GetPointsAttr().Get()
        n = m.GetNormalsAttr().Get()
        if n is not None:
            end = Vt.Vec3fArray.FromNumpy(np.array(pts)+np.array(n))
            assert skin.ComputeSkinnedPoints(bones,end,150)
        assert skin.ComputeSkinnedPoints(bones,pts,150)
        m.GetPointsAttr().Set(pts)
        if n is not None:
            normals = np.array(end)-np.array(pts)
            normals /= np.maximum(1e-7,np.linalg.norm(normals,axis=1,keepdims=True))
            m.GetNormalsAttr().Set(Vt.Vec3fArray.FromNumpy(normals))
        obj.RemoveAPI(K.BindingAPI)
    skeleton.SetActive(False)
    p.GetChild("Performance").SetActive(False)
    p.RemoveAPI(K.BindingAPI)
    p.SetTypeName("Xform")
assert not any(p.IsA(K.Root) for p in s.Traverse())
s.GetRootLayer().Save()
print('Posed',len(people),'guests')
