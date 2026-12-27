# =============================================================================
# ConstruTrack Android v3.0.6 · Compilador oficial APK + Google Play AAB (SDK 35)
# Creado por AteStackDev (atestackdev@gmail.com)
# =============================================================================
$ErrorActionPreference = 'Stop'
$appRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $appRoot
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$btDir = Get-ChildItem -Path "$sdkRoot\build-tools" -Directory | Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
$androidJar = if (Test-Path "$sdkRoot\platforms\android-35\android.jar") { "$sdkRoot\platforms\android-35\android.jar" } else { "$sdkRoot\platforms\android-34\android.jar" }
$bundletoolJar = "$sdkRoot\bundletool.jar"

if (-not (Test-Path $androidJar)) { throw "No se encontro $androidJar" }
if (-not $btDir) { throw "No se encontro build-tools en $sdkRoot" }

$aapt2 = "$btDir\aapt2.exe"
$d8 = "$btDir\d8.bat"
$zipalign = "$btDir\zipalign.exe"
$apksigner = "$btDir\apksigner.bat"

$work = "$appRoot\build_apk"
if (Test-Path $work) { Remove-Item -Recurse -Force $work }
New-Item -ItemType Directory -Force -Path "$work\compiled_res", "$work\gen", "$work\classes", "$work\dex" | Out-Null

Write-Host "1/7 Compilando recursos XML con aapt2 (Target SDK 35)..." -ForegroundColor Cyan
$resFiles = Get-ChildItem -Path "$appRoot\app\src\main\res" -File -Recurse
foreach ($rf in $resFiles) {
    & $aapt2 compile $rf.FullName -o "$work\compiled_res"
    if ($LASTEXITCODE -ne 0) { throw "aapt2 compile fallo en $($rf.FullName)" }
}

$flatFiles = (Get-ChildItem -Path "$work\compiled_res" -Filter '*.flat').FullName
& $aapt2 link -o "$work\unaligned.apk" -I $androidJar --manifest "$appRoot\app\src\main\AndroidManifest.xml" --java "$work\gen" --auto-add-overlay $flatFiles
if ($LASTEXITCODE -ne 0) { throw "aapt2 link fallo" }

Write-Host "2/7 Compilando codigo Java Android (API 26 -> 35)..." -ForegroundColor Cyan
$javaSources = @((Get-ChildItem -Path "$appRoot\app\src\main\java" -Filter '*.java' -Recurse).FullName) + @((Get-ChildItem -Path "$work\gen" -Filter '*.java' -Recurse).FullName)
& javac -source 8 -target 8 -bootclasspath $androidJar -Xlint:-options -encoding UTF-8 -d "$work\classes" $javaSources
if ($LASTEXITCODE -ne 0) { throw "javac fallo" }
& jar cf "$work\app_classes.jar" -C "$work\classes" .
if ($LASTEXITCODE -ne 0) { throw "jar fallo" }

Write-Host "3/7 Convirtiendo bytecode a Dalvik DEX con d8..." -ForegroundColor Cyan
& $d8 --min-api 26 --lib $androidJar --output "$work\dex" "$work\app_classes.jar"
if ($LASTEXITCODE -ne 0) { throw "d8 fallo" }

Write-Host "4/7 Empaquetando classes.dex dentro del APK..." -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkZip = [System.IO.Compression.ZipFile]::Open("$work\unaligned.apk", [System.IO.Compression.ZipArchiveMode]::Update)
try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apkZip, "$work\dex\classes.dex", "classes.dex", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally {
    $apkZip.Dispose()
}

Write-Host "5/7 Alineando APK con zipalign..." -ForegroundColor Cyan
& $zipalign -f -p 4 "$work\unaligned.apk" "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign fallo" }

Write-Host "6/7 Firmando APK (Esquema V2 + V3) con certificado AteStackDev..." -ForegroundColor Cyan
$keystore = "$appRoot\atestackdev-release.jks"
$ksPass = "ConstruTrack2026!"
if (-not (Test-Path $keystore)) {
    & keytool -genkeypair -v -keystore $keystore -storetype PKCS12 -alias construtrack -keyalg RSA -keysize 2048 -validity 10000 -storepass $ksPass -keypass $ksPass -dname "CN=ConstruTrack, OU=Mobile, O=AteStackDev, L=Caracas, ST=Distrito Capital, C=VE"
    if ($LASTEXITCODE -ne 0) { throw "keytool fallo" }
}

$outWebDir = "$repoRoot\ConstruTrack\src\construtrack\vista\web\descargas"
New-Item -ItemType Directory -Force -Path $outWebDir | Out-Null
$finalApkWeb = "$outWebDir\ConstruTrack.apk"
$finalApkRoot = "$repoRoot\ConstruTrack.apk"
$finalAabRoot = "$repoRoot\ConstruTrack.aab"

& $apksigner sign --ks $keystore --ks-key-alias construtrack --ks-pass "pass:$ksPass" --key-pass "pass:$ksPass" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out $finalApkWeb "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign fallo" }

& $apksigner verify --verbose $finalApkWeb
if ($LASTEXITCODE -ne 0) { throw "apksigner verify fallo" }

Copy-Item -Path $finalApkWeb -Destination $finalApkRoot -Force

if (Test-Path $bundletoolJar) {
    Write-Host "7/7 Generando y firmando Android App Bundle (.aab) para Google Play Store..." -ForegroundColor Cyan
    & $aapt2 link --proto-format -o "$work\proto.apk" -I $androidJar --manifest "$appRoot\app\src\main\AndroidManifest.xml" --auto-add-overlay $flatFiles
    if ($LASTEXITCODE -ne 0) { throw "aapt2 proto link fallo" }

    $baseDir = "$work\aab_base"
    New-Item -ItemType Directory -Force -Path "$baseDir\manifest", "$baseDir\dex" | Out-Null
    [System.IO.Compression.ZipFile]::ExtractToDirectory("$work\proto.apk", "$work\proto_unzipped")
    Move-Item "$work\proto_unzipped\AndroidManifest.xml" "$baseDir\manifest\AndroidManifest.xml" -Force
    Move-Item "$work\proto_unzipped\resources.pb" "$baseDir\resources.pb" -Force
    if (Test-Path "$work\proto_unzipped\res") {
        Move-Item "$work\proto_unzipped\res" "$baseDir\res" -Force
    }
    Copy-Item "$work\dex\classes.dex" "$baseDir\dex\classes.dex" -Force

    $baseZip = "$work\base.zip"
    & jar cfM $baseZip -C $baseDir .
    if ($LASTEXITCODE -ne 0) { throw "jar base.zip fallo" }

    if (Test-Path $finalAabRoot) { Remove-Item -Force $finalAabRoot }
    & java -jar $bundletoolJar build-bundle --modules=$baseZip --output=$finalAabRoot
    if ($LASTEXITCODE -ne 0) { throw "bundletool build-bundle fallo" }

    & jarsigner -keystore $keystore -storepass $ksPass -keypass $ksPass -sigalg SHA256withRSA -digestalg SHA-256 $finalAabRoot construtrack | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "jarsigner AAB fallo" }

    & java -jar $bundletoolJar validate --bundle=$finalAabRoot
    if ($LASTEXITCODE -ne 0) { throw "bundletool validate fallo" }
    Write-Host "AAB GOOGLE PLAY VALIDADO Y FIRMADO: $finalAabRoot ($((Get-Item $finalAabRoot).Length) bytes)" -ForegroundColor Green
}

Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
Write-Host "APK GENERADO Y FIRMADO EXITOSAMENTE: $finalApkRoot ($((Get-Item $finalApkRoot).Length) bytes)" -ForegroundColor Green
