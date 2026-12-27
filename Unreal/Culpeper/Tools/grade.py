"""Generate an RGB colour transform for the Unreal pub footage in display space."""
from pathlib import Path
import colorsys
def smooth(x,a,b):
    t=min(1.,max(0.,(x-a)/(b-a)))
    return t*t*(3-2*t)
def film(r,g,b):
    h,s,v=colorsys.rgb_to_hsv(r,g,b)
    y=.28*r+.55*g+.17*b
    # Suppress intense green/magenta shelf highlights, retaining the amber practicals.
    other=smooth(abs((h-.077+.5)%1-.5),.045,.15)
    mask=other*smooth(s,.27,.72)*smooth(v,.27,.79)
    sat=.81-.68*mask
    mid=(y+.012)**.91
    neutral=mid*.98+.025
    def finish(c,tint):
        x=neutral+sat*(c-y)+tint*(1-y)
        x+=mask*(.36-y)*.33
        return max(0.,min(1.,x))
    return finish(r,-.014),finish(g,.002),finish(b,.016)
if __name__=='__main__':
    size=41
    with (Path(__file__).resolve().parents[1]/'Saved/Pub.cube').open('w') as f:
        print('LUT_3D_SIZE',size,file=f)
        for b in range(size):
            for g in range(size):
                for r in range(size):
                    print('%.6f %.6f %.6f'%film(r/(size-1),g/(size-1),b/(size-1)),file=f)
