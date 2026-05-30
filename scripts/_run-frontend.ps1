param([string]$Root)
$frontend = Join-Path $Root 'frontend'
Set-Location -LiteralPath $frontend
$host.UI.RawUI.WindowTitle = 'GOLD RESERVE - Frontend'
npm run dev
