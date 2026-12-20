import sys,json

import cv2 as c,numpy as np
v=c.VideoCapture(sys.argv[1])
assert abs(v.get(c.CAP_PROP_FPS)-30)<0.01, 'Supply a constant 30 fps clip'
m=[[0,0,0]]
prev=None
while True:
 ok,f=v.read()
 if not ok:break
 if f.shape[1]>f.shape[0]:f=c.rotate(f,c.ROTATE_90_CLOCKWISE)
 frame=c.cvtColor(c.resize(f,(270,480)),c.COLOR_BGR2GRAY)
 if prev is not None:
  pts=c.goodFeaturesToTrack(prev,280,.004,8)
  new,s,e=c.calcOpticalFlowPyrLK(prev,frame,pts,None,winSize=(23,23),maxLevel=3)
  mask=(s[:,0]==1)&(e[:,0]<32)
  a,b=pts[mask].reshape(-1,2)-[135,240],new[mask].reshape(-1,2)-[135,240]
  mat,ins=c.estimateAffinePartial2D(a,b,ransacReprojThreshold=3.4) if len(a)>6 else (None,None)
  m.append([-mat[0,2]/300,mat[1,2]/300,mat[1,0]] if mat is not None and ins.sum()>6 else [0,0,0])
 prev=frame
q=np.cumsum(np.clip(m,[-.19,-.09,-.05],[.19,.09,.05]),axis=0)
def smooth(q,s):return c.GaussianBlur(q,(1,0),sigmaX=s,sigmaY=s)
d=smooth(q,1.1)-smooth(q,5.5)
d=np.clip(d,[-.06,-.037,-.025],[.06,.037,.025])
print(len(q),v.get(c.CAP_PROP_FPS),d.std(axis=0))
assert len(q)==1225, 'Expected the original 40.83 second take'
open('forge-match/handheld.js','w').write('export const residual='+json.dumps(d.round(5).tolist()))


