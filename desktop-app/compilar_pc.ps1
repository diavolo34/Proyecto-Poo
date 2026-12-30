$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $PSScriptRoot
$dirDesktop = $PSScriptRoot
$pngOrigen = Join-Path $raiz "ConstruTrack\src\construtrack\vista\web\img\icon-512.png"
$icoDestino = Join-Path $dirDesktop "construtrack.ico"
$csOrigen = Join-Path $dirDesktop "ConstruTrackApp.cs"
$dirDescargasWeb = Join-Path $raiz "ConstruTrack\src\construtrack\vista\web\descargas"
$exeWeb = Join-Path $dirDescargasWeb "ConstruTrack_PC.exe"
$exeRaiz = Join-Path $raiz "ConstruTrack_PC.exe"
$exeVersionado = Join-Path $raiz "ConstruTrack_PC_v3.1.0.exe"

Write-Host "1/3 Generando icono multi-resolucion de Windows (construtrack.ico: 16, 32, 48, 256 px)..."
Add-Type -AssemblyName System.Drawing
$imgBase = [System.Drawing.Image]::FromFile($pngOrigen)
try {
    $tamanos = @(16, 32, 48, 256)
    $framesPng = New-Object System.Collections.Generic.List[byte[]]

    foreach ($t in $tamanos) {
        $bmp = New-Object System.Drawing.Bitmap($t, $t, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.Clear([System.Drawing.Color]::Transparent)
        $g.DrawImage($imgBase, 0, 0, $t, $t)
        $g.Dispose()

        $msFrame = New-Object System.IO.MemoryStream
        $bmp.Save($msFrame, [System.Drawing.Imaging.ImageFormat]::Png)
        $bmp.Dispose()
        $framesPng.Add($msFrame.ToArray())
        $msFrame.Dispose()
    }

    $msIco = New-Object System.IO.MemoryStream
    $bw = New-Object System.IO.BinaryWriter($msIco)
    # ICONDIR header (Reserved=0, Type=1, Count=N)
    $bw.Write([UInt16]0)
    $bw.Write([UInt16]1)
    $bw.Write([UInt16]$tamanos.Count)

    $offsetDatos = 6 + (16 * $tamanos.Count)
    for ($i = 0; $i -lt $tamanos.Count; $i++) {
        $dim = $tamanos[$i]
        $dimByte = if ($dim -ge 256) { [byte]0 } else { [byte]$dim }
        $datos = $framesPng[$i]
        $bw.Write($dimByte)                 # bWidth
        $bw.Write($dimByte)                 # bHeight
        $bw.Write([byte]0)                  # bColorCount
        $bw.Write([byte]0)                  # bReserved
        $bw.Write([UInt16]1)                # wPlanes
        $bw.Write([UInt16]32)               # wBitCount
        $bw.Write([UInt32]$datos.Length)    # dwBytesInRes
        $bw.Write([UInt32]$offsetDatos)     # dwImageOffset
        $offsetDatos += $datos.Length
    }

    for ($i = 0; $i -lt $tamanos.Count; $i++) {
        $bw.Write($framesPng[$i])
    }
    $bw.Flush()
    [System.IO.File]::WriteAllBytes($icoDestino, $msIco.ToArray())
    $bw.Dispose()
    $msIco.Dispose()
} finally {
    $imgBase.Dispose()
}

Write-Host "2/3 Compilando ConstruTrack_PC.exe (Windows 10/11 AnyCPU, sin dependencias externas)..."
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    $csc = "C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
}
if (-not (Test-Path $csc)) {
    throw "No se encontro el compilador nativo csc.exe de .NET Framework 4."
}

New-Item -ItemType Directory -Force -Path $dirDescargasWeb | Out-Null
& $csc /nologo /target:winexe /optimize+ /platform:anycpu `
    "/win32icon:$icoDestino" `
    "/out:$exeWeb" `
    /reference:System.dll `
    /reference:System.Drawing.dll `
    /reference:System.Windows.Forms.dll `
    "$csOrigen"

if ($LASTEXITCODE -ne 0 -or -not (Test-Path $exeWeb)) {
    throw "Fallo la compilacion de ConstruTrack_PC.exe (codigo $LASTEXITCODE)"
}

Write-Host "3/3 Copiando entregables locales..."
Copy-Item -Force $exeWeb $exeRaiz
Copy-Item -Force $exeWeb $exeVersionado
Copy-Item -Force $icoDestino (Join-Path $raiz "ConstruTrack\src\construtrack\vista\web\favicon.ico")

$infoExe = Get-Item $exeWeb
$bytesExe = [System.IO.File]::ReadAllBytes($exeWeb)
if ($bytesExe[0] -ne 0x4D -or $bytesExe[1] -ne 0x5A) {
    throw "El archivo generado no contiene una cabecera PE MZ valida."
}
Write-Host ("EJECUTABLE WINDOWS GENERADO EXITOSAMENTE: {0} ({1} bytes)" -f $exeWeb, $infoExe.Length)
