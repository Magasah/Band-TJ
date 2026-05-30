param([string]$Root)
Set-Location -LiteralPath $Root
$host.UI.RawUI.WindowTitle = 'GOLD RESERVE - API + Bot'
$py = Join-Path $Root 'venv\Scripts\python.exe'
& $py (Join-Path $Root 'backend\run.py')
