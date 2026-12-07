param([switch]$Update)

$ErrorActionPreference = 'Stop'
$path = Join-Path $PSScriptRoot '../docs/MASTERPLAN.md'
$utf8 = [System.Text.UTF8Encoding]::new($false, $true)
$original = [IO.File]::ReadAllText($path, $utf8)
$newline = if ($original.Contains("`r`n")) { "`r`n" } else { "`n" }
$lines = $original -split '\r?\n'
$icons = @{ ERLEDIGT = '✅'; OFFEN = '⬜'; IN_ARBEIT = '🔄'; BLOCKIERT = '🔴'; ENTFALLEN = '➖' }
$prefix = '(?:(?:✅|⬜|🔄|🔴|➖|🟡) )*'
$labels = [ordered]@{ 'Fertig wenn.' = '🎯'; 'Nachweis bzw. Restarbeit.' = '📋'; 'Direkte Voraussetzungen.' = '🔗' }
$groups = [ordered]@{}
$tickets = [ordered]@{}
$section = $false
$group = $null
$ticket = $null
$cockpitStart = -1
$cockpitEnd = -1

for ($i = 0; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    if ($line -ceq '<!-- cockpit:start -->') { $cockpitStart = $i }
    if ($line -ceq '<!-- cockpit:end -->') { $cockpitEnd = $i }
    if ($line -cmatch '^## 4\. ') { $section = $true }
    if ($line -cmatch '^## 5\. ') { break }
    if (!$section) { continue }

    if ($line -cmatch "^#### ${prefix}([A-Z][A-Z0-9-]*) – (.+)$") {
        $id = $Matches[1]
        if ($groups.Contains($id)) { throw "Doppelte Gruppe $id." }
        $group = @{ Id = $id; Title = $Matches[2]; At = $i }
        $groups.Add($id, $group)
        $ticket = $null
    } elseif ($line -cmatch "^##### ${prefix}([A-Z][A-Z0-9-]*-\d{2}) · (.+)$") {
        $id = $Matches[1]
        if ($tickets.Contains($id) -or !$group -or !$id.StartsWith($group.Id + '-')) { throw "Ungültige Ticket-ID $id." }
        $ticket = @{ Id = $id; Group = $group.Id; Title = $Matches[2]; At = $i; Labels = @{} }
        $tickets.Add($id, $ticket)
    } elseif ($line.StartsWith('> Typ=')) {
        if (!$ticket -or $ticket.ContainsKey('Type') -or
            $line -cnotmatch '^> Typ=([ELTFR]); GP=(10|[1-9]); Priorität=P[012]; Umfang=(PFLICHT|BEDINGT|ENTFALLEN); Status=(OFFEN|IN_ARBEIT|BLOCKIERT|ERLEDIGT|ENTFALLEN)$') {
            throw "Ungültige Metadaten in Zeile $($i + 1)."
        }
        $ticket.Type = $Matches[1]
        $ticket.Gp = [int]$Matches[2]
        $ticket.Scope = $Matches[3]
        $ticket.Status = $Matches[4]
        if (($ticket.Scope -eq 'ENTFALLEN') -xor ($ticket.Status -eq 'ENTFALLEN')) { throw "Ungültiger Entfall: $($ticket.Id)." }
    } elseif ($line -cmatch '^(?:(?:🎯|📋|🔗) )?\*\*(Fertig wenn\.|Nachweis bzw\. Restarbeit\.|Direkte Voraussetzungen\.)\*\* (.+)$') {
        $label = $Matches[1]
        $content = $Matches[2]
        if (!$ticket -or $ticket.Labels.ContainsKey($label)) { throw "Ungültiger Ticketabsatz in Zeile $($i + 1)." }
        $ticket.Labels[$label] = $content
        $lines[$i] = "$($labels[$label]) **$label** $content"
    } elseif ($line -cmatch '^#{4,5} |^> ') {
        throw "Unbekannte Ticketstruktur in Zeile $($i + 1)."
    }
}

if ($groups.Count -eq 0 -or $tickets.Count -eq 0 -or $cockpitStart -lt 0 -or $cockpitEnd -le $cockpitStart) {
    throw 'Ticketübersicht oder Cockpit fehlt.'
}

$dependencies = @{}
$required = @($tickets.Values | Where-Object Scope -eq 'PFLICHT')
foreach ($item in $tickets.Values) {
    if (!$item.ContainsKey('Type') -or $item.Labels.Count -ne $labels.Count) { throw "Unvollständiges Ticket $($item.Id)." }
    $mark = $icons[$item.Status]
    if ($item.Scope -eq 'BEDINGT') { $mark += ' 🟡' }
    $lines[$item.At] = "##### $mark $($item.Id) · $($item.Title)"
    $direct = $item.Labels['Direkte Voraussetzungen.']
    $edges = if ($direct -ne '—') { $direct -split ', ' }
    foreach ($edge in $edges) {
        if ($edge -cnotmatch '^[A-Z][A-Z0-9-]*-\d{2}$' -or !$tickets.Contains($edge) -or
            ($item.Scope -ne 'ENTFALLEN' -and $tickets[$edge].Scope -eq 'ENTFALLEN')) {
            throw "Ungültige Voraussetzung $edge bei $($item.Id)."
        }
    }
    if (@($edges | Select-Object -Unique).Count -ne @($edges | Where-Object { $_ }).Count) {
        throw "Doppelte Voraussetzungen bei $($item.Id)."
    }
    $dependencies[$item.Id] = @($edges | Where-Object { $_ })
}
$dependencies['T-012-03'] += @($required.Id | Where-Object { $_ -notin 'T-012-03', 'T-012-06', 'T-012-04' })
$dependencies['T-012-04'] += @($required.Id | Where-Object { $_ -ne 'T-012-04' })
$visited = @{}
function Confirm-Acyclic($id) {
    if ($visited[$id] -eq 'active') { throw "Zyklische Voraussetzungen bei $id." }
    if ($visited[$id] -eq 'done') { return }
    $visited[$id] = 'active'
    foreach ($edge in $dependencies[$id]) { Confirm-Acyclic $edge }
    $visited[$id] = 'done'
}
foreach ($id in $tickets.Keys) { Confirm-Acyclic $id }

foreach ($item in $tickets.Values | Where-Object Status -eq 'ERLEDIGT') {
    $incomplete = @($dependencies[$item.Id] | Where-Object { $tickets[$_].Status -ne 'ERLEDIGT' } | Select-Object -Unique)
    if ($incomplete.Count) {
        throw "Erledigtes Ticket $($item.Id) hat unerledigte Abschlussvoraussetzungen: $($incomplete -join ', ')."
    }
}

function Measure-Progress($items) {
    $total = [int](($items | Measure-Object -Property Gp -Sum).Sum)
    $done = [int](($items | Where-Object Status -eq 'ERLEDIGT' | Measure-Object -Property Gp -Sum).Sum)
    $display = '—'
    if ($total -gt 0) {
        $share = [decimal]$done / $total
        $slots = [int][decimal]::Round(20 * $share, 0, [MidpointRounding]::AwayFromZero)
        $percent = [decimal]::Round(100 * $share, 1, [MidpointRounding]::AwayFromZero)
        $percentText = $percent.ToString('0.0', [Globalization.CultureInfo]::GetCultureInfo('de-DE'))
        $display = '`' + ('█' * $slots) + ('░' * (20 - $slots)) + '`' + " $percentText %"
    }
    return @{ Done = $done; Total = $total; Display = $display }
}

$total = Measure-Progress $required
$cockpit = @(
    ''
    "**Gewichteter Liefer- und Nachweisfortschritt (Pflichtumfang)**  $($total.Display) ($($total.Done)/$($total.Total) GP)"
    ''
    '| Leistungsart | Erledigte / gesamte GP | Fortschritt |'
    '|---|---:|---|'
)
$types = [ordered]@{ E = 'Softwareentwicklung'; L = 'Liefer-/Betriebsartefakte'; T = 'Technische Verifikation'; F = 'Fachliche Abnahme / Entscheidung'; R = 'Release / Freigabe' }
foreach ($type in $types.Keys) {
    $result = Measure-Progress @($required | Where-Object Type -eq $type)
    $cockpit += "| $type – $($types[$type]) | $($result.Done)/$($result.Total) | $($result.Display) |"
}
$statusCounts = foreach ($status in 'ERLEDIGT', 'OFFEN', 'IN_ARBEIT', 'BLOCKIERT', 'ENTFALLEN') {
    "$status $(@($tickets.Values | Where-Object Status -eq $status).Count)"
}
$scopeCounts = foreach ($scope in 'PFLICHT', 'BEDINGT', 'ENTFALLEN') {
    "$scope $(@($tickets.Values | Where-Object Scope -eq $scope).Count)"
}
$conditional = @($tickets.Values | Where-Object Scope -eq 'BEDINGT')
$conditionalGp = [int](($conditional | Measure-Object -Property Gp -Sum).Sum)
$cockpit += @(
    ''
    "**Bearbeitungsstatus (alle $($tickets.Count) Tickets)** · $($statusCounts -join ' · ')"
    ''
    "**Umfang** · $($scopeCounts -join ' · ')"
    ''
    "Bedingter Umfang separat: $conditionalGp GP ($($conditional.Id -join ', '))."
    ''
    '### Gruppenfortschritt im Pflichtumfang'
    ''
    '| Gruppe | Erledigte / gesamte GP | Fortschritt |'
    '|---|---:|---|'
)
foreach ($group in $groups.Values) {
    $members = @($tickets.Values | Where-Object Group -eq $group.Id)
    if (!$members.Count) { throw "Leere Gruppe $($group.Id)." }
    $groupRequired = @($members | Where-Object Scope -eq 'PFLICHT')
    $mark = if (!$groupRequired.Count) { if ('BEDINGT' -in $members.Scope) { '🟡' } else { '➖' } }
        elseif ('BLOCKIERT' -in $groupRequired.Status) { '🔴' }
        elseif ('IN_ARBEIT' -in $groupRequired.Status) { '🔄' }
        elseif ('OFFEN' -in $groupRequired.Status) { '⬜' }
        else { '✅' }
    $lines[$group.At] = "#### $mark $($group.Id) – $($group.Title)"
    $result = Measure-Progress $groupRequired
    $cockpit += "| $mark $($group.Id) | $($result.Done)/$($result.Total) | $($result.Display) |"
}
$cockpit += ''
$expected = (@($lines[0..$cockpitStart]) + $cockpit + $lines[$cockpitEnd..($lines.Count - 1)]) -join $newline
if ($expected -cne $original) {
    if (!$Update) { throw 'Masterplan-Anzeigen sind veraltet. Erneut mit -Update ausführen.' }
    [IO.File]::WriteAllText($path, $expected, $utf8)
}
Write-Output "PASS: $($tickets.Count) Tickets, $($groups.Count) Gruppen, $($total.Done)/$($total.Total) Pflicht-GP."
