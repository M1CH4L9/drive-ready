$base = (Resolve-Path "$PSScriptRoot\..").Path
$env:JAVA_HOME=(Get-ChildItem "$base\.tools\jdk-17*" -Directory | Select-Object -First 1).FullName
$env:ANDROID_HOME="$base\.tools\sdk"
$env:GRADLE_USER_HOME="$base\.tools\gradle"
$env:Path="$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
$env:CI="1"
$env:EXPO_NO_TELEMETRY='1'
