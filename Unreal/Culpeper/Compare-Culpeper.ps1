param(
  [string]$Original = "$env:USERPROFILE/Downloads/IMG_7787.MOV",
  [string]$Studio = "H:/My Drive/Animation/Meridian Studio",
  [string]$Encoder = "$env:TEMP/animation-set001-build/encoder/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
)
$ErrorActionPreference="Stop"
if (!(Test-Path -LiteralPath $Encoder)) { $Encoder=(Get-Command ffmpeg -ErrorAction Stop).Source }
$Render=Join-Path $Studio "Culpeper-Night.mp4"
foreach ($InputFile in @($Original,$Render)) {
  if (!(Test-Path -LiteralPath $InputFile -PathType Leaf)) {throw "Missing input $InputFile"}
}
$Output=Join-Path $Studio "Culpeper-Three-Way.mp4"
if (Test-Path -LiteralPath $Output) {throw "Comparison already exists at $Output"}
python "$PSScriptRoot/Tools/three_way.py" $Original $Render "$PSScriptRoot/Saved/PhoneWalk" $Output --ffmpeg $Encoder
if ($LASTEXITCODE) {throw "Three-way comparison did not complete"}
