$repoDir = "..\Northline-Factory"
New-Item -ItemType Directory -Force -Path "$repoDir\demos", "$repoDir\previews" | Out-Null

Copy-Item -Path ".\dist\*" -Destination "$repoDir\demos\" -Recurse -Force
Copy-Item -Path ".\previews\*" -Destination "$repoDir\previews\" -Force

$baseUrl = @('https://', 'northlinewebbuilders.github.io', '/Northline-Factory') -join ''
$manifest = Get-Content ".\manifest.json" -Raw | ConvertFrom-Json
foreach ($item in $manifest) {
  $item.live_url = "$baseUrl/demos/$($item.slug)/"
  $item.preview_png = "previews/$($item.slug).png?v=$(Get-Date -Format yyyyMMddHHmmss)"
}
$manifest | ConvertTo-Json -Depth 5 | Set-Content -Path "$repoDir\manifest.json" -Encoding UTF8

Push-Location $repoDir
git add index.html demos previews manifest.json
git commit -m "Publish Northline batch ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
git push origin main
Pop-Location
Write-Host "`nPublished live to $baseUrl !" -ForegroundColor Green

