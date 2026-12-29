"""Convert the review framing into native Sequencer keys, preserving Tour."""
import math,json,unreal as u
def build(bus):
    asset=u.EditorAssetLibrary
    path='/Game/Culpeper/MatchedTour'
    if asset.does_asset_exist(path):return path
    crop=json.loads((bus/'report.json').read_text())['crop']
    assert len(crop)==1225
    # Invert the review cut's eased time offset at each original source key.
    def frame(i):
        if i>=240:return i
        arc=i/165 if i<165 else 1+(i-165)/75
        return round(i-7.5*(1-math.cos(math.pi*arc)))
    def curves(seq):
        tracks=[t for b in seq.get_bindings() for t in b.get_tracks()]
        tr=next(t for t in tracks if isinstance(t,u.MovieScene3DTransformTrack))
        lens=next(t for t in tracks if isinstance(t,u.MovieSceneFloatTrack) and len(t.get_sections()[0].get_channels_by_type(u.MovieSceneScriptingFloatChannel)[0].get_keys())==1225)
        return [ch.get_keys() for ch in tr.get_sections()[0].get_channels_by_type(u.MovieSceneScriptingDoubleChannel)[4:6]]+[lens.get_sections()[0].get_channels_by_type(u.MovieSceneScriptingFloatChannel)[0].get_keys()]
    original=u.load_asset('/Game/Culpeper/Tour')
    assert all(len(keys)==1225 for keys in curves(original))
    dup=asset.duplicate_asset('/Game/Culpeper/Tour',path)
    pitch,yaw,focal=curves(dup)
    for i,key in enumerate(focal):
        j=frame(i)
        x,y,z=crop[j]
        push=.18*(1-math.cos(2*math.pi*(j-78)/138)) if 78<=j<=216 else 0
        scale=1/(1+push)
        dx=.33*(1-scale)+(x-z*.5)*scale
        dy=.09*(1-scale)+(y-z*.5)*scale
        mm=key.get_value()
        pitch[i].set_value(pitch[i].get_value()-math.degrees(math.atan(24*dy/mm)))
        yaw[i].set_value(yaw[i].get_value()+math.degrees(math.atan(13.5*dx/mm)))
        key.set_value(mm/(scale*(1-z)))
    assert asset.save_loaded_asset(dup,False)
    u.log('Meridian saved native MatchedTour')
    return path
