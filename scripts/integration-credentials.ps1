$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\Modules\Microsoft.PowerShell.Security\Microsoft.PowerShell.Security.psd1') -ErrorAction Stop
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$base = Join-Path $env:LOCALAPPDATA 'VIA.MiniDocs-Integration-Persistent'
$statePath = Join-Path $base 'state.json'
$usersPath = Join-Path $base 'integration-users.json'
if (!(Test-Path -LiteralPath $statePath -PathType Leaf)) { throw 'Integrationsumgebung ist noch nicht eingerichtet.' }
function Unprotect([string]$value) {
  $secure = ConvertTo-SecureString $value
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
$state = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
$entries = @()
$entries += ,@('integration.admin', $state.loginPassword)
if (Test-Path -LiteralPath $usersPath -PathType Leaf) {
  $users = Get-Content -Raw -LiteralPath $usersPath | ConvertFrom-Json
  $entries += ,@($users.user1, $users.user1Password)
  $entries += ,@($users.user2, $users.user2Password)
}
$form = New-Object Windows.Forms.Form
$form.Text = 'Lokale MiniDocs-Integrationszugänge'
$form.Size = New-Object Drawing.Size(620, 260)
$form.StartPosition = 'CenterScreen'
$notice = New-Object Windows.Forms.Label
$notice.Text = 'Nur für diesen Windows-Benutzer. Passwörter nicht in Chats oder Logs übernehmen.'
$notice.AutoSize = $true; $notice.Location = New-Object Drawing.Point(15, 12); $form.Controls.Add($notice)
$fields = @(); $y = 48
foreach ($entry in $entries) {
  $label = New-Object Windows.Forms.Label
  $label.Text = $entry[0]; $label.Location = New-Object Drawing.Point(15, $y); $label.Size = New-Object Drawing.Size(150, 25)
  $form.Controls.Add($label)
  $field = New-Object Windows.Forms.TextBox
  $field.Location = New-Object Drawing.Point(170, $y); $field.Size = New-Object Drawing.Size(420, 25)
  $field.ReadOnly = $true; $field.UseSystemPasswordChar = $true; $field.Text = Unprotect $entry[1]
  $form.Controls.Add($field); $fields += $field; $y += 40
}
$show = New-Object Windows.Forms.CheckBox
$show.Text = 'Passwörter anzeigen'; $show.AutoSize = $true; $show.Location = New-Object Drawing.Point(170, $y)
$show.Add_CheckedChanged({ foreach ($field in $fields) { $field.UseSystemPasswordChar = -not $show.Checked } })
$form.Controls.Add($show)
try { [void]$form.ShowDialog() } finally { foreach ($field in $fields) { $field.Clear() }; $form.Dispose() }
