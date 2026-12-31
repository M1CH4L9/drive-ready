# Stage an already signed APK for GitHub Releases. No credentials or network access.
param(
    [Parameter(Mandatory)][string]$Apk,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-fA-F]{64}$')][string]$CertificateSha256
)
$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path "$PSScriptRoot\..")
if (Test-Path .tools/sdk) { . "$PSScriptRoot/env.ps1" }
$tools = "$env:ANDROID_HOME\build-tools\36.0.0"
$cert = & "$tools\apksigner.bat" verify --verbose --print-certs $Apk
if ($LASTEXITCODE -or -not ($cert -match '^Number of signers: 1$') -or $cert -match 'CN=Android Debug' -or
    -not ($cert -match "^Signer #1 certificate SHA-256 digest: $CertificateSha256$")) {
    throw 'Expected a verified production signing certificate.'
}
$cfg = (Get-Content -Raw app.json | ConvertFrom-Json).expo
$package = (& "$tools\aapt.exe" dump badging $Apk | Select-String '^package:').Line
if ($LASTEXITCODE -or !$package.StartsWith("package: name='$($cfg.android.package)' versionCode='$($cfg.android.versionCode)' versionName='$($cfg.version)'")) {
    throw 'Wrong Android package or version.'
}
$path = "dist/v$($cfg.version)"
New-Item -ItemType Directory -Force $path | Out-Null
Copy-Item -LiteralPath $Apk -Destination "$path/Drive-Ready.apk"
@{
    code = $cfg.android.versionCode
    version = $cfg.version
    size = (Get-Item "$path/Drive-Ready.apk").Length
    sha256 = (Get-FileHash "$path/Drive-Ready.apk").Hash.ToLowerInvariant()
} | ConvertTo-Json | Set-Content -Encoding ascii "$path/update.json"
Write-Output "Staged $path for tag v$($cfg.version). Nothing published."
