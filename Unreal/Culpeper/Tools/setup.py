"""Run from the Unreal Editor Python plugin to open the USD and build Sequencer."""
import unreal as u
import math,json
from pathlib import Path
base=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
preview=globals().get('BAR_PREVIEW',False)
level='/Game/Culpeper/PubPreview' if preview else '/Game/Culpeper/Pub'
shot='/Game/Culpeper/BarCheck' if preview else '/Game/Culpeper/PhoneWalk'
live=globals().get('LIVE',False)
if live:
    level='/Game/Culpeper/Live'
    shot='/Game/Culpeper/Tour'
assets=u.EditorAssetLibrary
levels=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
def section(track):
    result=track.add_section()
    result.set_range(0,1225)
    return result
def prop(binding,field):
    track=binding.add_track(u.MovieSceneFloatTrack)
    track.set_property_name_and_path(field,field)
    return section(track).get_channels_by_type(u.MovieSceneScriptingFloatChannel)[0]
def key(ch,index,value):
    ch.add_key(u.FrameNumber(index),float(value),interpolation=u.MovieSceneKeyInterpolation.LINEAR)
def setup():
    if assets.does_asset_exist(level) or assets.does_asset_exist(shot):
        raise RuntimeError('Existing Culpeper assets found. Open Pub and PhoneWalk instead of rebuilding over edits.')
    stage_path=base/('SourceArt/BarShot.usdc' if preview else 'SourceArt/Night.usda')
    if live:stage_path=base/'SourceArt/Live.usda'
    if live and not stage_path.exists():raise FileNotFoundError(stage_path)
    if not stage_path.exists():
        stage_path=base/'SourceArt/Culpeper.usdc'
    poses=json.loads((base/'SourceArt/Walk.json').read_text())
    assert len(poses)==1225 and stage_path.exists()
    assets.make_directory('/Game/Culpeper')
    if not levels.new_level(level):raise RuntimeError('Could not create the pub map')
    usd=actors.spawn_actor_from_class(u.UsdStageActor,u.Vector())
    usd.set_actor_label('Culpeper | Meridian USD')
    usd.set_root_layer(stage_path.as_posix())
    usd.set_time(0.)
    c=usd.get_generated_component('/Culpeper/WalkCamera')
    if not c:raise RuntimeError('USD camera missing. Inspect the USD Stage import log.')
    # Derive the stage basis from the translated camera to account for axis
    # conversion in the installed version of Unreal.
    loc=c.get_world_location()
    right,up,forward=c.get_right_vector(),c.get_up_vector(),c.get_forward_vector()
    first=poses[0]['matrix']
    def dot(a,j):return sum(a[k]*first[j+k] for k in range(3))
    def direction(a):return right*dot(a,0)+up*dot(a,4)-forward*dot(a,8)
    native=actors.spawn_actor_from_class(u.CineCameraActor,loc,c.get_world_rotation())
    native.set_actor_label('Culpeper | Phone camera')
    lens=native.get_cine_camera_component()
    film=lens.get_editor_property('filmback')
    film.set_editor_property('sensor_width',13.5)
    film.set_editor_property('sensor_height',24.)
    lens.set_editor_property('filmback',film)
    limits=lens.get_editor_property('lens_settings')
    limits.set_editor_property('min_focal_length',8.)
    lens.set_editor_property('lens_settings',limits)
    focus=lens.get_editor_property('focus_settings')
    focus.set_editor_property('focus_method',u.CameraFocusMethod.DISABLE)
    lens.set_editor_property('focus_settings',focus)
    if live:
        pp=lens.get_editor_property('post_process_settings')
        for k,v in [('auto_exposure_bias',-1.35),('motion_blur_amount',.18),('bloom_intensity',.38)]:
            pp.set_editor_property('override_'+k,True)
            pp.set_editor_property(k,v)
        lens.set_editor_property('post_process_settings',pp)
    seq=u.AssetToolsHelpers.get_asset_tools().create_asset(shot.split('/')[-1],'/Game/Culpeper',u.LevelSequence,u.LevelSequenceFactoryNew())
    seq.set_display_rate(u.FrameRate(30,1))
    seq.set_playback_start(0);seq.set_playback_end(1225)
    binding=seq.add_possessable(native)
    lens_binding=seq.add_possessable(lens)
    lens_binding.set_parent(binding)
    cut=section(seq.add_track(u.MovieSceneCameraCutTrack))
    cut.set_camera_binding_id(seq.get_binding_id(binding))
    time=prop(seq.add_possessable(usd),'Time')
    key(time,0,0);key(time,1224,1224)
    channels=section(binding.add_track(u.MovieScene3DTransformTrack)).get_channels_by_type(u.MovieSceneScriptingDoubleChannel)
    assert len(channels)>=9
    focal=prop(lens_binding,'CurrentFocalLength')
    prev=None
    for i,pose in enumerate(poses):
        m=pose['matrix']
        if live:
            def smooth(knots):
                t=i/30
                for (a,x),(b,y) in zip(knots,knots[1:]):
                    if a<=t<=b:
                        f=(t-a)/(b-a)
                        return x+(y-x)*f*f*(3-2*f)
                return 0.
            yaw=math.radians(smooth([(0,0),(1,-4),(3,1),(4,0),(5,7),(6,0),(8,-9),(12,-12),(16,-10),(18,-6),(19.5,0),(21,-5),(23,0),(24,-6),(26,-4),(27,0),(28,7),(29,0),(31,-6),(33,0),(35,7),(37,4),(39,9),(41,7)]))
            m=m[:]
            for j in [0,4,8]:
                x,z=m[j],m[j+2]
                m[j]=math.cos(yaw)*x-math.sin(yaw)*z
                m[j+2]=math.sin(yaw)*x+math.cos(yaw)*z
            m[13]-=smooth([(0,.02),(4,.04),(5,.09),(8,.035),(24,.035),(26,0),(30,.04),(41,.03)])
        p=loc+direction([m[12+j]-first[12+j] for j in range(3)])*100.
        r=u.MathLibrary.make_rot_from_xz(direction([-v for v in m[8:11]]),direction(m[4:7]))
        angles=[r.roll,r.pitch,r.yaw]
        if prev:angles=[a+360*round((b-a)/360) for a,b in zip(angles,prev)]
        prev=angles
        for ch,val in zip(channels,[p.x,p.y,p.z]+angles+[1,1,1]):key(ch,i,val)
        key(focal,i,12/math.tan(math.radians(pose['fov'])*.5))
    levels.save_current_level()
    assets.save_loaded_asset(seq,False)
    if not preview and not live: u.LevelSequenceEditorBlueprintLibrary.open_level_sequence(seq)
    u.log(f'Culpeper ready. Render {shot} at 720 x 1280, 30 fps.')
setup()
