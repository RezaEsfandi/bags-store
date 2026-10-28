param([Parameter(Mandatory=$true)][ValidateSet('backend', 'frontend', 'admin')][string]$Service)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$profile = Get-Content -LiteralPath (Join-Path $projectRoot 'store-preset.json') -Raw -Encoding UTF8 | ConvertFrom-Json
switch ($Service) {
    'backend' {
        Set-Location (Join-Path $projectRoot 'backend')
        & .\.venv\Scripts\python.exe manage.py runserver "127.0.0.1:$($profile.ports.backend)" --noreload
    }
    'frontend' {
        Set-Location (Join-Path $projectRoot 'frontend')
        & npm.cmd run dev -- --hostname 127.0.0.1 --port $profile.ports.storefront
    }
    'admin' {
        Set-Location (Join-Path $projectRoot 'admin-dashboard')
        & npm.cmd run dev -- --host 127.0.0.1 --port $profile.ports.admin
    }
}
exit $LASTEXITCODE
