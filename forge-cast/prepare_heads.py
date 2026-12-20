import sys,base64,io

import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
import trimesh,json
# Inputs are the four unmodified Objaverse GLBs listed in the scan credits.
def load(i):
 s=trimesh.load('scout/%d.glb'%i,force='scene',process=False)
 return list(s.dump())
import numpy as np,json,struct
def raw(i):
 b=open('scout/%d.glb'%i,'rb').read();n=struct.unpack('<I',b[12:16])[0];d=json.loads(b[20:20+n])
 def attr(k):
  a=d['accessors'][k];v=d['bufferViews'][a['bufferView']];s=int(a['type'][-1]);return np.frombuffer(b,'<f',count=a['count']*s,offset=28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,s)[:,:3]
 mat=np.array(d['nodes'][0]['matrix']).reshape(4,4)
 points=[]
 for m in d['meshes']:
  for p in m['primitives']:
   a=p['attributes'];v=attr(a['POSITION'])@mat[:3,:3]+mat[3,:3];c=attr(a['COLOR_0'])*255
   points.append(np.column_stack([v,c]))
 return np.vstack(points)

def points(k):
 if k==822:
  p=raw(k)
  b=p[:,:3]
  b[:]=(b-(b.min(0)+b.max(0))/2)*(200/np.ptp(b,axis=0).max())
  return p
 if k==2209:k=209
 data=[]
 for g in load(k):
  if len(g.faces)<100:continue
  v=np.float32(g.vertices)
  if g.visual.kind=='texture' and g.visual.material.baseColorTexture:
   tex=np.array(g.visual.material.baseColorTexture.convert('RGB'))
   uv=g.visual.uv.copy();uv[:,1]=1-uv[:,1];ij=(uv.clip(0,1)*(np.array(tex.shape[1::-1])-1)).astype(int)
   c=tex[ij[:,1],ij[:,0]]
  elif g.visual.kind=='vertex':c=g.visual.vertex_colors[:,:3]
  elif 'color' in g.visual.vertex_attributes:c=g.visual.vertex_attributes['color'][:,:3]
  else:c=np.ones_like(v)*180
  data.append(np.column_stack([v,c]))
 p=np.vstack(data);b=p[:,:3]
 center=(b.min(0)+b.max(0))/2;scale=200/np.ptp(b,axis=0).max()
 b[:]=(b-center)*scale

 if k==209:
  p=p[:,[2,1,0,3,4,5]]
  p[:,2]*=-1
  b=p[:,:3]
  b[:]=(b-(b.min(0)+b.max(0))/2)*(200/np.ptp(b,axis=0).max())
 return p

out=[]
def enc(b):return base64.b64encode(b).decode()
for k,x0,y0,s,z0 in [(2209,3,10,3.6,16),(1363,0,6,7.55,-21),(437,2,29,9.9,-22),(822,21,53,6.65,-14)]:
 p=points(k)
 x,y,z=((p[:,:3]-[x0,y0,z0])/s).T
 r=np.hypot(x,z)
 ok=(r>4)&(r<14)&(y>-13)&(y<14)
 tree=cKDTree(np.stack([9*np.arctan2(x,z),y],1)[ok])
 def sample(w,h,geo):
  Y,A=np.mgrid[13.6:-13.8:h*1j,-np.pi:np.pi:w*1j]
  d,i=tree.query(np.stack([9*A,Y],-1),k=5,workers=4)
  wt=1/(.02+d*d)
  wt/=wt.sum(-1,keepdims=True)
  blend=np.clip(1.2-d[:,:,0]*1.3,0,1)*np.clip((13-Y)/4,0,1)*np.clip((Y+12)/2,0,1)
  if k in [437,822]:blend*=np.clip((2.12-np.abs(A))*3,0,1)
  if geo:
   base=(8.25+1.95*np.cos(A)**2)*np.sqrt(np.maximum(0,1-(np.maximum(Y-3,0)/10.6)**2))*(1-.38*np.clip((-Y-4)/8,0,1))
   rad=np.clip((wt*r[ok][i]).sum(2),base*.76,base+2.55)
   rad=gaussian_filter(base+(rad-base)*blend,.79)
   rad[:,0]=rad[:,-1]=(rad[:,0]+rad[:,-1])/2
   rad[0,:]=0
   return enc(np.round(rad*1000).astype('<u2').tobytes())
  rgb=(wt[...,None]*p[ok,3:][i]).sum(2)
  fill=np.where(((Y<-7)&(abs(A)<1.8))[...,None],[135,87,65],[45,32,26])
  rgb=fill+(rgb-fill)*blend[...,None]
  im=Image.fromarray(rgb.clip(0,255).astype('uint8'))
  b=io.BytesIO();im.save(b,'JPEG',quality=95)
  return 'data:image/jpeg;base64,'+enc(b.getvalue())
 out.append(dict(id=k,r=sample(113,93,True),map=sample(512,384,False)))
Path('library').mkdir(exist_ok=True)
Path('library/identities.js').write_text('window.packs.identities='+json.dumps(out))
