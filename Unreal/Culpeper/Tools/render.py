"""Launch from Unreal Editor with Tools > Execute Python Script after setup.py."""
from pathlib import Path
import unreal as u

PROJECT = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
MAP = "/Game/Culpeper/Pub.Pub"
SHOT = "/Game/Culpeper/PhoneWalk.PhoneWalk"

if globals().get("BAR_PREVIEW"):
    MAP = "/Game/Culpeper/PubPreview.PubPreview"
    SHOT = "/Game/Culpeper/BarCheck.BarCheck"

if globals().get("LIVE"):
    MAP = "/Game/Culpeper/Live.Live"
    SHOT = "/Game/Culpeper/Tour.Tour"

def render(test_frame=None):
    if test_frame is not None and not 0 <= test_frame < 1225:
        raise ValueError("Test frame must be between 0 and 1224")
    for asset in (MAP, SHOT):
        if not u.EditorAssetLibrary.does_asset_exist(asset):
            raise RuntimeError(f"Missing {asset}. Complete Tools/setup.py first.")
    subsystem = u.get_editor_subsystem(u.MoviePipelineQueueSubsystem)
    queue = subsystem.get_queue()
    if subsystem.is_rendering() or queue.get_jobs():
        raise RuntimeError("The render queue is in use. Existing jobs were left untouched.")
    output = PROJECT / "Saved" / "PhoneWalk"
    if test_frame is not None:
        output = PROJECT / "Saved" / "LightTests" / str(test_frame)
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        raise FileExistsError(f"Previous output exists in {output}. Keep it separate from this take.")
    job = queue.allocate_new_job(u.MoviePipelineExecutorJob)
    job.job_name = "The Culpeper - PhoneWalk"
    job.map = u.SoftObjectPath(MAP)
    job.sequence = u.SoftObjectPath(SHOT)
    config = job.get_configuration()
    config.find_or_add_setting_by_class(u.MoviePipelineDeferredPassBase)
    config.find_or_add_setting_by_class(u.MoviePipelineImageSequenceOutput_PNG)
    settings = config.find_or_add_setting_by_class(u.MoviePipelineOutputSetting)
    settings.output_directory = u.DirectoryPath(path=output.as_posix())
    settings.file_name_format = "UE_{frame_number}"
    settings.zero_pad_frame_numbers = 4
    settings.output_resolution = u.IntPoint(720, 1280)
    settings.use_custom_frame_rate = True
    settings.output_frame_rate = u.FrameRate(30, 1)
    settings.use_custom_playback_range = test_frame is not None
    if test_frame is not None:
        settings.custom_start_frame = test_frame
        settings.custom_end_frame = min(test_frame + 3, 1225)
    aa = config.find_or_add_setting_by_class(u.MoviePipelineAntiAliasingSetting)
    aa.engine_warm_up_count = 48
    aa.render_warm_up_count = 16
    aa.temporal_sample_count = 2 if globals().get("LIVE") else 4
    aa.spatial_sample_count = 1
    return subsystem.render_queue_with_executor(u.MoviePipelinePIEExecutor)

culpeper_executor = render(globals().get("CULPEPER_TEST_FRAME"))
