param([string]$Editor)
$ErrorActionPreference='Stop'
$Project=Join-Path $PSScriptRoot 'Culpeper.uproject'
if (!$Editor) {
  $Installed=Get-ItemProperty 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.*' -ErrorAction SilentlyContinue |Sort-Object {[version]$_.PSChildName} -Descending
  foreach ($Item in $Installed){
    $Candidate=Join-Path $Item.InstalledDirectory 'Engine/Binaries/Win64/UnrealEditor.exe'
    if(Test-Path -LiteralPath $Candidate){$Editor=$Candidate;break}
  }
}
if (!$Editor) {
  $Editor=(Get-ChildItem 'C:/Program Files/Epic Games/UE_5.*/Engine/Binaries/Win64/UnrealEditor.exe' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
}
if (!$Editor){throw "Unreal Editor is missing. Install Unreal Engine 5 from Epic Games Launcher first."}
if (Test-Path "$PSScriptRoot/Content/Culpeper/Pub.umap"){
  & $Editor $Project '/Game/Culpeper/Pub' -log
} else {
  & $Editor $Project ("-ExecutePythonScript=" + "$PSScriptRoot/Tools/setup.py") -log
}
