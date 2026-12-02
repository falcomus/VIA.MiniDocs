param([switch]$EnableRealAccess)
# ChatABC-WorkspaceId: ABC-D2FA39C3
# ChatABC-WorkspaceRoot: C:\VIA_DEVELOPMENT\PROJECTS\VIA.MiniDocs
# Standalone local starter (launch via MiniDocs-Backend-Start.cmd).
# ENDSPURT-04A offline integration preparation: dedicated persistent database, no VIA.Docs calls.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Import-Module (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\Modules\Microsoft.PowerShell.Security\Microsoft.PowerShell.Security.psd1') -ErrorAction Stop
$root = 'C:\VIA_DEVELOPMENT\PROJECTS\VIA.MiniDocs'
$run = [Guid]::NewGuid().ToString('N')
$container = $null; $label = $null
$image = 'postgres:18.7@sha256:c699303802144847d238196173655dbbecf7a96aeca1565f2b02eb671a1f0b6b'
$db = 'minidocs_integration'
$apiUrl = 'https://localhost:5137'
$uiUrl = 'https://localhost:5173'
$homeDir = Join-Path $env:LOCALAPPDATA "VIA.MiniDocs-Integration-Persistent"
$work = Join-Path $homeDir "run-$run"
$statePath = Join-Path $homeDir "state.json"
$mutex = $null; $locked = $false; $first = $false
$apiProcess = $null; $uiProcess = $null; $cert = $null; $containerId = $null
$createdWork = $false; $startedDocker = $false; $exit = 1
$envNames = @('ASPNETCORE_ENVIRONMENT','DOTNET_ENVIRONMENT','ConnectionStrings__MiniDocs','MINIDOCS_DB_CONNECTION','Security__KeyRing__Directory','Security__KeyRing__ApplicationName','Security__KeyRing__CertificateFile','Security__KeyRing__CertificatePassword','Security__KeyRing__AllowInitialCreation','ViaDocs__Enabled','ViaDocs__InvitationsEnabled','ViaDocs__BaseAddress','Provisioning__Enabled','Kestrel__Certificates__Default__Path','Kestrel__Certificates__Default__KeyPath','MINIDOCS_DEV_CERT','MINIDOCS_DEV_KEY','MINIDOCS_DEV_API','NODE_EXTRA_CA_CERTS','TEMP','TMP','POSTGRES_PASSWORD')
$savedEnv = @{}
foreach ($name in $envNames) { $savedEnv[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
function Say([string]$message) { Write-Host $message; if ($script:createdWork) { Add-Content -LiteralPath (Join-Path $work 'Status.log') -Value $message -Encoding UTF8 } }
function Git-Read([string[]]$a) { $result = @(& git @a); if ($LASTEXITCODE -ne 0) { throw 'Git diagnosis failed.' }; return $result }
function Run-Checked([string]$command, [string[]]$a, [string]$step) {
    & $command @a | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "$step failed (exit $LASTEXITCODE)." }
}
function New-Secret { $bytes = New-Object byte[] 24; $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); try { $rng.GetBytes($bytes); return [BitConverter]::ToString($bytes).Replace('-','') } finally { $rng.Dispose(); [Array]::Clear($bytes,0,$bytes.Length) } }
function Assert-PortFree([int]$port) { if (@(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue).Count -gt 0) { throw "Port $port already occupied. Existing processes will not be stopped." } }
function Set-PrivateDirectory([string]$path) {
    # Windows PowerShell 5.1: update only the DACL, not the audit SACL.
    # A normal user does not have SeSecurityPrivilege. Keep the existing trusted owner.
    Assert-PlainPath $path
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $trusted = @($sid, [Security.Principal.SecurityIdentifier]::new('S-1-5-18'), [Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
    $sections = [Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner
    try {
        $acl = [IO.Directory]::GetAccessControl($path, $sections)
        $owner = $acl.GetOwner([Security.Principal.SecurityIdentifier])
        if ($null -eq $owner -or $owner.Value -notin @($trusted | ForEach-Object { $_.Value })) { throw 'Unexpected directory owner.' }
        $acl.SetAccessRuleProtection($true, $false)
        $existing = @($acl.GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier]))
        foreach ($rule in $existing) { $acl.RemoveAccessRuleSpecific($rule) }
        foreach ($id in $trusted) {
            $rule = [Security.AccessControl.FileSystemAccessRule]::new($id,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
            $acl.AddAccessRule($rule)
        }
        # The loaded descriptor has no audit section; only access rules were modified.
        [IO.Directory]::SetAccessControl($path, $acl)
        $actual = [IO.Directory]::GetAccessControl($path, $sections)
        $rules = @($actual.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
        if (-not $actual.AreAccessRulesProtected -or $rules.Count -ne $trusted.Count) { throw 'Unexpected directory ACL after update.' }
        foreach ($id in $trusted) {
            $matching = @($rules | Where-Object { $_.IdentityReference.Value -eq $id.Value -and -not $_.IsInherited -and $_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and $_.FileSystemRights -eq [Security.AccessControl.FileSystemRights]::FullControl -and $_.InheritanceFlags -eq ([Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit) -and $_.PropagationFlags -eq [Security.AccessControl.PropagationFlags]::None })
            if ($matching.Count -ne 1) { throw 'Unexpected directory access rule after update.' }
        }
    } catch { throw "Private directory ACL failed for ${path}: $($_.Exception.Message)" }
}
function Protect-Local([string]$value) {
    return (ConvertTo-SecureString $value -AsPlainText -Force | ConvertFrom-SecureString)
}
function Unprotect-Local([string]$value) {
    $secure = ConvertTo-SecureString $value
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
function Assert-PlainPath([string]$path) {
    $item = Get-Item -LiteralPath $path -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected reparse point in local test state.' }
}
function Assert-OwnedContainer {
    $raw = (& docker inspect --type container $containerId | Out-String)
    if ($LASTEXITCODE -ne 0) { throw 'Persistent test container not found. No automatic recreation.' }
    $info = @($raw | ConvertFrom-Json)
    if ($info.Count -ne 1 -or $info[0].Id -ne $containerId -or $info[0].Name -ne "/$container" -or
        $info[0].Config.Image -ne $image -or $info[0].Config.Labels.'via.minidocs.integration.persistent' -ne $installation -or
        $info[0].HostConfig.AutoRemove -or $info[0].HostConfig.Privileged -or $info[0].HostConfig.NetworkMode -eq 'host') { throw 'Persistent test container ownership or configuration mismatch.' }
    $mounts = @($info[0].Mounts | Where-Object { $_.Destination -eq '/var/lib/postgresql' -and $_.Type -eq 'volume' -and $_.RW })
    if ($mounts.Count -ne 1) { throw 'Persistent PostgreSQL volume missing.' }
    return $info[0]
}
function Psql([string]$sql, [string]$step) {
    # psql receives SQL over stdin, never through command-line arguments.
    $sql | & docker exec -i $containerId psql -X -q -v ON_ERROR_STOP=1 -U minidocs_test -d $db | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "$step failed." }
}
function Wait-Https([string]$url, $process, [string]$step) {
    for ($i=0; $i -lt 60; $i++) {
        if ($process.HasExited) { throw "$step process exited. See protected logs in $work." }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3
            if ($response.StatusCode -eq 200) { return }
        } catch { }
        Start-Sleep -Seconds 1
    }
    throw "$step did not become ready with trusted HTTPS. See protected logs in $work."
}
function Stop-Owned($process) {
    # Only the exact Process object created by this invocation, never an existing listener.
    if ($null -ne $process -and -not $process.HasExited) { $process.Kill(); $null = $process.WaitForExit(5000) }
}
function Start-Api([string]$phase) {
    return Start-Process -WindowStyle Hidden -FilePath $apiExe -ArgumentList @('--urls',$apiUrl) -WorkingDirectory (Split-Path $apiExe) -PassThru -RedirectStandardOutput (Join-Path $work "api-$phase.out.log") -RedirectStandardError (Join-Path $work "api-$phase.err.log")
}
try {
    Set-Location -LiteralPath $root
    if ($EnableRealAccess) {
        Write-Host 'ACHTUNG: Realbetrieb kann VIA.Docs authentifizieren und vorbereitete Vorgänge ausführen.'
        if ((Read-Host 'Nur nach ausdruecklicher Freigabe JA REAL eingeben') -cne 'JA REAL') {
            throw 'Realer VIA.Docs-Zugriff nicht freigegeben; Abbruch vor Dienststart.'
        }
    }
    if ((Git-Read @('rev-parse','--show-toplevel')) -ne ($root -replace '\\','/')) { throw 'Repository mismatch.' }
    # Start the current local working tree, not a historical Chat ABC snapshot.
    $currentBranch = (Git-Read @('rev-parse','--abbrev-ref','HEAD'))
    $currentCommit = (Git-Read @('rev-parse','HEAD'))
    Write-Host "Starting current working tree: $currentBranch ($currentCommit)"
    Assert-PortFree 5137; Assert-PortFree 5173
    foreach ($cmd in @('dotnet.exe','docker.exe','node.exe','npm.cmd')) { $null = Get-Command $cmd -ErrorAction Stop }
    if ($env:NODE_TLS_REJECT_UNAUTHORIZED -eq '0') { throw 'Unsafe inherited Node TLS setting. Remove NODE_TLS_REJECT_UNAUTHORIZED=0.' }
    # Prevent inherited configuration from silently adding listeners or proxy trust.
    $unsafe = @(Get-ChildItem Env: | Where-Object { $_.Name -match '^(Kestrel__Endpoints__|ASPNETCORE_Kestrel__|DOTNET_Kestrel__|Security__KnownProxies__|Security__KeyRing__PreviousCertificates__|ASPNETCORE_HTTPS_PORTS$|ASPNETCORE_HTTP_PORTS$)' })
    if ($unsafe.Count -gt 0) { throw 'Conflicting inherited listener, proxy or certificate configuration. Use a clean development shell.' }
    $mutex = [Threading.Mutex]::new($false, 'Local\VIA.MiniDocs.Integration.Persistent.E04A')
    try { $locked = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { throw 'Another persistent MiniDocs browser run is already active.' }
    if (Test-Path -LiteralPath $homeDir) {
        Assert-PlainPath $homeDir
        if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) { throw "Incomplete local setup at $homeDir. No automatic reset or deletion." }
        Assert-PlainPath $statePath
        Set-PrivateDirectory $homeDir
        $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
        if ($state.version -ne 1 -or $state.installation -notmatch '^[a-f0-9]{32}$' -or $state.containerId -notmatch '^[a-f0-9]{64}$') { throw 'Invalid persistent test state.' }
        $installation = $state.installation; $containerId = $state.containerId
        $pfxPassword = Unprotect-Local $state.pfxPassword
        $runtime = Unprotect-Local $state.runtimePassword
        $loginPassword = Unprotect-Local $state.loginPassword
    } else {
        $null = New-Item -ItemType Directory -Path $homeDir
        Set-PrivateDirectory $homeDir
        $first = $true; $installation = [Guid]::NewGuid().ToString('N')
    }
    $container = "minidocs-integration-persistent-$installation"
    $label = "via.minidocs.integration.persistent=$installation"
    $ring = Join-Path $homeDir 'ring'; $pfx = Join-Path $homeDir 'ring.pfx'
    if ($first) { $null = New-Item -ItemType Directory -Path $ring }
    else { Assert-PlainPath $ring; Assert-PlainPath $pfx }
    $null = New-Item -ItemType Directory -Path $work
    $createdWork = $true
    Set-PrivateDirectory $work
    $temp = Join-Path $work 'temp'
    $null = New-Item -ItemType Directory -Path $temp
    $env:TEMP = $temp; $env:TMP = $temp
    Say "Local browser run: $run"
    Say 'No repository files will be edited. External access requires the separate Real mode.'
    Say "Persistent local test state: $homeDir"
    $dockerEndpoint = (& docker context inspect --format '{{.Endpoints.docker.Host}}' | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $dockerEndpoint -notmatch '^npipe:///' -or ($env:DOCKER_HOST -and $env:DOCKER_HOST -notmatch '^npipe:///')) { throw 'A local Windows Docker named-pipe endpoint is required; remote Docker is refused.' }
    Run-Checked 'docker.exe' @('info','--format','{{.ServerVersion}}') 'Docker'
    $env:ASPNETCORE_ENVIRONMENT = 'Development'; $env:DOTNET_ENVIRONMENT = 'Development'
    $env:ViaDocs__Enabled = 'false'; $env:ViaDocs__InvitationsEnabled = 'false'; $env:Provisioning__Enabled = 'false'; $env:ViaDocs__BaseAddress = 'https://localhost:1/'
    Run-Checked 'dotnet.exe' @('restore','backend/VIA.MiniDocs.sln','--locked-mode','-m:1','-nr:false','-p:NuGetAudit=true','-p:NuGetAuditMode=all','-warnaserror') 'Locked restore'
    Run-Checked 'dotnet.exe' @('build','backend/src/VIA.MiniDocs.Api/VIA.MiniDocs.Api.csproj','--no-restore','-c','Debug','--disable-build-servers','-m:1','-warnaserror') 'API build'
    $apiExe = Join-Path $root 'backend\src\VIA.MiniDocs.Api\bin\Debug\net10.0\VIA.MiniDocs.Api.exe'
    $vite = Join-Path $root 'frontend\node_modules\vite\bin\vite.js'
    if (-not (Test-Path -LiteralPath $vite -PathType Leaf)) { throw 'Frontend dependencies missing; no automatic installation.' }
    if (-not (Test-Path -LiteralPath $apiExe -PathType Leaf) -or -not (Test-Path -LiteralPath $vite -PathType Leaf)) { throw 'Missing API or Vite build entry.' }
    # Use the project-pinned EF tool version. Install outside the repository only when necessary.
    if ($first) {
        $ef = Get-Command dotnet-ef.exe -ErrorAction SilentlyContinue
        $efPath = $null
        if ($null -ne $ef) { $version = @(& $ef.Source --version); if ($LASTEXITCODE -eq 0 -and ($version -join ' ') -match '\b10\.0\.12\b') { $efPath = $ef.Source } }
        if ($null -eq $efPath -and $env:MINIDOCS_EF_PATH -and (Test-Path -LiteralPath $env:MINIDOCS_EF_PATH -PathType Leaf)) {
            $version = @(& $env:MINIDOCS_EF_PATH --version)
            if ($LASTEXITCODE -eq 0 -and ($version -join ' ') -match '\b10\.0\.12\b') { $efPath = $env:MINIDOCS_EF_PATH }
        }
        if ($null -eq $efPath) { throw 'The pinned dotnet-ef 10.0.12 tool is required; no automatic installation.' }
    }
    Say 'Checking existing trusted localhost TLS; no certificate trust changes are made.'
    $tls = Join-Path $work 'localhost.pem'; $tlsKey = Join-Path $work 'localhost.key'
    Run-Checked 'dotnet.exe' @('dev-certs','https','--check','--trust') 'Trusted local HTTPS certificate check'
    Run-Checked 'dotnet.exe' @('dev-certs','https','--export-path',$tls,'--format','PEM','--no-password') 'Local HTTPS certificate export'
    if (-not (Test-Path -LiteralPath $tls) -or -not (Test-Path -LiteralPath $tlsKey)) { throw 'Expected PEM certificate and key were not exported.' }
    if ($first) {
        $pfxPassword = New-Secret
        $cert = New-SelfSignedCertificate -Subject "CN=MiniDocs Integration Persistent Key Ring $installation" -Type Custom -KeyAlgorithm RSA -KeyLength 2048 -KeyUsage KeyEncipherment,DataEncipherment -KeyExportPolicy Exportable -CertStoreLocation 'Cert:\CurrentUser\My' -NotAfter (Get-Date).AddYears(2)
        $securePfx = ConvertTo-SecureString $pfxPassword -AsPlainText -Force
        $null = Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $securePfx
        # Separate database roles, isolated container, randomized local-only credentials.
        $adminDb = New-Secret; $migrator = New-Secret; $runtime = New-Secret; $bootstrap = New-Secret
        $env:POSTGRES_PASSWORD = $adminDb
        $containerId = (& docker run --detach --name $container --label $label --publish '127.0.0.1::5432' --mount "type=volume,source=minidocs-integration-$installation,target=/var/lib/postgresql" --env 'POSTGRES_USER=minidocs_test' --env "POSTGRES_DB=$db" --env POSTGRES_PASSWORD $image | Select-Object -Last 1)
        $dockerExit = $LASTEXITCODE
        [Environment]::SetEnvironmentVariable('POSTGRES_PASSWORD',$savedEnv['POSTGRES_PASSWORD'],'Process')
        if ($dockerExit -ne 0 -or $containerId -notmatch '^[a-f0-9]{64}$') { throw 'Isolated PostgreSQL container creation failed.' }
        $startedDocker = $true
    }
    $info = Assert-OwnedContainer
    $expectedVolume = "minidocs-integration-$installation"
    if (@($info.Mounts | Where-Object { $_.Destination -eq '/var/lib/postgresql' -and $_.Name -eq $expectedVolume }).Count -ne 1) { throw 'Unexpected PostgreSQL volume identity.' }
    $ports = @($info.HostConfig.PortBindings.PSObject.Properties)
    if ($ports.Count -ne 1 -or $ports[0].Name -ne '5432/tcp' -or @($ports[0].Value).Count -ne 1 -or (@($ports[0].Value)[0]).HostIp -ne '127.0.0.1') { throw 'Unexpected persistent container port configuration.' }
    if (-not $info.State.Running) {
        Run-Checked 'docker.exe' @('start',$containerId) 'Start persistent database'
        $startedDocker = $true
    }
    $info = $null
    $binding = (& docker port $containerId '5432/tcp' | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $binding -notmatch '^127\.0\.0\.1:(\d+)$') { throw 'Unexpected PostgreSQL binding.' }
    $port = [int]$Matches[1]; $ready = $false
    for ($i=0; $i -lt 90; $i++) {
        & docker exec $containerId pg_isready -h 127.0.0.1 -U minidocs_test -d $db 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }; Start-Sleep -Seconds 1
    }
    if (-not $ready) { throw 'PostgreSQL startup timed out.' }
    $serverVersion = (& docker exec $containerId psql -X -At -U minidocs_test -d $db -c 'SHOW server_version_num' | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $serverVersion -ne '180007') { throw 'Expected PostgreSQL 18.7.' }
    $login = 'integration.admin'
    $persistence = 'backend/src/VIA.MiniDocs.Infrastructure/Persistence'
    if ($first) {
        $roleSql = @"
CREATE ROLE minidocs_migrator LOGIN NOINHERIT PASSWORD '$migrator';
CREATE ROLE minidocs_runtime LOGIN NOINHERIT PASSWORD '$runtime';
CREATE ROLE minidocs_bootstrap LOGIN NOINHERIT PASSWORD '$bootstrap';
"@
        Psql $roleSql 'Create isolated database roles'
        Psql (Get-Content -LiteralPath "$persistence/PrepareDatabaseRoles.sql" -Raw) 'Prepare database roles'
        $env:MINIDOCS_DB_CONNECTION = "Host=127.0.0.1;Port=$port;Database=$db;Username=minidocs_migrator;Password=$migrator;Pooling=false"
        $env:ASPNETCORE_ENVIRONMENT = 'Development'; $env:DOTNET_ENVIRONMENT = 'Development'
        $env:ViaDocs__Enabled = 'false'; $env:ViaDocs__InvitationsEnabled = 'false'; $env:Provisioning__Enabled = 'false'; $env:ViaDocs__BaseAddress = 'https://localhost:1/'
        Say 'Applying migrations with the dedicated migrator (not runtime).'
        Run-Checked $efPath @('database','update','--project','backend/src/VIA.MiniDocs.Infrastructure','--startup-project','backend/src/VIA.MiniDocs.Api','--configuration','Debug','--no-build') 'EF migrations'
        Remove-Item Env:MINIDOCS_DB_CONNECTION
        Psql (Get-Content -LiteralPath "$persistence/GrantRuntimePrivileges.sql" -Raw) 'Read-only database ACL gate'
        $env:ConnectionStrings__MiniDocs = "Host=127.0.0.1;Port=$port;Database=$db;Username=minidocs_bootstrap;Password=$bootstrap;Pooling=false"
        $loginPassword = 'Md-' + (New-Secret)
        # Redirected stdin is the application's documented bootstrap credential channel.
        $start = New-Object Diagnostics.ProcessStartInfo
        $start.FileName = $apiExe; $start.Arguments = '--bootstrap-administrator'; $start.WorkingDirectory = Split-Path $apiExe
        $start.UseShellExecute = $false; $start.RedirectStandardInput = $true; $start.RedirectStandardOutput = $true; $start.RedirectStandardError = $true; $start.CreateNoWindow = $true
        $bp = [Diagnostics.Process]::Start($start)
        try {
            $outTask = $bp.StandardOutput.ReadToEndAsync(); $errTask = $bp.StandardError.ReadToEndAsync()
            $bp.StandardInput.WriteLine($login); $bp.StandardInput.WriteLine($loginPassword); $bp.StandardInput.Close()
            if (-not $bp.WaitForExit(40000)) { $bp.Kill(); throw 'Bootstrap timed out; no automatic retry.' }
            if ($bp.ExitCode -ne 0 -or $outTask.Result -notmatch 'Administrator bootstrap committed\.') { throw 'Bootstrap not confirmed; no automatic retry.' }
        } finally { $bp.Dispose() }
        Say 'Database roles, migration, catalog gate and administrator bootstrap passed.'
    } else {
        Psql (Get-Content -LiteralPath "$persistence/GrantRuntimePrivileges.sql" -Raw) 'Read-only database ACL gate'
        Say 'Reusing existing local database and administrator.'
    }
    $env:ConnectionStrings__MiniDocs = "Host=127.0.0.1;Port=$port;Database=$db;Username=minidocs_runtime;Password=$runtime"
    $env:Security__KeyRing__Directory = $ring; $env:Security__KeyRing__ApplicationName = "Integration-Persistent-$installation"
    $env:Security__KeyRing__CertificateFile = $pfx; $env:Security__KeyRing__CertificatePassword = $pfxPassword
    $env:Kestrel__Certificates__Default__Path = $tls; $env:Kestrel__Certificates__Default__KeyPath = $tlsKey
    if ($first) {
        $env:Security__KeyRing__AllowInitialCreation = 'true'
        Assert-PortFree 5137
        $apiProcess = Start-Api 'initial'; Wait-Https "$apiUrl/api/v1/antiforgery" $apiProcess 'Initial API'
        if (@(Get-ChildItem -LiteralPath $ring -Filter 'key-*.xml' -File).Count -eq 0) { throw 'Protected ring was not created.' }
        Stop-Owned $apiProcess; $apiProcess.Dispose(); $apiProcess = $null
    }
    $env:Security__KeyRing__AllowInitialCreation = 'false'
    if ($EnableRealAccess) {
        $env:ViaDocs__Enabled = 'true'; $env:ViaDocs__InvitationsEnabled = 'true'
        $env:Provisioning__Enabled = 'true'; $env:ViaDocs__BaseAddress = 'https://87.106.59.178:13052'
        Say 'Realbetrieb freigegeben; echte VIA.Docs-Aufrufe und Recovery sind moeglich.'
    } else {
        $env:ViaDocs__Enabled = 'false'; $env:ViaDocs__InvitationsEnabled = 'false'
        $env:Provisioning__Enabled = 'false'; $env:ViaDocs__BaseAddress = 'https://localhost:1/'
        Say 'Offline-Modus: VIA.Docs und Provisionierungsworker bleiben deaktiviert.'
    }
    Assert-PortFree 5137
    $apiProcess = Start-Api 'runtime'; Wait-Https "$apiUrl/api/v1/antiforgery" $apiProcess 'API with existing ring'
    Say 'API HTTPS and protected ring startup passed.'
    if ($first) {
        $state = [ordered]@{
            version = 1; installation = $installation; containerId = $containerId
            pfxPassword = (Protect-Local $pfxPassword); runtimePassword = (Protect-Local $runtime)
            loginPassword = (Protect-Local $loginPassword)
            migratorPassword = (Protect-Local $migrator)
        }
        $pending = Join-Path $homeDir 'state.pending.json'
        $state | ConvertTo-Json | Set-Content -LiteralPath $pending -Encoding UTF8
        Move-Item -LiteralPath $pending -Destination $statePath
        Say 'Persistent setup saved. Passwords are protected by Windows DPAPI for this Windows user.'
    }
    # Node trusts the exact exported development certificate. TLS validation stays enabled.
    $env:MINIDOCS_DEV_CERT = $tls; $env:MINIDOCS_DEV_KEY = $tlsKey; $env:MINIDOCS_DEV_API = $apiUrl; $env:NODE_EXTRA_CA_CERTS = $tls
    # No database credentials or private ring configuration in the Vite child environment.
    foreach ($name in @('ConnectionStrings__MiniDocs','MINIDOCS_DB_CONNECTION','Security__KeyRing__CertificatePassword','Security__KeyRing__CertificateFile','Security__KeyRing__Directory','Security__KeyRing__ApplicationName','Security__KeyRing__AllowInitialCreation')) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
    Assert-PortFree 5173
    $node = (Get-Command node.exe).Source
    $uiProcess = Start-Process -WindowStyle Hidden -FilePath $node -ArgumentList @( ('"' + $vite + '"'),'--host','localhost','--port','5173','--strictPort','--mode','development') -WorkingDirectory (Join-Path $root 'frontend') -PassThru -RedirectStandardOutput (Join-Path $work 'vite.out.log') -RedirectStandardError (Join-Path $work 'vite.err.log')
    Wait-Https $uiUrl $uiProcess 'Vite HTTPS'; Wait-Https "$uiUrl/api/v1/antiforgery" $uiProcess 'Same-origin HTTPS proxy'
    Say 'HTTPS frontend and same-origin API proxy passed.'
    Write-Host "`nOpen: $uiUrl" -ForegroundColor Green
    Write-Host "Test administrator: $login" -ForegroundColor Green
    Write-Host 'Das geschuetzte lokale Passwort wird beim Start nicht ausgegeben.'
    Start-Process $uiUrl
    $null = Read-Host 'Press ENTER here after the browser inspection to stop services (database retained)'
    $exit = 0
} catch {
    # No credential dumps or environment output.
    Say ('FAILED: ' + $_.Exception.Message)
    Write-Host "Protected diagnostic directory: $work"
    $null = Read-Host 'Press ENTER to stop this run; persistent state will not be deleted'
} finally {
    foreach ($p in @($uiProcess,$apiProcess)) { if ($null -ne $p) { try { Stop-Owned $p; $p.Dispose() } catch { Write-Warning 'An owned process could not be stopped; inspect its PID.'; $exit = 1 } } }
    if ($startedDocker) {
        try {
            $owned = Assert-OwnedContainer
            if ($owned.State.Running) { Run-Checked 'docker.exe' @('stop',$containerId) 'Stop owned persistent database' }
        } catch { Write-Warning $_.Exception.Message; $exit = 1 }
    }
    if ($null -ne $cert) { try { Remove-Item -LiteralPath ('Cert:\CurrentUser\My\' + $cert.Thumbprint) -DeleteKey -ErrorAction Stop } catch { Write-Warning 'Temporary ring certificate could not be removed.'; $exit = 1 } }
    if ($createdWork) {
        # Remove only per-run TLS exports; the persistent ring PFX is retained.
        foreach ($file in @('localhost.pem','localhost.key')) { $path = Join-Path $work $file; if (Test-Path -LiteralPath $path -PathType Leaf) { Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue } }
        Say 'Browser run stopped. Database, key ring and protected credentials are retained.'
    }
    foreach ($name in $envNames) { [Environment]::SetEnvironmentVariable($name,$savedEnv[$name],'Process') }
    if ($locked) { $mutex.ReleaseMutex() }
    if ($null -ne $mutex) { $mutex.Dispose() }
}
exit $exit
