"""Render phone vs Unreal and the matching portrait-only export at source timing."""
import argparse,subprocess,os
from pathlib import Path
from review import review_filter
p=argparse.ArgumentParser()
p.add_argument('original',type=Path)
p.add_argument('frames',type=Path)
p.add_argument('destination',type=Path)
p.add_argument('--ffmpeg',default='ffmpeg')
a=p.parse_args()
files=sorted(a.frames.glob('UE_*.png'))
if len(files)!=1225 or any(f.name!=f'UE_{j:04d}.png' or f.stat().st_size<8000 for j,f in enumerate(files)):
    raise SystemExit('Incomplete Unreal output')
font=os.environ.get('PUB_FONT','C:/Windows/Fonts/seguisb.ttf').replace('\\','/').replace(':','\\:')
prep='[0:v]setpts=PTS-STARTPTS,fps=30,scale=720:1280,setsar=1[phone];[1:v]'+review_filter()+',split=2[pub][solo];[phone][pub]hstack=inputs=2:shortest=1,pad=1440:1352:0:72:color=0x102027'
for x,label in [(24,'PHONE     /     THE CULPEPER'),(744,'UNREAL ENGINE 5.9     /     MERIDIAN')]:
    prep+=f",drawtext=fontfile='{font}':text='{label}':fontsize=25:x={x}:y=20:fontcolor=white"
cmd=[a.ffmpeg,'-hide_banner','-loglevel','error','-n','-i',a.original,'-framerate','30','-i',a.frames/'UE_%04d.png','-filter_complex',prep+'[side]']
for output,title in [('side','Culpeper-Phone-vs-Unreal'),('solo','Culpeper-Unreal')]:
    cmd+=['-map',f'[{output}]','-map','0:a:0','-frames:v','1225','-c:a','copy','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','-metadata','comment=Head scan adaptations under CC BY 4.0 by Setrakian, ARmediaLab, bellus3d and thunk3d.scanner. https://github.com/vacolosi/Render/blob/main/Culpeper-Cast-Credits.md',a.destination/(title+'.mp4')]
subprocess.run(cmd,check=True)
