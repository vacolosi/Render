param([switch]$Audit)
$ErrorActionPreference='Stop'
$project=if($env:MERIDIAN_PROJECT){$env:MERIDIAN_PROJECT}else{"$env:USERPROFILE/Unreal Projects/Culpeper"}
$editor="$env:ProgramFiles/Epic Games/UE_5.9/Engine/Binaries/Win64/UnrealEditor.exe"
if (!(Test-Path "$project/Content/Culpeper/Live.umap")){throw 'Build the Live level before linking.'}
$scriptPath="$PSScriptRoot/Unreal/Culpeper/Tools/studio_link.py"
$params=@("$project/Culpeper.uproject",'/Game/Culpeper/Live',"-ExecutePythonScript=$scriptPath",'-CoreLimit=4','-NoLiveCoding')
$env:MERIDIAN_AUDIT=if($Audit){'1'}else{'0'}
if($Audit){$params[1]="/Engine/Maps/Entry";$params+=@('-Unattended','-RenderOffscreen','-NoSound','-NoBackgroundThrottling')}
& $editor @params
