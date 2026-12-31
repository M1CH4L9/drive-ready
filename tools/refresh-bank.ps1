# Windows fallback for the maintainer when the Ministry is unreachable from GitHub Actions.
param([switch]$Publish)
$ErrorActionPreference = 'Stop'
Push-Location (Resolve-Path "$PSScriptRoot\..")
$python = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if (!(Test-Path $python)) { $python = 'python' }
$oldPath = $env:PYTHONPATH
try {
    if (Test-Path .tools/python) { $env:PYTHONPATH = "$pwd\.tools\python" }
    $params = @('-u','tools/local/refresh.py')
    if ($Publish) { $params += '--publish' }
    & $python @params
    if ($LASTEXITCODE) { throw 'Bank check failed. See the preceding error.' }
} finally {
    $env:PYTHONPATH = $oldPath
    Pop-Location
}
