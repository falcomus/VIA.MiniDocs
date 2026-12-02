$ErrorActionPreference = 'Stop'
Write-Host 'MiniDocs-Integration: lokale Vorpruefung ohne Start und ohne Netzwerkzugriff.'
foreach ($name in @('dotnet.exe', 'node.exe', 'npm.cmd', 'docker.exe', 'git.exe')) {
  if (Get-Command $name -ErrorAction SilentlyContinue) { Write-Host "$name : vorhanden" }
  else { Write-Host "$name : fehlt" }
}
foreach ($port in @(5137, 5173)) {
  $used = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue).Count -gt 0
  Write-Host "Lokaler Port $port : $(if ($used) { 'belegt' } else { 'nicht als belegt erkannt' })"
}
Write-Host 'Integrationsdatenbank: noch nicht angelegt oder geprueft; minidocs_browser bleibt ausgeschlossen.'
Write-Host 'Echte VIA.Docs-Konten: bestehender sicherer Uebernahmeweg noch nicht nachgewiesen.'
Write-Host 'Vor einem echten Start: gesonderte Freigabe und freigegebenes Bindungsverfahren erforderlich.'
exit 2
