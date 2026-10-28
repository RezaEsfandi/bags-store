$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot '.local\dev-processes.json'
if (-not (Test-Path $pidFile)) { Write-Host 'No launcher-owned services recorded.'; exit 0 }
$helper = Join-Path $PSScriptRoot 'dev-service.ps1'
$records = @(Get-Content $pidFile -Raw | ConvertFrom-Json | ForEach-Object { $_ })
foreach ($record in $records) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$record.process_id)"
    if ($process -and $process.Name -eq 'powershell.exe' -and $process.CommandLine.Contains($helper)) {
        & taskkill.exe /PID $record.process_id /T /F | Out-Null
        Write-Host "Stopped $($record.service)."
    }
}
Remove-Item -LiteralPath $pidFile
