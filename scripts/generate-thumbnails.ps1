#requires -Version 5.1
<#
.SYNOPSIS
  Generates lightweight 16:9 theme previews for the TV OS settings menu.

.DESCRIPTION
  Reads every image inside ./Theme/<theme-name>/ and writes a cover-cropped
  JPEG preview to ./Theme/_thumbs/<theme-slug>.jpg. Run this before
  scripts/generate-manifest.js whenever wallpapers change.

.USAGE
  powershell -ExecutionPolicy Bypass -File scripts/generate-thumbnails.ps1
  powershell -ExecutionPolicy Bypass -File scripts/generate-thumbnails.ps1 -Force
#>

param(
  [int]$Width = 640,
  [int]$Height = 360,
  [int]$Quality = 80,
  [switch]$Force
)

Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$themeRoot = Join-Path $projectRoot 'Theme'
$thumbRoot = Join-Path $themeRoot '_thumbs'
$imageExtensions = @('.png', '.jpg', '.jpeg', '.webp', '.svg', '.avif', '.gif')

if (-not (Test-Path -LiteralPath $themeRoot)) {
  throw "Theme directory not found: $themeRoot"
}

New-Item -ItemType Directory -Force -Path $thumbRoot | Out-Null

function Get-Slug([string]$Name) {
  $slug = $Name.ToLowerInvariant() -replace '[^a-z0-9]+', '-'
  $slug = $slug.Trim('-')
  if ([string]::IsNullOrWhiteSpace($slug)) { return 'theme' }
  return $slug
}

function Get-JpegEncoder {
  return [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' } |
    Select-Object -First 1
}

$jpegEncoder = Get-JpegEncoder
if (-not $jpegEncoder) {
  throw 'No JPEG encoder is available on this system.'
}

$qualityEncoder = [System.Drawing.Imaging.Encoder]::Quality
$created = 0
$skipped = 0
$failed = 0

$themes = Get-ChildItem -LiteralPath $themeRoot -Directory |
  Where-Object { $_.Name -notlike '_*' -and $_.Name -notlike '.*' } |
  Sort-Object Name

foreach ($theme in $themes) {
  $slug = Get-Slug $theme.Name
  $outputPath = Join-Path $thumbRoot "$slug.jpg"

  if ((Test-Path -LiteralPath $outputPath) -and -not $Force) {
    $skipped += 1
    Write-Host "  skip  $($theme.Name) (thumbnail exists)"
    continue
  }

  $images = @(Get-ChildItem -LiteralPath $theme.FullName -File |
    Where-Object { $imageExtensions -contains $_.Extension.ToLowerInvariant() } |
    Sort-Object Name)

  if ($images.Count -eq 0) {
    $skipped += 1
    Write-Host "  skip  $($theme.Name) (no images)"
    continue
  }

  $saved = $false

  foreach ($imageFile in $images) {
    $source = $null
    $bitmap = $null
    $graphics = $null

    try {
      $source = [System.Drawing.Image]::FromFile($imageFile.FullName)
      if ($source.Width -lt 1 -or $source.Height -lt 1) {
        throw 'Invalid image dimensions.'
      }

      $scale = [Math]::Max($Width / $source.Width, $Height / $source.Height)
      $sourceWidth = [Math]::Max(1, [Math]::Floor($Width / $scale))
      $sourceHeight = [Math]::Max(1, [Math]::Floor($Height / $scale))
      $sourceX = [Math]::Max(0, [Math]::Floor(($source.Width - $sourceWidth) / 2))
      $sourceY = [Math]::Max(0, [Math]::Floor(($source.Height - $sourceHeight) / 2))

      $bitmap = New-Object System.Drawing.Bitmap($Width, $Height)
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

      $destinationRect = New-Object System.Drawing.Rectangle(0, 0, $Width, $Height)
      $sourceRect = New-Object System.Drawing.Rectangle($sourceX, $sourceY, $sourceWidth, $sourceHeight)
      $graphics.DrawImage(
        $source,
        $destinationRect,
        $sourceRect,
        [System.Drawing.GraphicsUnit]::Pixel
      )

      $encoderParameters = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $encoderParameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
        $qualityEncoder,
        [long]$Quality
      )

      $bitmap.Save($outputPath, $jpegEncoder, $encoderParameters)
      $encoderParameters.Dispose()
      $saved = $true
      $created += 1
      Write-Host "  build $($theme.Name) <- $($imageFile.Name)"
      break
    }
    catch {
      Write-Warning "Could not create thumbnail for $($theme.Name) from $($imageFile.Name): $($_.Exception.Message)"
    }
    finally {
      if ($graphics) { $graphics.Dispose() }
      if ($bitmap) { $bitmap.Dispose() }
      if ($source) { $source.Dispose() }
    }
  }

  if (-not $saved) {
    $failed += 1
    Write-Warning "No usable image found for theme: $($theme.Name)"
  }
}

Write-Host ''
Write-Host "Thumbnail previews ready in ./Theme/_thumbs"
Write-Host "  created: $created, skipped: $skipped, failed: $failed"
Write-Host 'Now run: node scripts/generate-manifest.js'
