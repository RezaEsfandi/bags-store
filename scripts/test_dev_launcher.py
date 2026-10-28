import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.name == 'nt' and shutil.which('powershell.exe'), 'Windows launcher tests')
class NodeDependencyLauncherTests(unittest.TestCase):
    def run_launcher_function(self, *, current=False, interrupted=False, fail=False):
        with tempfile.TemporaryDirectory(prefix='lila launcher ') as temp:
            directory = Path(temp) / 'frontend'
            directory.mkdir()
            (directory / 'package.json').write_text('{"dependencies":{"next":"1.0.0"}}')
            (directory / 'package-lock.json').write_text('{"lockfileVersion":3}')
            modules = directory / 'node_modules'
            modules.mkdir()
            if current or interrupted:
                (modules / '.package-lock.json').write_text('{}')
            if current:
                (modules / 'next').mkdir()
                (modules / 'next/package.json').write_text('{"version":"1.0.0"}')
            script = r'''
$ErrorActionPreference = 'Stop'
$ast = [System.Management.Automation.Language.Parser]::ParseFile($env:LAUNCHER_SOURCE, [ref]$null, [ref]$null)
$ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst]}, $false) | ForEach-Object { Invoke-Expression $_.Extent.Text }
$script:events = [System.Collections.Generic.List[string]]::new()
$script:processes = @(
    [pscustomobject]@{ProcessId=101;Name='node.exe';CommandLine=('node "'+$env:PACKAGE_DIRECTORY+'\node_modules\next\dist\bin\next" dev')},
    [pscustomobject]@{ProcessId=102;Name='node.exe';CommandLine=('node "'+$env:PACKAGE_DIRECTORY+'\.next\worker.js"')},
    [pscustomobject]@{ProcessId=103;Name='node.exe';CommandLine=('node "'+$env:PACKAGE_DIRECTORY+'-other\node_modules\next\bin\next" dev')},
    [pscustomobject]@{ProcessId=104;Name='node.exe';CommandLine='node C:\other-project\server.js'},
    [pscustomobject]@{ProcessId=105;Name='powershell.exe';CommandLine=$env:PACKAGE_DIRECTORY}
)
function Get-CimInstance { param($ClassName, $Filter)
    if($Filter -match 'ProcessId\s*=\s*(\d+)') { $script:processes | Where-Object ProcessId -eq ([int]$Matches[1]) }
    else { $script:processes }
}
function Stop-Process { param($Id, [switch]$Force) $script:events.Add("stop:$Id") }
function Wait-Process { param($Id, $Timeout) }
function npm { param($command)
    $script:events.Add("npm:$command")
    if($env:INSTALL_FAIL -eq '1') { $global:LASTEXITCODE=1 }
    else { $global:LASTEXITCODE=0 }
}
if($env:CURRENT_INSTALL -eq '1') {
    (Get-FileHash (Join-Path $env:PACKAGE_DIRECTORY 'package-lock.json')).Hash | Set-Content (Join-Path $env:PACKAGE_DIRECTORY 'node_modules\.deps-lock.sha256')
}
try { Ensure-NodeDependencies $env:PACKAGE_DIRECTORY 'frontend' }
catch { $script:events.Add('failed') }
[pscustomobject]@{ events=@($script:events); stamp=(Test-Path (Join-Path $env:PACKAGE_DIRECTORY 'node_modules\.deps-lock.sha256')) } | ConvertTo-Json -Compress
'''
            script_file = Path(temp) / 'verify.ps1'
            script_file.write_text(script, encoding='utf-8-sig')
            result = subprocess.run(
                ['powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(script_file)],
                env={**os.environ, 'LAUNCHER_SOURCE': str(ROOT / 'scripts/start-dev.ps1'),
                     'PACKAGE_DIRECTORY': str(directory), 'CURRENT_INSTALL': '1' if current or interrupted else '0',
                     'INSTALL_FAIL': '1' if fail else '0'},
                capture_output=True, text=True, check=True,
            )
            return json.loads(result.stdout.strip().splitlines()[-1])

    def test_reinstall_stops_only_matching_node_processes_before_npm_ci(self):
        result = self.run_launcher_function()
        self.assertEqual(result['events'], ['stop:101', 'stop:102', 'npm:ci'])
        self.assertTrue(result['stamp'])

    def test_current_dependencies_do_not_stop_a_running_server_or_reinstall(self):
        result = self.run_launcher_function(current=True)
        self.assertEqual(result['events'], [])

    def test_interrupted_install_is_repaired_even_with_a_matching_stamp(self):
        result = self.run_launcher_function(interrupted=True)
        self.assertEqual(result['events'], ['stop:101', 'stop:102', 'npm:ci'])

    def test_failed_install_does_not_leave_a_success_stamp(self):
        result = self.run_launcher_function(interrupted=True, fail=True)
        self.assertFalse(result['stamp'])
        self.assertEqual(result['events'][-1], 'failed')


if __name__ == '__main__':
    unittest.main()
