# Knobelkiste am Windows-PC: kleiner Webserver nur für diesen PC (localhost),
# danach öffnet sich die Knobelkiste im Standard-Browser.
# Wird von „4 - Am Windows-PC spielen.cmd“ gestartet. Zum Beenden das Fenster schließen.
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $PSScriptRoot) '3 - Knobelkiste-App'))
if (-not (Test-Path -LiteralPath (Join-Path $root 'index.html'))) {
  Write-Host "Der Ordner '3 - Knobelkiste-App' wurde nicht gefunden. Bitte die ZIP-Datei zuerst ganz entpacken."
  Read-Host 'Eingabetaste zum Schließen'
  exit 1
}
$rootPrefix = $root.TrimEnd('\') + '\'

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'
  '.webmanifest' = 'application/manifest+json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'
}

# Immer derselbe Port, damit der Spielstand erhalten bleibt; nur wenn er belegt ist, ein anderer.
$listener = $null
foreach ($p in 8123..8140) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$p/")
    $l.Start()
    $listener = $l; $port = $p; break
  } catch { }
}
if (-not $listener) {
  Write-Host 'Kein freier Anschluss gefunden (8123 bis 8140).'
  Read-Host 'Eingabetaste zum Schließen'
  exit 1
}

$url = "http://localhost:$port/"
Write-Host "Knobelkiste läuft unter $url"
Write-Host 'Dieses Fenster offen lassen, solange gespielt wird. Zum Beenden das Fenster schließen.'
if (-not $env:KNOBELKISTE_TEST) { Start-Process $url }  # beim Testen keinen Browser öffnen

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $full = [IO.Path]::GetFullPath((Join-Path $root ($rel -replace '/', '\')))
    if ($full.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $full -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($full)
      $ext = [IO.Path]::GetExtension($full).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $res.AddHeader('Cache-Control', 'no-cache')
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $res.StatusCode = 404
    }
  } catch { } finally {
    try { $res.Close() } catch { }
  }
}
