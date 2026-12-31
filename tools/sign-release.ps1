# Run in PowerShell 7 on Windows. The private key stays outside the repository.
[CmdletBinding(DefaultParameterSetName='Sign')]
param(
    [Parameter(ParameterSetName='Init',Mandatory)][switch]$Initialize,
    [Parameter(ParameterSetName='Backup',Mandatory)][string]$BackupTo
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Windows DPAPI is required.' }
Set-Location (Resolve-Path "$PSScriptRoot\..")
if (Test-Path .tools/sdk) { . "$PSScriptRoot/env.ps1" }
$cfg = (Get-Content -Raw app.json | ConvertFrom-Json).expo
$tools = "$env:ANDROID_HOME\build-tools\36.0.0"
$signer = "$tools\apksigner.bat"
$dir = Join-Path $env:LOCALAPPDATA 'DriveReady\Signing'
$key = Join-Path $dir 'drive-ready.p12'
$secret = Join-Path $dir 'password.dpapi'
$pin = Join-Path $dir 'certificate.sha256'
$apk = "dist/Drive-Ready-$($cfg.version)-test.apk"
$output = "dist/Drive-Ready-$($cfg.version)-signed.apk"
if ($Initialize) {
    if (Test-Path $dir) { throw 'Signing directory already exists. Never replace the original key.' }
    New-Item -ItemType Directory -Path $dir | Out-Null
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = Get-Acl $dir
    $acl.SetAccessRuleProtection($true, $false)
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
    Set-Acl -Path $dir -AclObject $acl
    $random = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    ConvertTo-SecureString $random -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -Path $secret -Encoding ascii
    $random = $null
}
$password = Get-Content $secret | ConvertTo-SecureString
try {
    $env:DRIVE_READY_SIGNING_PASSWORD = [Net.NetworkCredential]::new('', $password).Password
    if ($Initialize) {
        & keytool -genkeypair -storetype PKCS12 -keystore $key -alias drive-ready -dname 'CN=Drive Ready' -keyalg RSA -keysize 4096 -validity 18263 -storepass:env DRIVE_READY_SIGNING_PASSWORD -noprompt
        if ($LASTEXITCODE) { throw 'Cannot create the signing key.' }
        $cer = Join-Path $dir 'certificate.der'
        & keytool -exportcert -alias drive-ready -keystore $key -storepass:env DRIVE_READY_SIGNING_PASSWORD -file $cer
        if ($LASTEXITCODE) { throw 'Cannot export certificate.' }
        (Get-FileHash $cer).Hash.ToLowerInvariant() | Set-Content -Path $pin -Encoding ascii
        Write-Output "Signing identity created in $dir. Back up the key and password securely."
        return
    }
    if ($BackupTo) {
        # keytool requests a new password interactively. Do not copy the DPAPI secret.
        if (![IO.Path]::IsPathFullyQualified($BackupTo)) { throw 'Specify an absolute .p12 path outside the repository.' }
        $dest = [IO.Path]::GetFullPath($BackupTo)
        $root = (Get-Location).Path + '\'
        if ($dest.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or
            [IO.Path]::GetExtension($dest) -ne '.p12' -or (Test-Path -LiteralPath $dest)) {
            throw 'Choose a new .p12 file outside the repository.'
        }
        & keytool -importkeystore -srckeystore $key -srcstoretype PKCS12 -srcstorepass:env DRIVE_READY_SIGNING_PASSWORD -srcalias drive-ready -destkeystore $dest -deststoretype PKCS12
        if ($LASTEXITCODE -or !(Test-Path -LiteralPath $dest)) { throw 'Key backup failed.' }
        Write-Output 'Keep the encrypted keystore and its new password in separate safe locations.'
        return
    }
    if (!(Test-Path $apk)) { throw 'Run tools/build-test.ps1 first.' }
    & $signer sign --ks $key --ks-key-alias drive-ready --ks-pass env:DRIVE_READY_SIGNING_PASSWORD --out $output $apk
    if ($LASTEXITCODE) { throw 'APK signing failed.' }
} finally {
    $env:DRIVE_READY_SIGNING_PASSWORD = $null
    $password.Dispose()
}
& "$PSScriptRoot/prepare-release.ps1" -Apk $output -CertificateSha256 (Get-Content $pin)
