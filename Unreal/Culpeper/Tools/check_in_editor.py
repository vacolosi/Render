"""Build the pub in a fresh project and check frame 150 in a dedicated editor run."""
from pathlib import Path
import runpy
import unreal as u

tools = Path(__file__).resolve().parent
root = tools.parent
def finished(executor, success):
    frames = root / 'Saved' / 'LightTests' / '150'
    complete = all((frames / f'UE_{i:04}.png').is_file() for i in range(150,153))
    u.log(f'Culpeper test finished success={success}, frames={complete}')
    if success and complete:
        u.SystemLibrary.quit_editor()

if not (root / 'Content/Culpeper/PubPreview.umap').exists():
    runpy.run_path(str(tools / 'setup.py'),init_globals={'BAR_PREVIEW':True})
else:
    u.get_editor_subsystem(u.LevelEditorSubsystem).load_level('/Game/Culpeper/PubPreview')
for actor in u.get_editor_subsystem(u.EditorActorSubsystem).get_all_level_actors():
    if actor.get_actor_label() == 'Culpeper | Phone camera':
        cam = actor.get_cine_camera_component()
        pp = cam.get_editor_property('post_process_settings')
        pp.set_editor_property('override_auto_exposure_bias', True)
        pp.set_editor_property('auto_exposure_bias', -1.6)
        pp.set_editor_property('override_motion_blur_amount', True)
        pp.set_editor_property('motion_blur_amount', 0.12)
        cam.set_editor_property('post_process_settings', pp)
u.get_editor_subsystem(u.LevelEditorSubsystem).save_current_level()
u.EditorPythonScripting.set_keep_python_script_alive(True)
test = runpy.run_path(str(tools / 'render.py'),init_globals={'BAR_PREVIEW':True,'CULPEPER_TEST_FRAME':150})
executor = test['culpeper_executor']
executor.on_executor_finished_delegate.add_callable(finished)
