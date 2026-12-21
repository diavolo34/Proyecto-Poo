# =============================================================================
# ConstruTrack Android v3.0 · Compilador directo de APK universal firmado
# Creado por AteStackDev (atestackdev@gmail.com)
# =============================================================================
$ErrorActionPreference = 'Stop'
$appRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $appRoot
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$btDir = Get-ChildItem -Path "$sdkRoot\build-tools" -Directory | Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
$androidJar = "$sdkRoot\platforms\android-34\android.jar"

if (-not (Test-Path $androidJar)) { throw "No se encontro $androidJar" }
if (-not $btDir) { throw "No se encontro build-tools en $sdkRoot" }

$aapt2 = "$btDir\aapt2.exe"
$d8 = "$btDir\d8.bat"
$zipalign = "$btDir\zipalign.exe"
$apksigner = "$btDir\apksigner.bat"

$work = "$appRoot\build_apk"
if (Test-Path $work) { Remove-Item -Recurse -Force $work }
New-Item -ItemType Directory -Force -Path "$work\compiled_res", "$work\gen", "$work\classes", "$work\dex" | Out-Null

Write-Host "1/6 Compilando recursos XML con aapt2..." -ForegroundColor Cyan
$resFiles = Get-ChildItem -Path "$appRoot\app\src\main\res" -File -Recurse
foreach ($rf in $resFiles) {
    & $aapt2 compile $rf.FullName -o "$work\compiled_res"
    if ($LASTEXITCODE -ne 0) { throw "aapt2 compile fallo en $($rf.FullName)" }
}

$flatFiles = (Get-ChildItem -Path "$work\compiled_res" -Filter '*.flat').FullName
& $aapt2 link -o "$work\unaligned.apk" -I $androidJar --manifest "$appRoot\app\src\main\AndroidManifest.xml" --java "$work\gen" --auto-add-overlay $flatFiles
if ($LASTEXITCODE -ne 0) { throw "aapt2 link fallo" }

Write-Host "2/6 Compilando codigo Java Android (API 26 -> 34)..." -ForegroundColor Cyan
$javaSources = @((Get-ChildItem -Path "$appRoot\app\src\main\java" -Filter '*.java' -Recurse).FullName) + @((Get-ChildItem -Path "$work\gen" -Filter '*.java' -Recurse).FullName)
& javac -source 8 -target 8 -bootclasspath $androidJar -Xlint:-options -encoding UTF-8 -d "$work\classes" $javaSources
if ($LASTEXITCODE -ne 0) { throw "javac fallo" }
& jar cf "$work\app_classes.jar" -C "$work\classes" .
if ($LASTEXITCODE -ne 0) { throw "jar fallo" }

Write-Host "3/6 Convirtiendo bytecode a Dalvik DEX con d8..." -ForegroundColor Cyan
& $d8 --min-api 26 --lib $androidJar --output "$work\dex" "$work\app_classes.jar"
if ($LASTEXITCODE -ne 0) { throw "d8 fallo" }

Write-Host "4/6 Empaquetando classes.dex dentro del APK..." -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkZip = [System.IO.Compression.ZipFile]::Open("$work\unaligned.apk", [System.IO.Compression.ZipArchiveMode]::Update)
try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apkZip, "$work\dex\classes.dex", "classes.dex", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally {
    $apkZip.Dispose()
}

Write-Host "5/6 Alineando APK con zipalign..." -ForegroundColor Cyan
& $zipalign -f -p 4 "$work\unaligned.apk" "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign fallo" }

Write-Host "6/6 Firmando APK (Esquema V1 + V2 + V3) con certificado AteStackDev..." -ForegroundColor Cyan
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

& $apksigner sign --ks $keystore --ks-key-alias construtrack --ks-pass "pass:$ksPass" --key-pass "pass:$ksPass" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out $finalApkWeb "$work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign fallo" }

& $apksigner verify --verbose $finalApkWeb
if ($LASTEXITCODE -ne 0) { throw "apksigner verify fallo" }

Copy-Item -Path $finalApkWeb -Destination $finalApkRoot -Force
Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
Write-Host "APK GENERADO Y FIRMADO EXITOSAMENTE: $finalApkRoot ($((Get-Item $finalApkRoot).Length) bytes)" -ForegroundColor Green
