$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

node .\scrape_leads.js
node .\batch_runner.js
node .\sync_meta.js

$repoLine = Select-String -Path .\publish_github.ps1 -Pattern '\$repoDir\s*=' | Select-Object -First 1 -ExpandProperty Line
Invoke-Expression $repoLine
Copy-Item .\manifest.json "$repoDir\manifest.json" -Force

powershell -ExecutionPolicy Bypass -File .\publish_github.ps1