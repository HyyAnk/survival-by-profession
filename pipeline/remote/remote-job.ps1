# Render-cache blocks on the rented PC (2026-11-19). Started by the home PC (pipeline/remote/remote-blocks.mjs) as an
# Interactive scheduled task, i.e. inside the owner's Remote Desktop session (the SSH session = Windows session 0 hangs
# with many Chrome workers). Job folder: project.zip (the built project without sound) + job.json. Writes progress.txt:
#   START | DONE <file> <frames> <seconds> | FAIL <file> <reason> | ALL DONE
param([Parameter(Mandatory = $true)][string]$Job)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Prog = Join-Path $Job 'progress.txt'
function P([string]$s) { Add-Content -Path $Prog -Value $s -Encoding UTF8; Write-Host $s }
try {
  $cfg = Get-Content (Join-Path $Job 'job.json') -Raw | ConvertFrom-Json
  $workers = [Math]::Max(1, [Math]::Min(4, [int]$cfg.workers))
  # ---- tools: portable Node + ffmpeg in C:\sbp\tools (from the bench kit, else downloaded once)
  $Tools = 'C:\sbp\tools'
  if (-not (Test-Path $Tools) -and (Test-Path 'C:\sbp\bench-kit\tools')) { Copy-Item 'C:\sbp\bench-kit\tools' $Tools -Recurse }
  New-Item -ItemType Directory -Force $Tools | Out-Null
  $node = Get-ChildItem $Tools -Recurse -Filter node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $node) {
    $ver = $cfg.node
    $zip = Join-Path $Tools 'node.zip'
    Invoke-WebRequest "https://nodejs.org/dist/$ver/node-$ver-win-x64.zip" -OutFile $zip -UseBasicParsing
    Expand-Archive $zip -DestinationPath $Tools -Force; Remove-Item $zip
    $node = Get-ChildItem $Tools -Recurse -Filter node.exe | Select-Object -First 1
  }
  $ff = Get-ChildItem $Tools -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $ff) {
    $zip = Join-Path $Tools 'ffmpeg.zip'
    Invoke-WebRequest 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip' -OutFile $zip -UseBasicParsing
    Expand-Archive $zip -DestinationPath $Tools -Force; Remove-Item $zip
    $ff = Get-ChildItem $Tools -Recurse -Filter ffmpeg.exe | Select-Object -First 1
  }
  $env:Path = "$($node.DirectoryName);$($ff.DirectoryName);$env:Path"

  # ---- project
  $Proj = Join-Path $Job 'project'
  $Out = Join-Path $Job 'out'
  if (Test-Path (Join-Path $Job 'project.zip')) {
    if (Test-Path $Proj) { Remove-Item $Proj -Recurse -Force }
    Expand-Archive (Join-Path $Job 'project.zip') -DestinationPath $Proj -Force
    Remove-Item (Join-Path $Job 'project.zip') -Force
  }
  New-Item -ItemType Directory -Force $Out | Out-Null
  $env:HF_SEGMENTED_CAPTURE = 'true'
  $env:FFMPEG_PROCESS_TIMEOUT_MS = '3600000'
  P "START $(Get-Date -Format s) workers=$workers blocks=$($cfg.blocks.Count)"

  foreach ($b in $cfg.blocks) {
    $file = Join-Path $Out $b.file
    $seg = [math]::Min(3000, [math]::Max(30, [math]::Ceiling([int]$b.frames / $workers)))
    $env:HF_SEGMENT_FRAMES = [string]$seg
    $ok = $false
    for ($try = 1; $try -le 2 -and -not $ok; $try++) {
      $log = Join-Path $Out ($b.file + ".try$try.log")
      $gpu = if ($cfg.gpu) { '--gpu' } else { '' }
      $line = "npx -y $($cfg.hf) render `"$Proj`" --composition $($b.name) -o `"$file`" --quality $($cfg.quality) --workers $workers $gpu > `"$log`" 2>&1"
      $sw = [Diagnostics.Stopwatch]::StartNew()
      $p = Start-Process -FilePath cmd.exe -ArgumentList '/c', $line -NoNewWindow -PassThru -Wait
      $n = if (Test-Path $file) { [int](& ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 $file) } else { 0 }
      if ($p.ExitCode -eq 0 -and $n -eq [int]$b.frames) { $ok = $true; P ("DONE {0} {1} {2:N1}" -f $b.file, $n, $sw.Elapsed.TotalSeconds) }
      elseif ($try -eq 2) { P "FAIL $($b.file) exit=$($p.ExitCode) frames=$n/$($b.frames) log=$log"; exit 1 }
    }
  }
  P 'ALL DONE'
} catch { P "FAIL job $($_.Exception.Message)"; exit 1 }
