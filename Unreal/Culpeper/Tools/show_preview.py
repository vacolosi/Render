"""Open the existing test sequence at the camera-matched shot."""
import unreal as u
u.EditorPythonScripting.set_keep_python_script_alive(True)
editor = u.LevelSequenceEditorBlueprintLibrary
editor.open_level_sequence(u.load_asset('/Game/Culpeper/BarCheck'))
editor.set_current_time(150)
editor.set_lock_camera_cut_to_viewport(True)
