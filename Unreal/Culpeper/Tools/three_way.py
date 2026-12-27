"""Compare the phone and Meridian to a genuine 30 fps Movie Render Queue PNG sequence."""
import argparse,subprocess,os
from pathlib import Path
from review import review_filter
p=argparse.ArgumentParser()
p.add_argument("original",type=Path)
p.add_argument("meridian",type=Path)
p.add_argument("frames",type=Path)
p.add_argument("output",type=Path)
p.add_argument("--ffmpeg",default="ffmpeg")
p.add_argument('--review',action='store_true')
a=p.parse_args()
files=sorted(a.frames.glob("*.png"))
if len(files)!=1225:raise SystemExit(f"Expected 1,225 Unreal frames, found {len(files)}")
if any(f.stem!=f"UE_{j:04d}" for j,f in enumerate(files)):raise SystemExit("Expected UE_0000.png through UE_1224.png")
font=os.environ.get("PUB_FONT","C:/Windows/Fonts/seguisb.ttf").replace("\\","/").replace(":","\\:")
prep="".join(f"[{i}:v]setpts=PTS-STARTPTS,fps=30,scale=720:1280,setsar=1[v{i}];" for i in range(3))
if a.review:prep=prep.replace("[2:v]setpts=PTS-STARTPTS,fps=30","[2:v]"+review_filter())
title=",".join(f"drawtext=fontfile='{font}':text='{title}':fontsize=29:x={26+i*720}:y=19:fontcolor=white" for i,title in enumerate(["PHONE","MERIDIAN","UNREAL ENGINE 5"]))
layout=prep+"[v0][v1][v2]hstack=inputs=3:shortest=1,pad=2160:1350:0:70:color=0x102027,"+title+"[out]"
subprocess.run([a.ffmpeg,"-hide_banner","-n","-i",a.original,"-i",a.meridian,"-framerate","30","-i",a.frames/"UE_%04d.png","-filter_complex",layout,"-map","[out]","-map","0:a:0","-frames:v","1225","-c:a","copy","-c:v","libx264","-preset","veryfast","-crf","15","-pix_fmt","yuv420p","-movflags","+faststart","-metadata","comment=Head scan adaptations under CC BY 4.0 by Setrakian, ARmediaLab, bellus3d and thunk3d.scanner. https://github.com/vacolosi/Render/blob/main/Culpeper-Cast-Credits.md",a.output],check=True)
