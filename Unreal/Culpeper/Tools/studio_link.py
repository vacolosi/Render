"""Local, allowlisted editor transport and timed scene probes. No remote code execution."""
from pathlib import Path
import json,time,os,math
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
bus=root/'Saved'/'Review'
bus.mkdir(exist_ok=True)
if os.environ.get('MERIDIAN_AUDIT')=='1':
    u.get_editor_subsystem(u.LevelEditorSubsystem).load_level('/Game/Culpeper/Live')
editor=u.LevelSequenceEditorBlueprintLibrary
import runpy
take=runpy.run_path(str(Path(__file__).with_name('camera_take.py')))
asset_path='/Game/Culpeper/Tour'
try:
    if (bus/'report.json').exists():asset_path=take['build'](bus)
except Exception as exc:u.log_warning('Meridian take: '+str(exc))
seq=u.load_asset(asset_path)
assert seq, 'Tour missing'
editor.open_level_sequence(seq)
editor.set_lock_camera_cut_to_viewport(True)
actors=u.get_editor_subsystem(u.EditorActorSubsystem).get_all_level_actors()
stage=next(a for a in actors if isinstance(a,u.UsdStageActor))
camera=next(a for a in actors if a.get_actor_label()=='Culpeper | Phone camera')
lens=camera.get_cine_camera_component()
world=u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
def publish(name,data):
    path=bus/name
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data))
    tmp.replace(path)
def source_frame(j):
    if j>=240:return j
    def difference(i):
        arc=i/165 if i<165 else 1+(i-165)/75
        return abs(i-7.5*(1-math.cos(math.pi*arc))-j)
    return min(range(241),key=difference)
def jump(frame):
    editor.set_current_time(max(0,min(1224,int(frame))))
    # Let the following editor ticks evaluate the camera and the USD time track.
def sample(frame):
    point=lens.get_world_location()
    fwd=lens.get_forward_vector()
    row=dict(frame=frame,take=asset_path,time=stage.get_time(),camera=[point.x,point.y,point.z],groups=0,bones=[])
    for i in range(13):
        path=f'/Culpeper/People/Guest{i:03d}'
        mesh=stage.get_generated_component(path+'/Skeleton')
        if not isinstance(mesh,u.SkeletalMeshComponent):mesh=stage.get_generated_component(path)
        if isinstance(mesh,u.SkeletalMeshComponent):
            row['groups']+=1
            row['bones'].append([[round(v,2) for v in (p.x,p.y,p.z)] for p in
                (mesh.get_socket_location(mesh.get_bone_name(j)) for j in [2,12,22,41,53])])
    try:
        hit=u.SystemLibrary.line_trace_single(world,point,point+fwd*35,u.TraceTypeQuery.TRACE_TYPE_QUERY1,True,[camera],u.DrawDebugTrace.NONE,True)
        row['nearHit']=hit is not None
    except Exception as exc:row['traceError']=str(exc)
    return row
audit=os.environ.get('MERIDIAN_AUDIT')=='1'
steps=list(range(0,1225,15))+[1224] if audit else []
rows=[]
last=0
start=time.time()
deadline=None
pending=None
delay=0
def finish_audit():
    # Dedicated unsaved audit world only. Unload the USD translator while editor services still exist.
    global stage,camera,lens,world,actors,seq
    editor.pause()
    editor.set_lock_camera_cut_to_viewport(False)
    editor.close_level_sequence()
    stage.set_root_layer('')
    actors=[]
    stage=camera=lens=world=seq=None
    u.get_editor_subsystem(u.LevelEditorSubsystem).load_level('/Engine/Maps/Entry')
    u.SystemLibrary.collect_garbage()
    u.log('Meridian detached USD stage')
    u.SystemLibrary.quit_editor()

def tick(delta):
    global pending,delay,last,audit,deadline,start
    try:
        if audit:
            if delay>0:
                delay-=1
                return
            if pending is not None:
                rows.append(sample(pending))
                publish('probes.json',rows)
            if not steps:
                u.log('Meridian audit complete')
                audit=False
                start=time.time()
                deadline=start+18
                return
            pending=steps.pop(0)
            jump(pending)
            delay=2
            return
        if deadline and time.time()>deadline:
            u.unregister_slate_post_tick_callback(handle)
            finish_audit()
            return
        path=bus/'request.json'
        if path.exists() and path.stat().st_mtime>start:
            req=json.loads(path.read_text())
            start=path.stat().st_mtime
            op=req['op']
            if op=='seek':editor.pause();jump(source_frame(req['frame']))
            elif op=='play':editor.play()
            elif op=='pause':editor.pause()
            elif op=='lens':lens.set_current_focal_length(max(9.,min(65.,float(req['mm']))))
        if time.time()-last>.35:
            last=time.time()
            publish('editor.json',dict(at=last,frame=editor.get_current_time(),playing=editor.is_playing()))
    except Exception as exc:
        u.log_error('Meridian bridge: '+str(exc))
        publish('error.json',dict(at=time.time(),message=str(exc)))
        u.unregister_slate_post_tick_callback(handle)
        if audit or deadline:finish_audit()
u.EditorPythonScripting.set_keep_python_script_alive(True)
handle=u.register_slate_post_tick_callback(tick)
