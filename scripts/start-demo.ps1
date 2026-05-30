#Requires -Version 5.1
$ErrorActionPreference = 'Stop'

$ScriptsDir = $PSScriptRoot
$Root = Split-Path -Parent $ScriptsDir
Set-Location -LiteralPath $Root

$LogsDir = Join-Path $Root 'logs'
New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null
$global:DemoProcesses = @()

function Read-EnvValue([string]$Key) {
    foreach ($file in @("$Root\.env", "$Root\backend\.env")) {
        if (-not (Test-Path -LiteralPath $file)) { continue }
        foreach ($line in Get-Content -LiteralPath $file -Encoding UTF8) {
            if ($line -match ('^\s*' + [regex]::Escape($Key) + '\s*=\s*(.+)\s*$')) {
                return $Matches[1].Trim()
            }
        }
    }
    return $null
}

function Write-Step([string]$Text) {
    Write-Host ''
    Write-Host ('>> ' + $Text) -ForegroundColor Cyan
}

function Show-LogTail([string]$Path) {
    if (Test-Path -LiteralPath $Path) {
        Write-Host ''
        Write-Host ('--- ' + (Split-Path -Leaf $Path) + ' ---') -ForegroundColor Red
        Get-Content -LiteralPath $Path -Tail 25 -ErrorAction SilentlyContinue
    }
}

function Stop-ProcessTree([int]$ProcessId) {
    if ($ProcessId -le 0) { return }
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-ProcessTree $_.ProcessId }
    Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
}

function Stop-AllDemo {
    Write-Host ''
    Write-Host '>> Stopping...' -ForegroundColor Yellow
    foreach ($p in $global:DemoProcesses) {
        if ($p -and -not $p.HasExited) { Stop-ProcessTree $p.Id }
    }
    $global:DemoProcesses = @()
}

function Wait-ForUrl([string]$Url, [int]$Sec = 90) {
    $end = (Get-Date).AddSeconds($Sec)
    while ((Get-Date) -lt $end) {
        try {
            $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
            if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { return $true }
        } catch { }
        Start-Sleep 1
    }
    return $false
}

function Start-Logged([string]$Name, [string]$Exe, [string[]]$Args, [string]$Dir, [string]$Out, [string]$Err) {
    Write-Host ('   ' + $Name) -ForegroundColor DarkGray
    $p = Start-Process -FilePath $Exe -ArgumentList $Args -WorkingDirectory $Dir -PassThru `
        -WindowStyle Hidden -RedirectStandardOutput $Out -RedirectStandardError $Err
    $global:DemoProcesses += $p
    return $p
}

trap { Stop-AllDemo; break }

Write-Host ''
Write-Host '  GOLD RESERVE - Python 3.11 + bot + ngrok:8080' -ForegroundColor Yellow
Write-Host ''

# Stop old project processes
Get-Process python, node -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -and ($_.Path -like "*$Root*") } |
    ForEach-Object { Stop-ProcessTree $_.Id }

# Recreate venv on Python 3.11.7
$venvPath = Join-Path $Root 'venv'
$venvPython = Join-Path $venvPath 'Scripts\python.exe'

Write-Step 'Recreating venv (Python 3.11.7)...'
if (Test-Path -LiteralPath $venvPath) {
    Remove-Item -LiteralPath $venvPath -Recurse -Force
}
& py -3.11 -m venv $venvPath
$ver = & $venvPython --version
Write-Host ('   ' + $ver) -ForegroundColor DarkGray

Write-Step 'Installing Python packages...'
$env:PIP_NO_CACHE_DIR = '1'
& $venvPython -m pip install -q --upgrade pip
& $venvPython -m pip install -q --no-cache-dir -r (Join-Path $Root 'backend\requirements.txt')
& $venvPython -c "import aiogram; print('   aiogram OK')"
Remove-Item Env:PIP_NO_CACHE_DIR -ErrorAction SilentlyContinue

$frontend = Join-Path $Root 'frontend'
if (-not (Test-Path -LiteralPath (Join-Path $frontend 'node_modules'))) {
    Write-Step 'npm install...'
    Push-Location -LiteralPath $frontend
    npm install --no-fund --no-audit
    Pop-Location
}

$adminId = Read-EnvValue 'ADMIN_IDS'
if ($adminId) {
    $tid = ($adminId -split ',')[0].Trim()
    Write-Step ('Admin: ' + $tid)
    & $venvPython -m backend.create_admin $tid 'Admin' 2>$null
}

$webappUrl = Read-EnvValue 'WEBAPP_URL'
if (-not $webappUrl) { $webappUrl = 'http://localhost:8080' }

$beOut = Join-Path $LogsDir 'backend.log'
$beErr = Join-Path $LogsDir 'backend.err.log'
$feOut = Join-Path $LogsDir 'frontend.log'
$feErr = Join-Path $LogsDir 'frontend.err.log'

Write-Step 'API + Telegram bot (:8000)...'
$backend = Start-Logged 'backend' $venvPython @('-m', 'backend.run') $Root $beOut $beErr
Start-Sleep 3
if (-not (Wait-ForUrl 'http://127.0.0.1:8000/')) {
    Show-LogTail $beErr
    Stop-AllDemo
    throw 'Backend failed - logs\backend.err.log'
}

Write-Step 'Frontend (:8080)...'
$npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npm) { $npm = 'npm' }
$frontendProc = Start-Logged 'frontend' $npm @('run', 'dev') $frontend $feOut $feErr
Start-Sleep 4
if (-not (Wait-ForUrl 'http://127.0.0.1:8080/')) {
    Show-LogTail $feErr
    Stop-AllDemo
    throw 'Frontend failed - logs\frontend.err.log'
}

Write-Step ('Opening ' + $webappUrl)
Start-Process $webappUrl

Write-Host ''
Write-Host ('  Web App (ngrok):  ' + $webappUrl) -ForegroundColor Green
Write-Host '  Local frontend:   http://127.0.0.1:8080' -ForegroundColor White
Write-Host '  Local API:        http://127.0.0.1:8000' -ForegroundColor White
Write-Host '  ngrok panel:      http://127.0.0.1:4040' -ForegroundColor DarkGray
Write-Host '  ngrok forward:    -> http://localhost:8080' -ForegroundColor DarkGray
Write-Host ''
Write-Host '  Ctrl+C = stop all' -ForegroundColor Yellow
Write-Host ''

try {
    while ($true) {
        Start-Sleep 2
        if ($backend.HasExited) { Show-LogTail $beErr; throw 'Backend exited' }
        if ($frontendProc.HasExited) { Show-LogTail $feErr; throw 'Frontend exited' }
    }
}
finally {
    Stop-AllDemo
}
