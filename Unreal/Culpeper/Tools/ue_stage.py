"""Build a portable OpenUSD stage from a Meridian scene capture."""
from pathlib import Path
import numpy as np, json, sys, os
from pxr import Usd, UsdGeom as G, UsdShade as S, UsdSkel as K, UsdLux as L, Sdf, Gf, Vt
home=Path(sys.argv[1]).resolve()
os.chdir(home/'SourceArt')
data=json.loads((home/'Saved/capture.json').read_text())
raw=np.memmap(home/'Saved/mesh.bin',mode='r',dtype='u1')
def array(pair,n,dtype='f'):
    start,length=pair
    return raw[start:start+length].view(dtype).reshape(-1,n)
crowd='--crowd' in sys.argv
if crowd:
    import meshoptimizer as mo
stage=Usd.Stage.CreateNew('Cast.usdc' if crowd else 'Culpeper.usdc')
G.SetStageUpAxis(stage,G.Tokens.y)
G.SetStageMetersPerUnit(stage,1.)
stage.SetTimeCodesPerSecond(30);stage.SetFramesPerSecond(30)
stage.SetStartTimeCode(0);stage.SetEndTimeCode(1224)
root='/Culpeper'
stage.SetDefaultPrim(G.Xform.Define(stage,root).GetPrim())
T=Sdf.ValueTypeNames
looks={}
def material(i):
    if i in looks:return looks[i]
    d=data['materials'][i]
    name=root+'/Looks/Finish%d'%i
    m=S.Material.Define(stage,name)
    p=S.Shader.Define(stage,name+'/Surface')
    p.CreateIdAttr('UsdPreviewSurface')
    m.CreateSurfaceOutput().ConnectToSource(p.ConnectableAPI(),'surface')
    uv=S.Shader.Define(stage,name+'/UV')
    uv.CreateIdAttr('UsdPrimvarReader_float2')
    uv.CreateInput('varname',T.String).Set('st')
    def tex(key,scale,bias=0):
        t=S.Shader.Define(stage,name+'/'+key)
        t.CreateIdAttr('UsdUVTexture')
        t.CreateInput('file',T.Asset).Set(Sdf.AssetPath('./Textures/'+d[key]+'.png'))
        t.CreateInput('sourceColorSpace',T.Token).Set('sRGB' if key=='map' else 'raw')
        t.CreateInput('st',T.Float2).ConnectToSource(uv.ConnectableAPI(),'result')
        for attr in ['wrapS','wrapT']:t.CreateInput(attr,T.Token).Set('repeat')
        t.CreateInput('scale',T.Float4).Set(Gf.Vec4f(*scale))
        t.CreateInput('bias',T.Float4).Set(Gf.Vec4f(bias,bias,bias,0))
        return t.ConnectableAPI()
    color=p.CreateInput('diffuseColor',T.Color3f)
    opacity=p.CreateInput('opacity',T.Float)
    opacity.Set(d['alpha'])
    if 'map' in d:
        t=tex('map',d['color']+[d['alpha']])
        color.ConnectToSource(t,'rgb')
        if d['clip']>0 or d['alpha']<1:opacity.ConnectToSource(t,'a')
    else:color.Set(Gf.Vec3f(*d['color']))
    if d['clip']:p.CreateInput('opacityThreshold',T.Float).Set(d['clip'])
    if 'alphaMap' in d:opacity.ConnectToSource(tex('alphaMap',[1]*4),'g')
    rough=p.CreateInput('roughness',T.Float)
    if 'roughnessMap' in d:rough.ConnectToSource(tex('roughnessMap',[d['rough']]*4),'g')
    else:rough.Set(d['rough'])
    if 'normalMap' in d:p.CreateInput('normal',T.Normal3f).ConnectToSource(tex('normalMap',[2,2,2,1],-1),'rgb')
    p.CreateInput('metallic',T.Float).Set(d['metal'])
    p.CreateInput('emissiveColor',T.Color3f).Set(Gf.Vec3f(*d['emission']))
    looks[i]=m
    return m
count=0
def bindmesh(path,rec,bones=None):
    global count
    geom=data['geometry'][rec['geo']]
    pts=array(geom['position'],3)
    normals=array(geom['normal'],3) if 'normal' in geom else None
    idx=array(geom['index'],1,'i').ravel() if 'index' in geom else np.arange(len(pts),dtype='i')
    spans=rec['spans'] or [dict(start=0,count=len(idx),materialIndex=0)]
    world=np.array(rec['matrix']).reshape(4,4)
    transforms=world[None,:,:]
    if 'instances' in rec:transforms=array(rec['instances'],16).reshape(-1,4,4)@world
    for si,part in enumerate(spans):
        mat=rec['mat'][part['materialIndex']]
        if mat<0:continue
        inds=idx[part['start']:part['start']+part['count']]
        if not len(inds):continue
        if crowd and bones is not None and len(inds)>2400:
            source=np.ascontiguousarray(inds,dtype=np.uint32)
            out=np.empty_like(source)
            n=mo.simplify(out,source,np.ascontiguousarray(pts,dtype=np.float32),
                          target_index_count=max(1800,len(inds)//4),target_error=.006)
            if n>len(inds)*.55 and len(inds)>7500:
                k=mo.simplify_sloppy(out,source,np.ascontiguousarray(pts,dtype=np.float32),target_index_count=max(3600,len(inds)//3),target_error=.025)
                n=k
            if n>=300:inds=out[:n]
        subset,ids=np.unique(inds,return_inverse=True)
        ids=ids.reshape(-1,3)
        mesh=G.Mesh.Define(stage,path+'_'+str(si))
        linear=transforms[:,:3,:3]
        p=(pts[subset]@linear+transforms[:,None,3,:3]).reshape(-1,3).astype('f')
        faces=(ids[None]+len(subset)*np.arange(len(transforms))[:,None,None]).astype('i')
        flip=np.linalg.det(linear)<0
        faces[flip]=faces[flip,:,::-1]
        count+=faces.size//3
        mesh.CreateSubdivisionSchemeAttr('none');mesh.CreateDoubleSidedAttr(True)
        mesh.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(p))
        mesh.CreateExtentAttr([Gf.Vec3f(*map(float,p.min(0))),Gf.Vec3f(*map(float,p.max(0)))])
        mesh.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(faces.size//3,3,dtype='i')))
        mesh.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(faces.ravel()))
        if normals is not None:
            n=(normals[subset]@np.linalg.pinv(linear).transpose(0,2,1)).reshape(-1,3)
            n/=np.maximum(1e-7,np.linalg.norm(n,axis=1,keepdims=True))
            mesh.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(n.astype('f')))
            mesh.SetNormalsInterpolation('vertex')
        if 'uv' in geom:
            st=array(geom['uv'],2)[subset]*data['materials'][mat].get('repeat',[1,1])
            G.PrimvarsAPI(mesh).CreatePrimvar('st',T.TexCoord2fArray,'vertex').Set(Vt.Vec2fArray.FromNumpy(np.tile(st,(len(transforms),1)).astype('f')))
        S.MaterialBindingAPI.Apply(mesh.GetPrim()).Bind(material(mat))
        if bones is not None:
            bind=K.BindingAPI.Apply(mesh.GetPrim())
            bind.CreateGeomBindTransformAttr(Gf.Matrix4d(1))
            joints=np.array(rec['bones'],dtype='i')+1
            if len(joints)==1:
                bind.CreateJointIndicesPrimvar(True,1).Set([int(joints[0])])
                bind.CreateJointWeightsPrimvar(True,1).Set([1.])
            else:
                ii=joints[array(geom['skinIndex'],4)[subset].astype('i')]
                wt=array(geom['skinWeight'],4)[subset].copy()
                wt[wt.sum(1)<1e-8,0]=1
                wt/=wt.sum(1,keepdims=True)
                bind.CreateJointIndicesPrimvar(False,4).Set(Vt.IntArray.FromNumpy(ii.ravel()))
                bind.CreateJointWeightsPrimvar(False,4).Set(Vt.FloatArray.FromNumpy(wt.ravel()))
for group in data['groups']:
    if not group['meshes']:continue
    path=root+'/'+group['name']
    G.Xform.Define(stage,path)
    for j,rec in enumerate(group['meshes']):bindmesh(path+'/Part%d'%j,rec)
    print(path,count,flush=True)
cam=G.Camera.Define(stage,root+'/WalkCamera')
cam.CreateHorizontalApertureAttr(.135);cam.CreateVerticalApertureAttr(.24)
cam.CreateClippingRangeAttr((.035,200.))
cam.CreateFocusDistanceAttr(3.4);cam.CreateFStopAttr(0)
cam.CreateShutterOpenAttr(-.36);cam.CreateShutterCloseAttr(.36)
op=cam.AddTransformOp()
ev=cam.GetPrim().CreateAttribute('meridian:exposureGain',T.Float)
for frame,c in enumerate(data['camera']):
    op.Set(Gf.Matrix4d(*c['matrix']),frame)
    cam.GetFocalLengthAttr().Set(float(.12/np.tan(np.deg2rad(c['fov']/2))),frame)
    ev.Set(c['gain'],frame)
for j,l in enumerate(data['lights']):
    if l['kind'] not in ['lamp','spot']:continue
    d=l['light'];light=L.SphereLight.Define(stage,root+'/Lamps/Lamp%d'%j)
    light.GetPrim().SetDisplayName(l['name'])
    light.AddTranslateOp().Set(Gf.Vec3d(*l['p']))
    light.CreateRadiusAttr(.062)
    light.CreateNormalizeAttr(True)
    light.CreateIntensityAttr(d['power'])
    light.CreateColorAttr(Gf.Vec3f(*[(int(d['color'][i:i+2],16)/255)**2.2 for i in [1,3,5]]))
    if l['kind']=='spot':
        light.AddRotateXOp().Set(-90)
        shape=L.ShapingAPI.Apply(light.GetPrim())
        shape.CreateShapingConeAngleAttr(d['angle']);shape.CreateShapingConeSoftnessAttr(.33)
stage.GetRootLayer().Save()
print('Room, lights and camera saved',flush=True)

# Mesh positions are already in the room coordinate frame. Store the same
# transform as each joint's bind pose. Scale out source centimetres.
actors=data['actors']
motion=raw[data['motion']:].view('f').reshape(data['samples'],-1,10)
assert motion.shape[1]==sum(a['count'] for a in actors) and np.isfinite(motion).all()
if crowd:
    # Concatenate contiguous joint ranges while preserving all independent performances.
    merged=[]
    for first in range(0,len(actors),10):
        group=dict(meshes=[],count=0)
        for actor in actors[first:first+10]:
            for mesh in actor['meshes']:
                group['meshes'].append(dict(mesh,bones=[v+group['count'] for v in mesh['bones']]))
            group['count']+=actor['count']
        merged.append(group)
    actors=merged
offset=0
for i,actor in enumerate(actors):
    path=root+'/People/Guest%03d'%i
    rig=K.Root.Define(stage,path)
    sk=K.Skeleton.Define(stage,path+'/Skeleton')
    anim=K.Animation.Define(stage,path+'/Performance')
    num=actor['count']
    names=['Body']+['Body/J%03d'%j for j in range(num)]
    sk.CreateJointsAttr(names);anim.CreateJointsAttr(names)
    keys=np.zeros((len(motion),num+1,10),dtype='f')
    keys[:,0,6:]=1
    keys[:,1:]=motion[:,offset:offset+num]
    offset+=num
    rests=np.tile(np.eye(4),(num+1,1,1))
    for j,m in enumerate(actor['meshes']):
        idx=np.array(m['bones'])+1
        matrix=np.array(m['matrix']).reshape(4,4)
        scale=np.linalg.norm(matrix[:3,:3],axis=1)
        assert np.min(scale)>0
        matrix[:3,:3]/=scale[:,None]
        rests[idx]=matrix
        keys[:,idx,7:]/=scale
        bindmesh(path+'/Mesh%d'%j,m,sk)
    sk.CreateBindTransformsAttr(Vt.Matrix4dArray.FromNumpy(rests))
    sk.CreateRestTransformsAttr(Vt.Matrix4dArray.FromNumpy(rests))
    K.BindingAPI.Apply(rig.GetPrim()).CreateSkeletonRel().SetTargets([sk.GetPath()])
    K.BindingAPI.Apply(sk.GetPrim()).CreateAnimationSourceRel().SetTargets([anim.GetPath()])
    tr,rot,sc=anim.CreateTranslationsAttr(),anim.CreateRotationsAttr(),anim.CreateScalesAttr()
    # Keep quaternions on the same hemisphere so subframe interpolation
    # follows the short arc even during fast head turns.
    for k,key in enumerate(keys):
        if k:
            q=key[:,3:7]
            q[(q*keys[k-1,:,3:7]).sum(1)<0]*=-1
        t=min(1225.2,k*3)
        tr.Set(Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(key[:,:3])),t)
        rot.Set(Vt.QuatfArray.FromNumpy(np.ascontiguousarray(key[:,3:7])),t)
        sc.Set(Vt.Vec3hArray.FromNumpy(key[:,7:].astype('float16')),t)
    if i%16==0:print(i,count,flush=True)
stage.GetRootLayer().Save()
print('Saved',len(actors),'rigs',len(looks),'finishes',count,'triangles')
