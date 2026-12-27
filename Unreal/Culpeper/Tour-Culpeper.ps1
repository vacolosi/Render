param(
  [ValidateSet('Build','Render','Compare')][string]$Step,
  [string]$Studio = 'H:/My Drive/Animation/Meridian Studio',
  [string]$Original = "$env:USERPROFILE/Downloads/IMG_7787.MOV",
  [string]$Encoder = "$env:TEMP/animation-set001-build/encoder/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe",
  [string]$Editor = "C:/Program Files/Epic Games/UE_5.9/Engine/Binaries/Win64/UnrealEditor.exe"
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  if ($Step -eq 'Compare') {
    if (!(Test-Path $Encoder)) {$Encoder=(Get-Command ffmpeg).Source}
    python Tools/grade.py
    if ($LASTEXITCODE) {throw 'Colour transform failed'}
    python Tools/compare_tour.py $Original Saved/PhoneWalk $Studio --ffmpeg $Encoder
    if ($LASTEXITCODE) {throw 'Side-by-side export failed'}
    python Tools/three_way.py $Original "$Studio/Culpeper-Night.mp4" Saved/PhoneWalk "$Studio/Culpeper-Three-Way.mp4" --ffmpeg $Encoder --review
    if ($LASTEXITCODE) {throw 'Three-way export failed'}
  } elseif ($Step) {
    $Script=if ($Step -eq 'Build') {'live.py'} else {'tour.py'}
    if ($Step -eq 'Render' -and (Get-ChildItem Saved/PhoneWalk -ErrorAction SilentlyContinue)){throw 'Archive the previous render before starting a new take'}
    $Params='"'+$PSScriptRoot+'/Culpeper.uproject" -ExecutePythonScript="'+$PSScriptRoot+'/Tools/'+$Script+'" -Unattended -NoSplash -NoSound -CoreLimit=4 -NoLiveCoding -RenderOffscreen -NoBackgroundThrottling'
    $Process=Start-Process -FilePath $Editor -ArgumentList $Params -WindowStyle Hidden -Wait -PassThru
    if ($Process.ExitCode -or (Select-String Saved/Logs/Culpeper.log -Pattern 'LogPython: Error|Fatal error' -Quiet)){throw 'Check Saved/Logs/Culpeper.log'}
  } else {throw 'Choose Build, Render or Compare'}
} finally {Pop-Location}
