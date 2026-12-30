# Local Windows build. Run from the project directory after preparing the catalogue.
$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path "$PSScriptRoot\..")
if (Test-Path .tools/sdk) { . "$PSScriptRoot/env.ps1" }
if (!(Test-Path src/bank.json) -or !(Test-Path build/starter.zip)) { throw 'Brak danych. Uruchom tools/package_data.py --starter.' }
$env:NODE_ENV = 'production'
npm.cmd run typecheck
if ($LASTEXITCODE) {throw 'TypeScript'}
npm.cmd test
if ($LASTEXITCODE) {throw 'Testy'}
npm.cmd run prebuild
if ($LASTEXITCODE) {throw 'Expo prebuild'}
Push-Location android
try {
    java -classpath gradle/wrapper/gradle-wrapper.jar org.gradle.wrapper.GradleWrapperMain --max-workers=4 '-Dorg.gradle.jvmargs=-Xmx4g -Dfile.encoding=UTF-8' '-PreactNativeArchitectures=arm64-v8a,x86_64' :app:assembleRelease --console=plain
    if ($LASTEXITCODE) {throw 'Gradle'}
} finally {Pop-Location}
New-Item -ItemType Directory -Force dist | Out-Null
$version = (Get-Content -Raw -LiteralPath 'package.json' | ConvertFrom-Json).version
$apk = "dist/Drive-Ready-$version-test.apk"
Copy-Item -LiteralPath 'android/app/build/outputs/apk/release/app-release.apk' -Destination $apk
Get-FileHash -LiteralPath $apk
