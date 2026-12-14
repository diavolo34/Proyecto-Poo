# =============================================================================
# ConstruTrack · Compilar y Ejecutar SIN NetBeans (Windows PowerShell)
# Creado por AteStackDev (atestackdev@gmail.com)
# Uso:
#   .\compilar_y_ejecutar.ps1                  -> Modo producción
#   .\compilar_y_ejecutar.ps1 --demo           -> Modo demostración con datos
#   .\compilar_y_ejecutar.ps1 --sin-ventana    -> Solo servidor web (http://localhost:8080)
# Para usar PostgreSQL propio, define antes:
#   $env:DATABASE_URL = "postgres://construtrack:clave@localhost:5432/construtrack"
# =============================================================================
$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

$libDir = Join-Path $PSScriptRoot "ConstruTrack\lib"
New-Item -ItemType Directory -Path $libDir -Force | Out-Null
$pgJar = Join-Path $libDir "postgresql-42.7.4.jar"

if (-not (Test-Path $pgJar)) {
    Write-Host "Descargando driver oficial PostgreSQL JDBC (postgresql-42.7.4.jar)..." -ForegroundColor Cyan
    try {
        curl.exe -sSfL -o $pgJar "https://repo1.maven.org/maven2/org/postgresql/postgresql/42.7.4/postgresql-42.7.4.jar"
    } catch {
        Write-Warning "No se pudo descargar postgresql-42.7.4.jar automáticamente (sin internet). Si no usas DATABASE_URL, funcionará en modo local."
    }
}

Write-Host "Compilando ConstruTrack (JDK 17+)..." -ForegroundColor Cyan
$buildOut = Join-Path $PSScriptRoot "ConstruTrack\build\classes"
if (Test-Path $buildOut) { Remove-Item $buildOut -Recurse -Force }
New-Item -ItemType Directory -Path $buildOut -Force | Out-Null

$sourcesFile = Join-Path $PSScriptRoot "ConstruTrack\build\sources.txt"
Get-ChildItem -Path "ConstruTrack\src" -Recurse -Filter "*.java" | ForEach-Object { '"' + ($_.FullName -replace '\\','/') + '"' } | Set-Content -Path $sourcesFile -Encoding ASCII
javac --release 17 -encoding UTF-8 -cp "ConstruTrack\lib\*" -d $buildOut "@$sourcesFile"
if ($LASTEXITCODE -ne 0) { throw "Error de compilación en ConstruTrack." }

$srcRoot = (Resolve-Path "ConstruTrack\src").Path
Get-ChildItem -Path $srcRoot -Recurse -File | Where-Object { $_.Extension -ne ".java" } | ForEach-Object {
    $rel = $_.FullName.Substring($srcRoot.Length + 1)
    $dest = Join-Path $buildOut $rel
    New-Item -ItemType Directory -Path (Split-Path $dest) -Force | Out-Null
    Copy-Item $_.FullName $dest -Force
}

New-Item -ItemType Directory -Path "ConstruTrack\dist" -Force | Out-Null
$mfPath = Join-Path $PSScriptRoot "ConstruTrack\build\MANIFEST.MF"
[System.IO.File]::WriteAllText($mfPath, "Manifest-Version: 1.0`r`nMain-Class: construtrack.App`r`nClass-Path: ../lib/postgresql-42.7.4.jar lib/postgresql-42.7.4.jar`r`n", [System.Text.Encoding]::ASCII)
jar cfm "ConstruTrack\dist\ConstruTrack.jar" $mfPath -C $buildOut .

Write-Host "Iniciando ConstruTrack · AteStackDev..." -ForegroundColor Green
java -cp "ConstruTrack\dist\ConstruTrack.jar;ConstruTrack\lib\*" construtrack.App @args
