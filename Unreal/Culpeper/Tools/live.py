from pathlib import Path
import runpy,unreal as u
tools=Path(__file__).resolve().parent
runpy.run_path(str(tools/'setup.py'),init_globals={'LIVE':True})
