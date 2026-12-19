# Genera le icone PNG dell'estensione (cerchio blu con orologio).
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $out | Out-Null
foreach ($s in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $blue = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(26, 115, 232))
  $g.FillEllipse($blue, 0, 0, $s - 1, $s - 1)
  $w = [Math]::Max(1.5, $s / 11)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), $w
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $c = ($s - 1) / 2
  $r = $s * 0.30
  $g.DrawEllipse($pen, $c - $r, $c - $r, 2 * $r, 2 * $r)
  $g.DrawLine($pen, $c, $c, $c, $c - $r * 0.65)
  $g.DrawLine($pen, $c, $c, $c + $r * 0.5, $c + $r * 0.3)
  $g.Dispose()
  $bmp.Save((Join-Path $out "$s.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}
Write-Output "Icone create in $out"
