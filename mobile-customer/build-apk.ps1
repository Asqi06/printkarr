$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
New-Item -ItemType Directory -Force -Path "$root\.gradle-cache", "$root\.tmp" | Out-Null

$env:JAVA_HOME = if (Test-Path "C:\Program Files\Android\Android Studio\jbr") {
  "C:\Program Files\Android\Android Studio\jbr"
} else {
  $env:JAVA_HOME
}
$env:ANDROID_HOME = if (Test-Path "D:\Android-SDK") { "D:\Android-SDK" } else { $env:ANDROID_HOME }
$env:GRADLE_USER_HOME = "$root\.gradle-cache"
$env:TEMP = "$root\.tmp"
$env:TMP = "$root\.tmp"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

Push-Location $PSScriptRoot
try {
  if (-not (Test-Path "$PSScriptRoot\android")) {
    npx expo prebuild --platform android --no-install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
  $appGradle = "$PSScriptRoot\android\app\build.gradle"
  if (Test-Path $appGradle) {
    $raw = Get-Content $appGradle -Raw
    if ($raw -notmatch 'buildStagingDirectory') {
      $patch = "    androidResources {`r`n        ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'`r`n    }`r`n    externalNativeBuild {`r`n        cmake {`r`n            buildStagingDirectory = file(`"E:/pc`")`r`n        }`r`n    }"
      $raw = $raw -replace "    androidResources \{\r?\n        ignoreAssetsPattern '!\.svn:!\.git:!\.ds_store:!\*\.scc:!CVS:!thumbs\.db:!picasa\.ini:!\*~'\r?\n    \}", $patch
      $raw = $raw -replace '(buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL",[^\r\n]+)', "`$1`r`n        externalNativeBuild { cmake { arguments `"-DCMAKE_OBJECT_PATH_MAX=230`" } }"
      Set-Content $appGradle $raw -NoNewline
    }
  }
  $rootGradle = "$PSScriptRoot\android\build.gradle"
  if (Test-Path $rootGradle) {
    $rRaw = Get-Content $rootGradle -Raw
    if ($rRaw -notmatch 'E:/pc/\$\{sub\.name\}') {
      $rRaw += "`r`nsubprojects { sub ->`r`n  sub.plugins.withId('com.android.library') {`r`n    sub.android.externalNativeBuild.cmake.buildStagingDirectory = file(`"E:/pc/`${sub.name}`")`r`n  }`r`n}`r`n"
      Set-Content $rootGradle $rRaw -NoNewline
    }
  }
  Set-Location "$PSScriptRoot\android"
  .\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  $apk = "$PSScriptRoot\android\app\build\outputs\apk\release\app-release.apk"
  if (Test-Path $apk) {
    $out = "$PSScriptRoot\PrintKarr-Customer-v1.0.0.apk"
    Copy-Item $apk $out -Force
    Write-Host "`nAPK ready: $out" -ForegroundColor Green
  }
} finally {
  Pop-Location
}
