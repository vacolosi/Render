"""Fit bounded, smoothly varying colour and framing corrections against phone footage."""
import json, os, subprocess, shutil,sys
from pathlib import Path
import numpy as np
import cv2 as cv
from scipy.ndimage import gaussian_filter1d as smooth
here=Path(__file__).resolve().parent
studio=here.parent
project=Path(os.getenv('MERIDIAN_PROJECT',Path.home()/'Unreal Projects/Culpeper'))
out=project/'Saved/Review'
out.mkdir(parents=True,exist_ok=True)
phone=Path(os.getenv('MERIDIAN_PHONE',Path.home()/'Downloads/IMG_7787.MOV'))
base=studio/'Culpeper-Unreal.mp4'
ff=os.getenv('MERIDIAN_FFMPEG') or shutil.which('ffmpeg') or str(Path(os.environ['TEMP'])/'animation-set001-build/encoder/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
rules=json.loads((here/'rules.json').read_text(encoding='utf-8-sig'))
N=rules['frames']
fps=rules['fps']
cv.setNumThreads(3)
def write(name,obj):
    dst=out/name
    tmp=dst.with_suffix('.part')
    tmp.write_text(json.dumps(obj,allow_nan=False))
    tmp.replace(dst)
def status(msg):
    print(msg,flush=True)
    write('status.json',dict(message=msg))
def command(*args):
    return [ff,'-v','error','-nostdin','-y','-threads','3',*map(str,args)]
def read(path):
    raw=subprocess.check_output(command('-i',path,'-an','-vf',f'fps={fps},scale=90:160:flags=area','-frames:v',N,'-pix_fmt','bgr24','-f','rawvideo','-'))
    if len(raw)!=N*160*90*3:raise ValueError('Unexpected clip length: '+str(path))
    return np.frombuffer(raw,np.uint8).reshape(N,160,90,3)
def features(frame):
    y=cv.cvtColor(frame,cv.COLOR_BGR2GRAY).astype('f')/255.
    grid=cv.resize(y,(9,16),interpolation=cv.INTER_AREA)
    return (grid-grid.mean())/(grid.std()+.08)
def crop(im,x,y,z):
    h,w=im.shape[:2]
    return cv.warpAffine(im,np.float32([[1-z,0,w*x],[0,1-z,h*y]]),(w,h),flags=cv.INTER_LINEAR|cv.WARP_INVERSE_MAP,borderMode=cv.BORDER_REPLICATE)
def error(a,b):
    return float(np.mean(np.abs(a-b)))
def framing(a,b):
    samples=np.arange(0,N,6)
    path=[]
    for i in samples:
        ref=features(a[i])
        choices=[(error(ref,features(b[i])),0.,0.,0.)]
        for z in [.5*rules['maxCrop'],rules['maxCrop']]:
            for x in [0,z/2,z]:
                for y in [0,z/2,z]:
                    choices.append((error(ref,features(crop(b[i],x,y,z)))+.18*z,x,y,z))
        path.append(min(choices)[1:])
    return np.stack([np.interp(np.arange(N),samples,smooth(col,4)) for col in np.array(path).T],1)
def quant(im):
    return np.percentile(im[::2,::2],(10,35,65,90,98),axis=(0,1))
def fit(a,b):
    path=framing(a,b)
    train=np.arange(0,N,6)
    cols=[]
    for i in train:
        target=quant(a[i])
        src=quant(crop(b[i],*path[i]))
        diff=target-src
        diff=.55*diff+.45*diff.mean(1,keepdims=True)
        cols.append(np.array([np.interp(np.arange(256),np.r_[0,src[:,c],255],np.r_[0,diff[:,c],0]) for c in range(3)]))
    corrections=smooth(np.array(cols),6,axis=0)
    corrections=smooth(corrections,12,axis=2)
    delta=np.clip(corrections,-rules['maxChannelShift'],rules['maxChannelShift'])
    lut=np.stack([np.interp(np.arange(N),train,col) for col in delta.reshape(len(train),-1).T],1).reshape(N,3,256)
    lut=np.maximum.accumulate(lut*.84+np.arange(256),axis=2)
    return path,np.ascontiguousarray(np.rint(lut).clip(0,255).astype('uint8').transpose(0,2,1))
def correct(frame,p,l):
    return cv.LUT(crop(frame,*p),l[None])
def metrics(a,b):
    structure=error(features(a),features(b))
    colour=error(quant(a),quant(b))/255.
    return np.array([structure,colour])
def evaluate(a,b,path,lut):
    prev=None
    values=[]
    for i in range(N):
        fixed=correct(b[i],path[i],lut[i])
        before=metrics(a[i],b[i])
        after=metrics(a[i],fixed)
        delta=0 if prev is None else float(cv.absdiff(prev,fixed).mean()/255)
        values.append([*before,*after,delta])
        prev=fixed
    return np.array(values)
def report(data,path):
    test=np.arange(N)%6!=0
    means=data[test,:4].mean(0)
    old=means[0]+2*means[1]
    new=means[2]+2*means[3]
    return dict(mean=means.tolist(),gain=float(1-new/old) if old else 0,
                validationFrames=int(test.sum()),samples=data.round(5).tolist(),crop=path.round(5).tolist())
def analyze():
    status('Reading the phone recording and Unreal render')
    a,b=read(phone),read(base)
    status('Matching composition, exposure and colour')
    path,lut=fit(a,b)
    status('Checking frames excluded from the fit')
    values=evaluate(a,b,path,lut)
    if values[1::6,2].mean()>values[1::6,0].mean():
        path[:]=0
        values=evaluate(a,b,path,lut)
    result=report(values,path)
    print(result['mean'],result['gain'],flush=True)
    if result['gain']<rules['minimumGain']:raise RuntimeError('Revision failed the improvement threshold. Keeping the previous take.')
    np.savez(out/'fit.npz',path=path,lut=lut)
    write('fit.json',result)
    status('Analysis complete')
if __name__=='__main__':analyze()
