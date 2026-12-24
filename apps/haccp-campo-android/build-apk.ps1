$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$tools = Join-Path $env:LOCALAPPDATA "haccp-android-tools"

if (-not $env:JAVA_HOME) {
  $portableJdk = Get-ChildItem (Join-Path $tools "jdk") -Directory -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName "bin\java.exe") } |
    Select-Object -First 1
  if ($portableJdk) { $env:JAVA_HOME = $portableJdk.FullName }
}

if (-not $env:JAVA_HOME) {
  $jdk = Get-ChildItem "C:\Program Files\Microsoft","C:\Program Files\Java","C:\Program Files\Android\Android Studio\jbr" -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName "bin\java.exe") } |
    Select-Object -First 1
  if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
}

if (-not $env:ANDROID_HOME) {
  $portableSdk = Join-Path $tools "android-sdk"
  if (Test-Path $portableSdk) { $env:ANDROID_HOME = $portableSdk }
}

if (-not $env:ANDROID_HOME) {
  $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
  if (Test-Path $sdk) { $env:ANDROID_HOME = $sdk }
}

$gradle = $null
if (Test-Path ".\gradlew.bat") {
  $gradle = ".\gradlew.bat"
} else {
  $portableGradle = Join-Path $tools "gradle\gradle-8.7\bin\gradle.bat"
  if (Test-Path $portableGradle) { $gradle = $portableGradle }
}

if (-not $gradle) {
  throw "Gradle non trovato. Installa JDK 17, Android SDK 34 e Gradle 8.7."
}

& $gradle assembleDebug
$apk = Join-Path $root "app\build\outputs\apk\debug\app-debug.apk"
$destDir = Join-Path $root "..\..\public\haccp-campo"
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
Copy-Item $apk (Join-Path $destDir "HaccpCampo.apk") -Force
Write-Host "APK copiato in public/haccp-campo/HaccpCampo.apk"
