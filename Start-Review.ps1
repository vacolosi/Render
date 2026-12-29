$ErrorActionPreference='Stop'
$project=if($env:MERIDIAN_PROJECT){$env:MERIDIAN_PROJECT}else{"$env:USERPROFILE/Unreal Projects/Culpeper"}
$env:PYTHONPATH="$project/Saved/AnalysisLib;$env:PYTHONPATH"
python "$PSScriptRoot/review/server.py" --open
