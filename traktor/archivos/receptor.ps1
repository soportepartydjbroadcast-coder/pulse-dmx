# Recibe lo que envía Traktor en este mismo PC y lo enseña en una página. Nada sale a internet.
param([int]$Puerto = 17830, [switch]$SinNavegador)
$ErrorActionPreference = 'Stop'
$h = New-Object Net.HttpListener
$h.Prefixes.Add("http://localhost:$Puerto/")
try { $h.Start() } catch { Write-Host 'NO PUEDO ESCUCHAR A TRAKTOR. ¿YA TIENES ABIERTA OTRA VENTANA DE LA PRUEBA?'; exit 1 }
$decks = @{}; $canales = @{}; $reloj = @{}; $total = 0
$cr = [Diagnostics.Stopwatch]::StartNew()
$registro = Join-Path (Split-Path $PSScriptRoot) 'registro.txt'
$utf = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText($registro, "PRUEBA $(Get-Date -Format s)`r`n", $utf)
$pagina = [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'pagina.html'))
function Contesta($c, $codigo, $tipo, $bytes) {
  $c.Response.StatusCode = $codigo
  if ($bytes) { $c.Response.ContentType = $tipo; $c.Response.ContentLength64 = $bytes.Length; $c.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
  $c.Response.Close()
}
Write-Host 'ESPERANDO A TRAKTOR. NO CIERRES ESTA VENTANA DURANTE LA PRUEBA.'
if (-not $SinNavegador) { Start-Process "http://localhost:$Puerto/" }
while ($h.IsListening) {
  $c = $h.GetContext()
  try {
    $ruta = $c.Request.Url.AbsolutePath
    if ($c.Request.HttpMethod -eq 'POST') {
      $l = New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8); $cuerpo = $l.ReadToEnd()
      Contesta $c 204 $null $null
      $total++; $ms = $cr.ElapsedMilliseconds
      $p = $ruta.Trim('/').Split('/'); $quien = if ($p.Count -gt 1) { $p[1] } else { 'maestro' }
      $datos = $cuerpo | ConvertFrom-Json
      $caja = switch ($p[0]) { 'deckLoaded' { $decks } 'updateDeck' { $decks } 'updateChannel' { $canales } 'updateMasterClock' { $reloj } default { $null } }
      if ($null -eq $caja) { continue }
      if (-not $caja.ContainsKey($quien)) { $caja[$quien] = @{} }
      foreach ($x in $datos.PSObject.Properties) { $caja[$quien][$x.Name] = $x.Value }
      $caja[$quien]['recibido'] = $ms
      if ($p[0] -eq 'deckLoaded') { $f = [string]$datos.filePath; $caja[$quien]['hayArchivo'] = [bool]($f -and (Test-Path -LiteralPath $f)) }
      if ($total -le 20000) { [IO.File]::AppendAllText($registro, "$ms $ruta $cuerpo`r`n", $utf) }
    } elseif ($ruta -eq '/estado') {
      $j = @{ ahora = $cr.ElapsedMilliseconds; total = $total; decks = $decks; canales = $canales; reloj = $reloj } | ConvertTo-Json -Depth 5 -Compress
      Contesta $c 200 'application/json; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes($j))
    } elseif ($ruta -eq '/') { Contesta $c 200 'text/html; charset=utf-8' $pagina }
    else { Contesta $c 404 $null $null }
  } catch { try { $c.Response.Abort() } catch {} }
}
