param(
  [Parameter(Mandatory)][string]$JavaHome,
  [Parameter(Mandatory)][string]$AndroidSdk
)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$repo = Split-Path -Parent $PSScriptRoot
$jdk = Join-Path $JavaHome 'bin'
$tools = Join-Path $AndroidSdk 'build-tools/36.1.0'
$platform = Join-Path $AndroidSdk 'platforms/android-36.1/android.jar'
$staging = Join-Path $repo ('node_modules/.spendwise-android-test-' + [guid]::NewGuid().ToString('N'))
$keyDirectory = Join-Path $repo '.android-test-local'
$key = Join-Path $keyDirectory 'test-key.jks'

Push-Location $repo
try {
  npm run build
  $output = Join-Path $repo 'dist/android-test'
  New-Item -ItemType Directory -Force $output, $keyDirectory, "$staging/classes", "$staging/dex", "$staging/content/assets" | Out-Null

  Copy-Item 'dist/index.html' "$staging/content/assets"
  Copy-Item 'dist/assets','dist/favicon.svg','dist/icons.svg' "$staging/content/assets" -Recurse -Force

  & "$jdk/javac.exe" --release 8 -classpath $platform -d "$staging/classes" "$PSScriptRoot/MainActivity.java"
  & "$jdk/jar.exe" --create --file "$staging/app-classes.jar" -C "$staging/classes" .
  & "$jdk/java.exe" -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 24 --lib $platform --output "$staging/dex" "$staging/app-classes.jar"
  & "$tools/aapt2.exe" compile --dir "$PSScriptRoot/res" -o "$staging/resources.zip"
  & "$tools/aapt2.exe" link -I $platform --manifest "$PSScriptRoot/AndroidManifest.xml" -o "$staging/unsigned.apk" "$staging/resources.zip"
  & "$jdk/jar.exe" --update --file "$staging/unsigned.apk" -C "$staging/dex" classes.dex -C "$staging/content" assets
  & "$tools/zipalign.exe" -f -p 4 "$staging/unsigned.apk" "$staging/aligned.apk"

  if (!(Test-Path -LiteralPath $key)) {
    & "$jdk/keytool.exe" -genkeypair -keystore $key -storepass android -keypass android -alias spendwisetest -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=SpendWise Local Test'
  }

  $apk = Join-Path $output 'SpendWise-Android-Test.apk'
  & "$jdk/java.exe" -jar "$tools/lib/apksigner.jar" sign --ks $key --ks-pass pass:android --key-pass pass:android --out $apk "$staging/aligned.apk"
  & "$jdk/java.exe" -jar "$tools/lib/apksigner.jar" verify $apk
  & "$tools/zipalign.exe" -c -p 4 $apk
  Write-Output $apk
} finally {
  Pop-Location
}
