"""Add the original Meridian street HDR as a switchable USD lighting layer."""
import base64, json, math, sys
from pathlib import Path
from pxr import Usd, Sdf, UsdLux, UsdGeom, Gf

source, project = map(Path, sys.argv[1:3])
out = project / "SourceArt"
packed = (source / "library/tapstreet.js").read_text(encoding="utf-8-sig")
blob = base64.b64decode(json.loads(packed.split("=",1)[1].strip().rstrip(";")),validate=True)
if not blob.startswith(b"#?RADIANCE") or b"-Y 2048 +X 4096" not in blob[:256]:
    raise ValueError("Unexpected street panorama format")
(out/"Textures/Street.hdr").write_bytes(blob)
scene = Usd.Stage.CreateNew(str(out/"Night.usda"))
scene.GetRootLayer().subLayerPaths = ["./Culpeper.usdc"]
UsdGeom.SetStageUpAxis(scene,UsdGeom.Tokens.y)
UsdGeom.SetStageMetersPerUnit(scene,1.)
scene.SetDefaultPrim(scene.GetPrimAtPath("/Culpeper"))
scene.SetStartTimeCode(0)
scene.SetEndTimeCode(1224)
scene.SetFramesPerSecond(30)
scene.SetTimeCodesPerSecond(30)
sky = UsdLux.DomeLight.Define(scene,"/Culpeper/Street")
sky.CreateTextureFileAttr(Sdf.AssetPath("./Textures/Street.hdr"))
sky.CreateTextureFormatAttr("latlong")
sky.CreateIntensityAttr(.35)
sky.CreateColorAttr(Gf.Vec3f(.68,.78,.96))
sky.AddRotateYOp().Set(math.degrees(.86))
scene.GetRootLayer().Save()
check=Usd.Stage.Open(str(out/"Night.usda"))
assert check.GetPrimAtPath("/Culpeper/WalkCamera")
assert UsdLux.DomeLight.Get(check,"/Culpeper/Street").GetTextureFileAttr().Get().resolvedPath
print("Street panorama resolved, 4096 x 2048. Base stage preserved.")
