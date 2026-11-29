$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add('http://127.0.0.1:8000/')

try {
    $listener.Start()
} catch {
    Write-Host 'Port 8000 ist belegt oder der lokale Server konnte nicht gestartet werden.' -ForegroundColor Red
    Write-Host $_.Exception.Message
    Read-Host 'Eingabetaste zum Schließen'
    exit 1
}

$url = 'http://127.0.0.1:8000/'
Write-Host "Flexx-Fit Ernährung läuft unter $url"
Write-Host 'Dieses Fenster geöffnet lassen. Zum Beenden Strg+C drücken.'
Start-Process $url

$types = @{
    '.html' = 'text/html; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'
    '.js' = 'text/javascript; charset=utf-8'
    '.svg' = 'image/svg+xml'
    '.webmanifest' = 'application/manifest+json; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        try {
            $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }
            $candidate = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
            if (-not $candidate.StartsWith($root + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -and $candidate -ne (Join-Path $root 'index.html')) {
                $context.Response.StatusCode = 403
                $context.Response.Close()
                continue
            }
            if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
                $context.Response.StatusCode = 404
                $context.Response.Close()
                continue
            }
            $bytes = [System.IO.File]::ReadAllBytes($candidate)
            $extension = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
            $context.Response.ContentType = if ($types.ContainsKey($extension)) { $types[$extension] } else { 'application/octet-stream' }
            $context.Response.ContentLength64 = $bytes.Length
            $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $context.Response.Close()
        } catch {
            try { $context.Response.StatusCode = 500; $context.Response.Close() } catch {}
        }
    }
} finally {
    $listener.Close()
}
