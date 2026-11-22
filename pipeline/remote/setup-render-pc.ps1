# Set up a rented Windows PC as a render machine (Survival by Profession, 2026-11-19).
# Run ON THE RENTED PC (double-click SETUP_RENDER_PC.bat). It needs admin rights; it asks for them.
#  1. OpenSSH Server, key login only (the home PC's public key below), port 22 open ONLY to the Tailscale network
#  2. Tailscale joined with a tagged auth key you paste (made in the Tailscale admin console), so the home PC can reach it
#     without the provider opening a port; the policy lets home -> this PC on port 22 only, never this PC -> home
#  3. no sleep while plugged in
# Writes setup-report.txt next to this file. A blank machine each rental = run this again (~5 min).
param([string]$AuthKey = '')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$HomeKey = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILwPO0Jhx0Ua9mDf+ecr/WnP5YYB7QDCY+wLp8lNabfV sbp-home-render'
$Here = $PSScriptRoot
$Report = Join-Path $Here 'setup-report.txt'

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
  try { Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"" -Wait; exit 0 }
  catch { Write-Host 'STOP: this account cannot get admin rights (UAC refused or not an administrator). Tell Claude.' -ForegroundColor Red; Read-Host 'Enter to close'; exit 1 }
}
Set-Content -Path $Report -Value "SBP render PC setup  $(Get-Date -Format 'yyyy-MM-dd HH:mm')  user=$env:USERNAME  computer=$env:COMPUTERNAME" -Encoding UTF8
function Say([string]$s) { $l = '[{0:HH:mm:ss}] {1}' -f (Get-Date), $s; Write-Host $l; Add-Content -Path $Report -Value $l -Encoding UTF8 }

# ---------------------------------------------------------------- 1. OpenSSH Server
$sshd = Get-Service sshd -ErrorAction SilentlyContinue
if (-not $sshd) {
  Say 'installing OpenSSH Server (Windows feature, can take a few minutes) ...'
  try { Add-WindowsCapability -Online -Name 'OpenSSH.Server~~~~0.0.1.0' | Out-Null }
  catch {
    Say "Windows feature failed ($($_.Exception.Message)); installing Win32-OpenSSH from GitHub"
    $rel = Invoke-RestMethod 'https://api.github.com/repos/PowerShell/Win32-OpenSSH/releases/latest' -Headers @{ 'User-Agent' = 'sbp-setup' }
    $asset = $rel.assets | Where-Object { $_.name -match 'Win64.*\.msi$' } | Select-Object -First 1
    $msi = Join-Path $env:TEMP $asset.name
    Invoke-WebRequest $asset.browser_download_url -OutFile $msi -UseBasicParsing
    Start-Process msiexec.exe -ArgumentList '/i', "`"$msi`"", '/quiet', '/norestart' -Wait
  }
  $sshd = Get-Service sshd
}
Set-Service sshd -StartupType Automatic
Start-Service sshd   # first start writes C:\ProgramData\ssh\sshd_config + host keys
Say "OpenSSH Server: $((Get-Service sshd).Status)"

# key login only: admins read administrators_authorized_keys (owner Administrators/SYSTEM only, or sshd ignores it)
$ak = 'C:\ProgramData\ssh\administrators_authorized_keys'
Set-Content -Path $ak -Value $HomeKey -Encoding ascii
& icacls.exe $ak /inheritance:r /grant '*S-1-5-32-544:F' /grant '*S-1-5-18:F' | Out-Null
$uk = Join-Path $env:USERPROFILE '.ssh'
New-Item -ItemType Directory -Force $uk | Out-Null
Set-Content -Path (Join-Path $uk 'authorized_keys') -Value $HomeKey -Encoding ascii
$cfg = 'C:\ProgramData\ssh\sshd_config'
$c = Get-Content $cfg
$c = $c | Where-Object { $_ -notmatch '^\s*#?\s*(PasswordAuthentication|PubkeyAuthentication)\b' }
Set-Content -Path $cfg -Value (@('PasswordAuthentication no', 'PubkeyAuthentication yes') + $c) -Encoding ascii
New-ItemProperty -Path 'HKLM:\SOFTWARE\OpenSSH' -Name DefaultShell -Value 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe' -PropertyType String -Force | Out-Null
Restart-Service sshd
Say 'SSH: key login only (home PC key), passwords off, shell = PowerShell'

# port 22 only from the Tailscale range (100.64.0.0/10), never from the internet
Get-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -ErrorAction SilentlyContinue | Disable-NetFirewallRule
Get-NetFirewallRule -DisplayName 'SBP SSH via Tailscale' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName 'SBP SSH via Tailscale' -Direction Inbound -Protocol TCP -LocalPort 22 -RemoteAddress '100.64.0.0/10' -Action Allow -Profile Any | Out-Null
Say 'firewall: port 22 open to the Tailscale network only'

# ---------------------------------------------------------------- 2. Tailscale
$ts = 'C:\Program Files\Tailscale\tailscale.exe'
if (-not (Test-Path $ts)) {
  Say 'installing Tailscale ...'
  $msi = Join-Path $env:TEMP 'tailscale-setup-latest-amd64.msi'
  Invoke-WebRequest 'https://pkgs.tailscale.com/stable/tailscale-setup-latest-amd64.msi' -OutFile $msi -UseBasicParsing
  Start-Process msiexec.exe -ArgumentList '/i', "`"$msi`"", '/quiet', '/norestart' -Wait
  Start-Sleep -Seconds 5
}
if (-not $AuthKey) {
  Write-Host ''
  Write-Host 'Paste the Tailscale auth key (tskey-auth-...) and press Enter:' -ForegroundColor Yellow
  $sec = Read-Host -AsSecureString
  $AuthKey = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
}
& $ts up --auth-key=$AuthKey --hostname=sbp-render --unattended --reset
if ($LASTEXITCODE -ne 0) { Say 'STOP: tailscale up failed (key wrong / expired / tag not allowed). Tell Claude.'; Read-Host 'Enter to close'; exit 1 }
$ip = (& $ts ip -4 | Select-Object -First 1)
Say "Tailscale: joined as sbp-render, IP $ip"

# ---------------------------------------------------------------- 3. stay awake
& powercfg.exe /change standby-timeout-ac 0
& powercfg.exe /change hibernate-timeout-ac 0
Say 'power: no sleep / hibernate on AC'

$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($smi) { Say ("GPU: " + (& nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader)) }
Say "DONE. Tell Claude: user = $env:USERNAME, Tailscale IP = $ip"
Read-Host 'Enter to close'
