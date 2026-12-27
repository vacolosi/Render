from pathlib import Path
import runpy,unreal as u
tools=Path(__file__).resolve().parent
def finished(executor,success):
    u.log(f'Tour completion {success}')
    u.SystemLibrary.quit_editor()
u.EditorPythonScripting.set_keep_python_script_alive(True)
u.get_editor_subsystem(u.LevelEditorSubsystem).load_level('/Game/Culpeper/Live')
args={'LIVE':True}
test=runpy.run_path(str(tools/'render.py'),init_globals=args)
executor=test['culpeper_executor']
executor.on_executor_finished_delegate.add_callable(finished)
# Inspect evaluated bones in the play world while Movie Render Queue advances.
seen=set()
def sample(delta):
    try:
        world=u.get_editor_subsystem(u.UnrealEditorSubsystem).get_game_world()
        if not world:return
        stages=u.GameplayStatics.get_all_actors_of_class(world,u.UsdStageActor)
        if not stages:return
        stage=stages[0]
        t=stage.get_time()
        bucket=int(t/60)
        if bucket in seen:return
        seen.add(bucket)
        results=[]
        for j in range(13):
            path=f'/Culpeper/People/Guest{j:03d}'
            mesh=stage.get_generated_component(path+'/Skeleton')
            if not isinstance(mesh,u.SkeletalMeshComponent):mesh=stage.get_generated_component(path)
            if isinstance(mesh,u.SkeletalMeshComponent):
                bone=mesh.get_bone_name(12)
                pos=mesh.get_socket_location(bone)
                results.append([j,round(pos.x,3),round(pos.y,3),round(pos.z,3)])
        u.log(f'CastCheck time={t} groups={len(results)} {results}')
    except Exception as e:
        u.log_warning('CastCheck '+str(e))
        u.unregister_slate_post_tick_callback(tick)
tick=u.register_slate_post_tick_callback(sample)
