Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 256, 256
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

$p1 = New-Object System.Drawing.Point 0, 0
$p2 = New-Object System.Drawing.Point 256, 256
$c1 = [System.Drawing.Color]::FromArgb(99, 102, 241)
$c2 = [System.Drawing.Color]::FromArgb(236, 72, 153)
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $p1, $p2, $c1, $c2

$g.FillEllipse($brush, 10, 10, 236, 236)

$whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
[System.Drawing.PointF[]]$pts = @(
    (New-Object System.Drawing.PointF 95, 75),
    (New-Object System.Drawing.PointF 185, 128),
    (New-Object System.Drawing.PointF 95, 181)
)
$g.FillPolygon($whiteBrush, $pts)

$destDir = "$PSScriptRoot\server\public"
if (!(Test-Path $destDir)) { New-Item -ItemType Directory -Path $destDir -Force }

$pngPath = "$destDir\icon.png"
$icoPath = "$destDir\icon.ico"

$bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream ($icoPath, [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()

$g.Dispose()
$bmp.Dispose()
Write-Host "Icons generated successfully at $destDir"
