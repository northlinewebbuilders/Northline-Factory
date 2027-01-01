Set-Location "C:\Users\atava\Desktop\Northline_Factory_v2"
node .\scrape_leads.js
node .\scrape_highticket.js
node .\batch_runner.js
node .\sync_meta.js
powershell -ExecutionPolicy Bypass -File .\publish_github.ps1