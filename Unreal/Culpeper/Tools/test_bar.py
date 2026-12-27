"""Render three frames at the illuminated bar, separate from the final movie."""
from pathlib import Path
import runpy

culpeper_test = runpy.run_path(
    str(Path(__file__).with_name("render.py")),
    init_globals={"CULPEPER_TEST_FRAME": 150},
)
