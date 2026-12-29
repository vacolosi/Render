"""Write new files only after checking every encoded frame."""
from match import *
import tempfile
def export():
    fit=np.load(out/'fit.npz')
    path,lut=fit['path'],fit['lut']
    status('Encoding the corrected take and synchronized comparison')
    with tempfile.TemporaryDirectory(dir=out) as td:
        temp=Path(td)
        solo=temp/'Culpeper-Matched.mp4'
        side=temp/'Culpeper-Reference-Check.mp4'
        ref=temp/'reference.mp4'
        opts=['-c:v','libx264','-threads','4','-pix_fmt','yuv420p','-preset','veryfast','-crf','15','-movflags','+faststart']
        subprocess.run(command('-i',phone,'-vf','fps=30,scale=720:1280,setsar=1','-frames:v',N,*opts,'-c:a','copy',ref),check=True)
        with subprocess.Popen(command('-i',base,'-an','-pix_fmt','bgr24','-f','rawvideo','-'),stdout=subprocess.PIPE) as src, subprocess.Popen(command('-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r',fps,'-i','-','-i',ref,'-map','0:v','-map','1:a:0',*opts,'-c:a','copy','-metadata','comment=Head scans adapted under CC BY 4.0. https://github.com/vacolosi/Render/blob/main/Culpeper-Cast-Credits.md',solo),stdin=subprocess.PIPE) as enc:
            for i in range(N):
                frame=np.frombuffer(src.stdout.read(720*1280*3),np.uint8).reshape(1280,720,3)
                enc.stdin.write(correct(frame,path[i],lut[i]).tobytes())
                if i%150==0:status(f'Correcting frame {i+1} of {N}')
            enc.stdin.close()
            if enc.wait() or src.wait():raise RuntimeError('Video export failed')
        status('Verifying the encoded revision against the original phone frames')
        a,b,c=read(phone),read(base),read(solo)
        data=np.array([[*metrics(a[i],b[i]),*metrics(a[i],c[i]),float(cv.absdiff(c[i],c[i-1]).mean()/255) if i else 0] for i in range(N)])
        result=report(data,path)
        if result['gain']<rules['minimumGain'] or result['mean'][3]>=result['mean'][1]:raise RuntimeError('Encoded take failed review')
        before=np.array([cv.absdiff(x,y).mean()/255 for x,y in zip(b,b[1:])])
        result['motion95']=[float(np.percentile(x,95)) for x in (before,data[1:,4])]
        if result['motion95'][1]>result['motion95'][0]*1.2:raise RuntimeError('Too much added frame variation')
        status('Assembling phone and Unreal side by side')
        font='C\\:/Windows/Fonts/seguisb.ttf'
        graph='[0:v][1:v]hstack=inputs=2:shortest=1,pad=1440:1352:0:72:color=0x102027'
        for x,t in [(26,'PHONE   /   THE CULPEPER'),(746,'UNREAL   /   MATCHED TAKE')]:
            graph+=f",drawtext=fontfile='{font}':text='{t}':fontsize=26:x={x}:y=19:fontcolor=white"
        subprocess.run(command('-i',ref,'-i',solo,'-filter_complex',graph+'[v]','-map','[v]','-map','0:a','-map_metadata','1',*opts,'-c:a','copy',side),check=True)
        read(side)
        for f in (solo,side,ref):os.replace(f,out/f.name)
        write('report.json',result)
        status('Review ready')
if __name__=='__main__':export()
