"""Use the same graded, timing-adjusted Unreal stream for every review cut."""
from pathlib import Path
# Ease the original 5.5-second lamp crossing to the phone's 5-second mark.
# Offsets return to zero after 8 seconds. Frame numbers on disk stay untouched.
def review_filter():
    delta="if(lt(N,165),7.5*(1-cos(PI*N/165)),if(lt(N,240),7.5*(1+cos(PI*(N-165)/75)),0))"
    # A restrained digital push toward the lamp and shelves during the opening pan.
    push="if(between(on,78,216),0.5-0.5*cos(2*PI*(on-78)/138),0)"
    return ("lut3d=Saved/Pub.cube,format=yuv444p,settb=1/90000,"
            f"setpts='round((N-({delta}))*3000)',framerate=fps=30:interp_start=8:interp_end=248,"
            "fps=30,setsar=1,"
            f"zoompan=z='1+0.36*({push})':x='(iw-iw/zoom)*0.83':y='(ih-ih/zoom)*0.59':d=1:s=720x1280:fps=30")
