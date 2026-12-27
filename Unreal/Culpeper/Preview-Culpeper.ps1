param([string]$Editor = "C:/Program Files/Epic Games/UE_5.9/Engine/Binaries/Win64/UnrealEditor.exe")
$ErrorActionPreference = "Stop"
if (!(Test-Path "$PSScriptRoot/Content/Culpeper/BarCheck.uasset")) {throw "Build the BarCheck preview sequence first."}
& $Editor "$PSScriptRoot/Culpeper.uproject" /Game/Culpeper/PubPreview "-ExecutePythonScript=$PSScriptRoot/Tools/show_preview.py" -CoreLimit=4
