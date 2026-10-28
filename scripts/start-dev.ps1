param([switch]$PrepareOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$BackendDir = Join-Path $ProjectRoot 'backend'
$FrontendDir = Join-Path $ProjectRoot 'frontend'
$AdminDir = Join-Path $ProjectRoot 'admin-dashboard'
$LocalDir = Join-Path $ProjectRoot '.local'
$StoreProfile = Get-Content -LiteralPath (Join-Path $ProjectRoot 'store-preset.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$BackendPort = [int]$StoreProfile.ports.backend
$StorefrontPort = [int]$StoreProfile.ports.storefront
$AdminPort = [int]$StoreProfile.ports.admin

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Get-CompatiblePython {
    if (Get-Command py -ErrorAction SilentlyContinue) {
        foreach ($version in @('3.11', '3.10')) {
            & py "-$version" --version *> $null
            if ($LASTEXITCODE -eq 0) {
                return @{ Command = 'py'; Args = @("-$version") }
            }
        }
    }

    if (Get-Command python -ErrorAction SilentlyContinue) {
        $versionText = & python --version 2>&1
        if ($versionText -match '^Python 3\.(10|11)\.') {
            return @{ Command = 'python'; Args = @() }
        }
    }

    throw "Python 3.10 or 3.11 is required by the current backend dependencies."
}

function Ensure-Command([string]$Name, [string]$HelpText) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name was not found. $HelpText"
    }
}

function Stop-NodeDependencyProcesses([string]$Directory, [string]$Label) {
    # Next/SWC and Vite hold native modules open on Windows. Only stop Node
    # processes whose command line names this exact package directory.
    $directoryPrefix = [IO.Path]::GetFullPath($Directory).TrimEnd('\', '/') + '\'
    $processes = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object {
        $_.Name -eq 'node.exe' -and $_.CommandLine -and
        $_.CommandLine.Replace('/', '\').IndexOf($directoryPrefix, [StringComparison]::OrdinalIgnoreCase) -ge 0
    })
    foreach ($candidate in $processes) {
        # Recheck ownership in case a process exited and Windows reused its ID.
        $active = Get-CimInstance Win32_Process -Filter "ProcessId=$($candidate.ProcessId)"
        if ($active -and $active.Name -eq 'node.exe' -and $active.CommandLine -and
            $active.CommandLine.Replace('/', '\').IndexOf($directoryPrefix, [StringComparison]::OrdinalIgnoreCase) -ge 0) {
            Write-Host "Stopping $Label Node process $($active.ProcessId) before dependency installation."
            Stop-Process -Id $active.ProcessId -Force
            Wait-Process -Id $active.ProcessId -Timeout 15 -ErrorAction SilentlyContinue
        }
    }
}

function Ensure-NodeDependencies([string]$Directory, [string]$Label) {
    $lockFile = Join-Path $Directory 'package-lock.json'
    $nodeModules = Join-Path $Directory 'node_modules'
    $stampFile = Join-Path $nodeModules '.deps-lock.sha256'

    $needsInstall = -not (Test-Path $nodeModules)

    if (Test-Path $lockFile) {
        $lockHash = (Get-FileHash $lockFile -Algorithm SHA256).Hash
        if (-not (Test-Path $stampFile)) {
            $needsInstall = $true
        } elseif ((Get-Content $stampFile -Raw).Trim() -ne $lockHash) {
            $needsInstall = $true
        }
    }

    # A failed npm ci can leave a matching old stamp beside a partial install.
    if (-not $needsInstall) {
        if (-not (Test-Path (Join-Path $nodeModules '.package-lock.json'))) {
            $needsInstall = $true
        }
        $manifest = Get-Content -LiteralPath (Join-Path $Directory 'package.json') -Raw | ConvertFrom-Json
        foreach ($section in @('dependencies', 'devDependencies')) {
            $property = $manifest.PSObject.Properties[$section]
            if ($null -ne $property) {
                foreach ($dependency in $property.Value.PSObject.Properties.Name) {
                    if (-not (Test-Path (Join-Path $nodeModules "$dependency/package.json"))) {
                        $needsInstall = $true
                    }
                }
            }
        }
    }

    if ($needsInstall) {
        Stop-NodeDependencyProcesses $Directory $Label
        if (Test-Path $stampFile) { Remove-Item -LiteralPath $stampFile -Force }
        Write-Step "Installing $Label dependencies"
        Push-Location $Directory
        try {
            if (Test-Path $lockFile) {
                npm ci
            } else {
                npm install
            }
            if ($LASTEXITCODE -ne 0) {
                throw "npm dependency installation failed for $Label."
            }
        }
        finally {
            Pop-Location
        }

        if (Test-Path $lockFile) {
            New-Item -ItemType Directory -Force -Path $nodeModules | Out-Null
            Set-Content -Path $stampFile -Value $lockHash -NoNewline
        }
    }
}

Write-Host "Commerce development launcher: $($StoreProfile.id)" -ForegroundColor Green
Write-Host "Project: $ProjectRoot"

Ensure-Command npm "Install Node.js 20.9+ first."
Ensure-Command node "Install Node.js 20.19 or 22.12+ first."
$nodeVersion = [version]((& node --version).Trim().TrimStart('v'))
if (-not (($nodeVersion.Major -eq 20 -and $nodeVersion.Minor -ge 19) -or ($nodeVersion.Major -eq 22 -and $nodeVersion.Minor -ge 12) -or $nodeVersion.Major -gt 22)) {
    throw 'Node.js 20.19 or 22.12+ is required by the storefront/admin dependencies.'
}
# This launcher always starts an explicitly local demonstration. Never inherit
# host DEBUG=release or accidentally send real SMS from a developer's .env.
$env:DEBUG = 'True'
$env:PYTHONUTF8 = '1'
$env:SMS_PROVIDER = 'console'
$env:PAYMENT_PROVIDER = 'demo'
$env:CORS_ALLOWED_ORIGINS = "http://localhost:$StorefrontPort,http://127.0.0.1:$StorefrontPort,http://localhost:$AdminPort,http://127.0.0.1:$AdminPort"
$env:NEXT_PUBLIC_API_URL = "http://127.0.0.1:$BackendPort/api/v1"
$env:NEXT_PUBLIC_SITE_URL = "http://127.0.0.1:$StorefrontPort"
$env:VITE_API_URL = $env:NEXT_PUBLIC_API_URL
$env:VITE_STOREFRONT_URL = $env:NEXT_PUBLIC_SITE_URL
$PythonLauncher = Get-CompatiblePython

# Backend setup
$VenvDir = Join-Path $BackendDir '.venv'
$BackendPython = Join-Path $VenvDir 'Scripts\python.exe'
$Requirements = Join-Path $BackendDir 'requirements.txt'
$RequirementsStamp = Join-Path $VenvDir '.requirements.sha256'

$recreateVenv = -not (Test-Path $BackendPython)
if (-not $recreateVenv) {
    $venvVersion = & $BackendPython --version 2>&1
    if ($venvVersion -notmatch '^Python 3\.(10|11)\.') {
        Write-Step "Recreating incompatible virtual environment ($venvVersion)"
        $resolvedVenv = [IO.Path]::GetFullPath($VenvDir)
        if ($resolvedVenv -ne [IO.Path]::GetFullPath((Join-Path $BackendDir '.venv'))) {
            throw 'Refusing to remove a virtual environment outside this backend.'
        }
        Remove-Item -LiteralPath $resolvedVenv -Recurse -Force
        $recreateVenv = $true
    }
}

if ($recreateVenv) {
    Write-Step 'Creating Python virtual environment'
    & $PythonLauncher.Command @($PythonLauncher.Args) -m venv $VenvDir
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not create the Python virtual environment.'
    }
}

$requirementsHash = (Get-FileHash $Requirements -Algorithm SHA256).Hash
$installBackendDeps = -not (Test-Path $RequirementsStamp)
if (-not $installBackendDeps) {
    $installBackendDeps = ((Get-Content $RequirementsStamp -Raw).Trim() -ne $requirementsHash)
}

if ($installBackendDeps) {
    Write-Step 'Installing backend dependencies'
    & $BackendPython -m pip install --disable-pip-version-check --upgrade pip
    if ($LASTEXITCODE -ne 0) {
        throw 'Python package installer update failed.'
    }
    & $BackendPython -m pip install --disable-pip-version-check --retries 6 --timeout 60 -r $Requirements
    if ($LASTEXITCODE -ne 0) {
        Write-Step 'Retrying dependency download without cached index metadata'
        & $BackendPython -m pip install --disable-pip-version-check --no-cache-dir --retries 3 --timeout 60 -r $Requirements
    }
    if ($LASTEXITCODE -ne 0) {
        throw 'Backend dependency installation failed.'
    }
    Set-Content -Path $RequirementsStamp -Value $requirementsHash -NoNewline
}

$BackendEnv = Join-Path $BackendDir '.env'
$BackendEnvExample = Join-Path $BackendDir '.env.example'
if (-not (Test-Path $BackendEnv) -and (Test-Path $BackendEnvExample)) {
    Write-Step 'Creating backend .env from .env.example'
    Copy-Item $BackendEnvExample $BackendEnv
}

$FrontendEnv = Join-Path $FrontendDir '.env.local'
$FrontendEnvExample = Join-Path $FrontendDir '.env.local.example'
if (-not (Test-Path $FrontendEnv) -and (Test-Path $FrontendEnvExample)) {
    Write-Step 'Creating frontend .env.local from example'
    Copy-Item $FrontendEnvExample $FrontendEnv
}

Ensure-NodeDependencies $FrontendDir 'frontend'
Ensure-NodeDependencies $AdminDir 'admin dashboard'

Write-Step 'Running Django migrations'
Push-Location $BackendDir
try {
    $backupDir = Join-Path $LocalDir 'delivery-backups'
    if ((Test-Path (Join-Path $BackendDir 'db.sqlite3')) -and -not (Test-Path $backupDir)) {
        New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
        & $BackendPython -c "import sqlite3; from pathlib import Path; p=Path('../.local/delivery-backups/before-demo.sqlite3'); a=sqlite3.connect('db.sqlite3'); b=sqlite3.connect(p); a.backup(b); b.close(); a.close()"
        if ($LASTEXITCODE -ne 0) { throw 'Database backup failed.' }
    }
    & $BackendPython manage.py migrate
    if ($LASTEXITCODE -ne 0) {
        throw 'Django migrations failed.'
    }
    if ($StoreProfile.preset -eq 'bags') {
        & $BackendPython manage.py seed_lila --create-admin
    }
    else {
        & $BackendPython manage.py seed_demo --create-admin
    }
    if ($LASTEXITCODE -ne 0) { throw 'Demo data setup failed.' }
}
finally {
    Pop-Location
}

if ($PrepareOnly) {
    Write-Host 'Local demo preparation completed. No servers launched.' -ForegroundColor Green
    exit 0
}

Write-Step 'Starting development servers in the background'
$logsDir = Join-Path $LocalDir 'dev-logs'
New-Item -ItemType Directory -Force -Path $logsDir | Out-Null
$pidFile = Join-Path $LocalDir 'dev-processes.json'
$processRecords = @()
if (Test-Path $pidFile) { $processRecords = @(Get-Content $pidFile -Raw | ConvertFrom-Json | ForEach-Object { $_ }) }
$helper = Join-Path $ProjectRoot 'scripts\dev-service.ps1'
$services = @(
    @{ Name = 'backend'; Url = "http://127.0.0.1:$BackendPort/readyz" },
    @{ Name = 'frontend'; Url = "http://127.0.0.1:$StorefrontPort" },
    @{ Name = 'admin'; Url = "http://127.0.0.1:$AdminPort/login" }
)
foreach ($service in $services) {
    $probe = $null
    try {
        $probe = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 2
    } catch { }
    if ($null -ne $probe -and $probe.StatusCode -eq 200) {
        if ($service.Name -eq 'backend') {
            $runtime = Invoke-RestMethod -Uri "http://127.0.0.1:$BackendPort/api/v1/auth/store-config/" -TimeoutSec 2
            if (-not $runtime.demo_mode -or $runtime.project_id -ne $StoreProfile.id) { throw 'The backend port is occupied by another project. Change the ports in store-preset.json.' }
        }
        Write-Host "$($service.Name) is already responding."
        continue
    }
    $process = Start-Process -FilePath 'powershell.exe' -WindowStyle Hidden -PassThru -WorkingDirectory $ProjectRoot -ArgumentList @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$helper`"", '-Service', $service.Name
    ) -RedirectStandardOutput (Join-Path $logsDir "$($service.Name).out.log") -RedirectStandardError (Join-Path $logsDir "$($service.Name).err.log")
    $processRecords += @{ service = $service.Name; process_id = $process.Id }
    ConvertTo-Json -InputObject @($processRecords) | Set-Content -Path $pidFile -Encoding UTF8
}
foreach ($service in $services) {
    $ready = $false
    # The first Next.js request compiles the route on Windows; allow a cold start.
    $deadline = (Get-Date).AddSeconds(180)
    while ((Get-Date) -lt $deadline) {
        try {
            $probe = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 2
            if ($probe.StatusCode -eq 200) { $ready = $true; break }
        } catch { }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw "$($service.Name) did not become ready. Read logs in $logsDir" }
    if ($service.Name -eq 'backend') {
        $runtime = Invoke-RestMethod -Uri "http://127.0.0.1:$BackendPort/api/v1/auth/store-config/" -TimeoutSec 2
        if (-not $runtime.demo_mode -or $runtime.project_id -ne $StoreProfile.id) { throw 'The active backend belongs to another project or is not a local demo.' }
    }
}

Write-Host ""
Write-Host "All services were launched:" -ForegroundColor Green
Write-Host "  Store:          http://127.0.0.1:$StorefrontPort"
Write-Host "  Backend/API:    http://127.0.0.1:$BackendPort"
Write-Host "  Django Admin:   http://127.0.0.1:$BackendPort/admin/"
Write-Host "  Admin Dashboard:http://127.0.0.1:$AdminPort"
Write-Host ""
Write-Host "Demo admin credentials: .local\demo-access.json"
Write-Host "Logs: $logsDir"
Write-Host "Stop services: powershell -File scripts\stop-dev.ps1"
