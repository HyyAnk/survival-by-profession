# Remote render bench (Survival by Profession). Run on the rented PC: double-click RUN_ME.bat (or
#   powershell -ExecutionPolicy Bypass -File bench.ps1 [-Workers 1,2,4])
# Installs portable Node + ffmpeg into .\tools if missing (nothing system-wide), renders the same ~90 s block with
# several worker counts, samples CPU / GPU / RAM while it runs, compares each result with the home PC render
# (ref.mp4: SSIM / PSNR + stream settings) and writes report.txt. Send report.txt back.
param([int[]]$Workers = @(1, 2, 4), [switch]$NoRender)
$Workers = @($Workers | ForEach-Object { [Math]::Max(1, [Math]::Min(4, $_)) } | Select-Object -Unique)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Kit = $PSScriptRoot
$Proj = Join-Path $Kit 'project'
$Tools = Join-Path $Kit 'tools'
$Out = Join-Path $Kit 'out'
$Report = Join-Path $Kit 'report.txt'
New-Item -ItemType Directory -Force $Tools, $Out | Out-Null
$cfg = Get-Content (Join-Path $Kit 'kit.json') -Raw | ConvertFrom-Json
Set-Content -Path $Report -Value "SBP remote render bench  $(Get-Date -Format 'yyyy-MM-dd HH:mm')" -Encoding UTF8

function Say([string]$s) { $l = '[{0:HH:mm:ss}] {1}' -f (Get-Date), $s; Write-Host $l; Add-Content -Path $Report -Value $l -Encoding UTF8 }

# ---------------------------------------------------------------- machine
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem
Say "CPU: $($cpu.Name.Trim()) | $($cpu.NumberOfCores) cores / $($cpu.NumberOfLogicalProcessors) threads"
Say ("RAM: {0:N1} GB | OS: {1} {2}" -f ($os.TotalVisibleMemorySize / 1MB), $os.Caption, $os.Version)
$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($smi) { Say ("GPU: " + (& nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader)) } else { Say 'GPU: nvidia-smi not found' }
try {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  Invoke-WebRequest 'https://speed.cloudflare.com/__down?bytes=50000000' -OutFile (Join-Path $Out 'dl.bin') -UseBasicParsing
  Say ("Download speed: {0:N0} Mbit/s" -f (400 / $sw.Elapsed.TotalSeconds))
  Remove-Item (Join-Path $Out 'dl.bin') -Force
} catch { Say "Download speed test failed: $($_.Exception.Message)" }

# ---------------------------------------------------------------- tools (portable, inside the kit)
function Get-Zip([string]$url, [string]$name) {
  $zip = Join-Path $Tools "$name.zip"; $dst = Join-Path $Tools $name
  if (-not (Test-Path $dst)) {
    Say "download $url"
    Invoke-WebRequest $url -OutFile $zip -UseBasicParsing
    Expand-Archive $zip -DestinationPath $dst -Force
    Remove-Item $zip -Force
  }
  return $dst
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  $ver = $cfg.node
  try { Invoke-WebRequest "https://nodejs.org/dist/$ver/" -Method Head -UseBasicParsing | Out-Null }
  catch { $ver = ((Invoke-RestMethod 'https://nodejs.org/dist/index.json') | Where-Object { $_.lts } | Select-Object -First 1).version }
  $d = Get-Zip "https://nodejs.org/dist/$ver/node-$ver-win-x64.zip" "node-$ver"
  $env:Path = (Get-ChildItem $d -Directory | Select-Object -First 1).FullName + ';' + $env:Path
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  try { $d = Get-Zip 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' 'ffmpeg' }
  catch { $d = Get-Zip 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip' 'ffmpeg' }
  $env:Path = (Get-ChildItem $d -Recurse -Filter ffmpeg.exe | Select-Object -First 1).DirectoryName + ';' + $env:Path
}
Say "node $(node -v) | $((& ffmpeg -hide_banner -version | Select-Object -First 1))"
$enc = (& ffmpeg -hide_banner -encoders 2>$null | Select-String 'nvenc' | ForEach-Object { ($_ -split '\s+')[2] }) -join ', '
Say "ffmpeg NVENC encoders: $enc"

# Font check 1 (Windows installed fonts, runs even with -NoRender): H2Hand requires local Segoe Print
Add-Type -AssemblyName System.Drawing
$hasSegoePrint = (New-Object System.Drawing.Text.InstalledFontCollection).Families.Name -contains 'Segoe Print'
if ($hasSegoePrint) {
  Say 'Font H2Hand (Segoe Print): OK (installed in Windows)'
} else {
  Say 'STOP: MISSING FONT H2Hand (Segoe Print)! Notes/boards/text-fit would silently fall back to system sans-serif. Install segoepr.ttf + segoeprb.ttf on this PC.'
  exit 2
}

if ($NoRender) { Say 'NoRender: tools + font ready, stopping before the renders'; exit 0 }
$env:HF_SEGMENTED_CAPTURE = 'true'
$env:FFMPEG_PROCESS_TIMEOUT_MS = '3600000'
$HF = $cfg.hyperframes

function Render([string]$comp, [string]$file, [int]$w, [string]$log) {
  # npx under cmd: PowerShell 5.1 turns native stderr into errors, so let cmd write the log
  $line = "npx -y $HF render `"$Proj`" --composition $comp -o `"$file`" --quality $($cfg.quality) --workers $w --gpu > `"$log`" 2>&1"
  $p = Start-Process -FilePath cmd.exe -ArgumentList '/c', $line -NoNewWindow -PassThru -Wait
  return $p.ExitCode
}
function Frames([string]$f) { [int](& ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 $f) }
function StreamInfo([string]$f) { (& ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,profile,level,pix_fmt,width,height,r_frame_rate,has_b_frames -of csv=p=0 $f) -join '' }

# ---------------------------------------------------------------- warm-up (downloads the hyperframes package + Chrome once)
Say 'warm-up: 2 s render (first run downloads hyperframes + Chrome)'
$sw = [Diagnostics.Stopwatch]::StartNew()
$rc = Render '_warm.html' (Join-Path $Out 'warm.mp4') 1 (Join-Path $Out 'warm.log')
Say ("warm-up exit {0} in {1:N0} s" -f $rc, $sw.Elapsed.TotalSeconds)
if ($rc -ne 0) { Say 'STOP: warm-up failed - send out\warm.log too'; exit 1 }

# Font check 2 (real Chrome document.fonts.check after warm-up guarantees Chrome is present)
$fontScript = Join-Path $Kit 'check-font.mjs'
if (Test-Path $fontScript) {
  $fcOut = & node $fontScript 2>&1
  $fcExit = $LASTEXITCODE
  Say ($fcOut -join ' ')
  if ($fcExit -ne 0) { Say 'STOP: Chrome document.fonts.check failed for H2Hand (Segoe Print) — aborting bench so renders never silently fall back!'; exit 2 }
}

# ---------------------------------------------------------------- the block, per worker count
$ref = Join-Path $Kit 'ref.mp4'
$refInfo = if (Test-Path $ref) { StreamInfo $ref } else { '' }
if (Test-Path (Join-Path $Kit 'ref_home.txt')) { Say ((Get-Content (Join-Path $Kit 'ref_home.txt') -Raw).Trim()) }
Say ("block: {0} frames ({1:N1}-{2:N1} s of {3}), quality {4}" -f $cfg.frames, $cfg.from_s, $cfg.to_s, $cfg.episode, $cfg.quality)
$results = @()
foreach ($w in $Workers) {
  $file = Join-Path $Out "w$w.mp4"; $log = Join-Path $Out "w$w.log"; $mon = Join-Path $Out "w$w.monitor.csv"
  # sampler: CPU %, free RAM, GPU %, VRAM every 3 s while the render runs
  $job = Start-Job -ArgumentList $mon -ScriptBlock {
    param($mon)
    'time,cpu_pct,ram_free_gb,gpu_pct,vram_used_mb' | Set-Content $mon
    while ($true) {
      $c = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
      $r = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB, 1)
      $g = (& nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader,nounits 2>$null) -replace ' ', ''
      "{0:HH:mm:ss},{1},{2},{3}" -f (Get-Date), $c, $r, $g | Add-Content $mon
      Start-Sleep -Seconds 3
    }
  }
  $env:HF_SEGMENT_FRAMES = [string][math]::Max(30, [math]::Ceiling([int]$cfg.frames / $w))  # hyperframes gives each worker one SEGMENT (default 3000 frames): split the block into $w segments
  Say "render: $w workers ($env:HF_SEGMENT_FRAMES-frame segments) ..."
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $rc = Render '_bench.html' $file $w $log
  $sec = $sw.Elapsed.TotalSeconds
  Stop-Job $job; Remove-Job $job -Force
  if ($rc -ne 0 -or -not (Test-Path $file)) { Say "  FAILED (exit $rc) after $([int]$sec) s - see out\w$w.log"; continue }
  $n = Frames $file
  $m = Import-Csv $mon
  $avg = { param($k) if ($m.Count) { [math]::Round(($m | ForEach-Object { [double]$_.$k } | Measure-Object -Average).Average) } else { 'n/a' } }
  $minRam = if ($m.Count) { ($m | ForEach-Object { [double]$_.ram_free_gb } | Measure-Object -Minimum).Minimum } else { 'n/a' }
  $maxV = if ($m.Count) { ($m | ForEach-Object { [double]$_.vram_used_mb } | Measure-Object -Maximum).Maximum } else { 'n/a' }
  $line = "  {0} workers: {1} frames in {2:N1} s = {3:N2} fps | CPU avg {4}% | GPU avg {5}% | VRAM max {6} MB | RAM free min {7} GB" -f $w, $n, $sec, ($n / $sec), (& $avg 'cpu_pct'), (& $avg 'gpu_pct'), $maxV, $minRam
  if ($n -ne [int]$cfg.frames) { $line += "  !! expected $($cfg.frames) frames" }
  Say $line
  if (Test-Path $ref) {
    $q = & cmd /c "ffmpeg -hide_banner -nostats -i `"$file`" -i `"$ref`" -lavfi `"[0:v][1:v]ssim;[0:v][1:v]psnr`" -f null - 2>&1" | Select-String 'SSIM|PSNR' | ForEach-Object { $_.Line -replace '^\[Parsed_\w+ @ [^\]]+\] ', '' }
    Say ("  vs home render: " + ($q -join ' | '))
    $si = StreamInfo $file
    Say ("  stream settings " + $(if ($si -eq $refInfo) { 'SAME as home (blocks can be joined by stream copy)' } else { "DIFFER: here $si / home $refInfo" }))
  }
  $results += [pscustomobject]@{ workers = $w; fps = [math]::Round($n / $sec, 2) }
}
if ($results.Count) {
  $best = $results | Sort-Object fps -Descending | Select-Object -First 1
  $full = 56000 / $best.fps / 60
  Say ("BEST: {0} workers, {1} fps -> a 31-min episode (~56,000 frames) in about {2:N0} min" -f $best.workers, $best.fps, $full)
}
Say "done. Send back: $Report"
