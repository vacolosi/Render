"""Restore Meridian instance colours with material subsets for Unreal's USD translator."""
from pathlib import Path
import numpy as np,json
from pxr import Usd, UsdShade as S, UsdGeom as G, Sdf, Vt, Gf
from PIL import Image
root=Path(__file__).resolve().parents[1]
folder=root/'SourceArt'
src=Usd.Stage.Open(str(folder/'Cast.usdc'))
s=Usd.Stage.CreateNew(str(folder/'Finishes.usdc'))
s.GetRootLayer().subLayerPaths=['./Cast.usdc']
data=json.loads((root/'Saved/capture.json').read_text())
raw=np.memmap(root/'Saved/mesh.bin',mode='r',dtype='u1')
G.Scope.Define(s,'/Culpeper/Palette')
for g in data['groups']:
    for j,rec in enumerate(g['meshes']):
        if 'tint' not in rec:continue
        off,n=rec['tint']
        colors=raw[off:off+4*n].view('f').reshape(-1,3)
        # Cluster in approximately perceptual space so dark greens and ambers remain distinct.
        rgb=np.sqrt(np.maximum(0,colors))
        centers=rgb[[0]]
        for _ in range(11):
            d=((rgb[:,None]-centers)**2).sum(2).min(1)
            if d.max()<.001:break
            centers=np.vstack([centers,rgb[d.argmax()]])
        for _ in range(8):
            idx=((rgb[:,None]-centers)**2).sum(2).argmin(1)
            for k in np.unique(idx):centers[k]=rgb[idx==k].mean(0)
        path=f"/Culpeper/{g['name']}/Part{j}_0"
        mesh=G.Mesh.Get(s,path)
        faces=len(mesh.GetFaceVertexCountsAttr().Get())
        assert faces%len(idx)==0
        per_face=np.repeat(idx,faces//len(idx))
        binding=S.MaterialBindingAPI.Apply(mesh.GetPrim())
        i=rec['mat'][0]
        d=data['materials'][i]
        for k in np.unique(idx):
            col=centers[k]**2*np.minimum(d['color'],1.)
            name=f'Tone{i}_{k}'
            dest='/Culpeper/Palette/'+name
            Sdf.CopySpec(src.GetRootLayer(),f'/Culpeper/Looks/Finish{i}',s.GetRootLayer(),dest)
            mat=S.Material.Get(s,dest)
            shader=S.Shader.Get(s,dest+'/Surface')
            if 'map' in d:
                tex=Image.open(folder/'Textures'/(d['map']+'.png')).convert('RGBA')
                tex.thumbnail((512,512))
                lut=[round(v*c**(1/2.2)) for c in np.clip(col,0,1) for v in range(256)]+list(range(256))
                tex.point(lut).save(folder/'Textures'/(name+'.png'))
                s.GetAttributeAtPath(dest+'/map.inputs:file').Set(Sdf.AssetPath('./Textures/'+name+'.png'))
            else:
                shader.GetInput('diffuseColor').Set(Gf.Vec3f(*map(float,col)))
            glow=np.array(d['emission'])*col*(.25 if i in (62,63,70,71) else .12)
            shader.GetInput('emissiveColor').Set(Gf.Vec3f(*map(float,glow)))
            subset=binding.CreateMaterialBindSubset(name,Vt.IntArray.FromNumpy(np.where(per_face==k)[0].astype('i')))
            S.MaterialBindingAPI.Apply(subset.GetPrim()).Bind(mat)
        binding.SetMaterialBindSubsetsFamilyType(G.Tokens.partition)
        print(path,len(idx),len(centers))
s.GetRootLayer().Save()
night=(folder/'Night.usda').read_text().replace('Culpeper.usdc','Finishes.usdc')
(folder/'Live.usda').write_text(night)
