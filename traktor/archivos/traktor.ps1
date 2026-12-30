# Pone o quita el añadido de Pulse DMX en Traktor Pro 4. Solo añade dos líneas a D2.qml y la carpeta Api.
param(
  [ValidateSet('instalar','quitar')][string]$Accion = 'instalar',
  [string]$Csi = "$env:ProgramFiles\Native Instruments\Traktor Pro 4\Resources64\qml\CSI",
  [string]$Copias = "$env:ProgramData\Pulse DMX\copia-traktor",
  [switch]$SinPreguntas
)
$ErrorActionPreference = 'Stop'
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin -and -not $SinPreguntas) {
  try { Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Accion $Accion" }
  catch { Write-Host 'SIN PERMISO DE ADMINISTRADOR NO SE PUEDE. NO SE HA CAMBIADO NADA.'; Read-Host 'PULSA INTRO PARA CERRAR' }
  exit
}
$utf = New-Object Text.UTF8Encoding($false)
$d2 = Join-Path $Csi 'D2'; $qml = Join-Path $d2 'D2.qml'; $api = Join-Path $d2 'Api'
$marca = ' // PULSE DMX'
function Limpia($t) { [regex]::Replace($t, '[^\r\n]*// PULSE DMX(\r\n|\n)', '') }
function Lee { $b = [IO.File]::ReadAllBytes($qml); if ($b.Length -gt 2 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB) { $script:utf = New-Object Text.UTF8Encoding($true) }; [IO.File]::ReadAllText($qml) }
$codigo = 0
try {
  if (Get-Process | Where-Object { $_.ProcessName -like 'Traktor*' }) { throw 'TRAKTOR ESTÁ ABIERTO. CIÉRRALO Y VUELVE A PROBAR.' }
  if (-not (Test-Path -LiteralPath $qml)) { throw "NO ENCUENTRO LA CARPETA DE TRAKTOR: $d2" }
  $texto = Lee
  if ($Accion -eq 'instalar') {
    $limpio = Limpia $texto
    if ($limpio -match 'ApiModule') { throw 'TRAKTOR YA TIENE OTRO AÑADIDO PARECIDO. NO LO TOCO.' }
    if ((Test-Path -LiteralPath $api) -and $limpio -eq $texto) { throw 'YA HAY UNA CARPETA API QUE NO ES DE PULSE DMX. NO LA TOCO.' }
    if ($limpio -eq $texto) {
      $dest = Join-Path $Copias (Get-Date -Format 'yyyyMMdd-HHmmss')
      New-Item -ItemType Directory -Force -Path $dest | Out-Null
      Copy-Item -LiteralPath $d2 -Destination $dest -Recurse
      if ((Get-FileHash -LiteralPath "$dest\D2\D2.qml").Hash -ne (Get-FileHash -LiteralPath $qml).Hash) { throw 'LA COPIA NO HA SALIDO BIEN. NO SE HA CAMBIADO NADA.' }
      Write-Host "COPIA DE LO ORIGINAL: $dest"
    }
    $nl = if ($limpio.Contains("`r`n")) { "`r`n" } else { "`n" }
    $imp = [regex]::Matches($limpio, '(?m)^import [^\r\n]*(\r\n|\n)')
    if (-not $imp.Count) { throw 'ESTE TRAKTOR ES DISTINTO DE LO ESPERADO. NO SE HA CAMBIADO NADA.' }
    $u = $imp[$imp.Count - 1]
    $nuevo = $limpio.Insert($u.Index + $u.Length, "import `"./Api`"$marca$nl")
    $m = [regex]::Match($nuevo, '(?m)^Mapping\s*\{[^\r\n]*(\r\n|\n)')
    if (-not $m.Success) { throw 'ESTE TRAKTOR ES DISTINTO DE LO ESPERADO. NO SE HA CAMBIADO NADA.' }
    $nuevo = $nuevo.Insert($m.Index + $m.Length, "  ApiModule {}$marca$nl")
    if (Test-Path -LiteralPath $api) { Remove-Item -LiteralPath $api -Recurse -Force }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Api') -Destination $api -Recurse
    [IO.File]::WriteAllText($qml, $nuevo, $utf)
    Write-Host 'LISTO. EL AÑADIDO ESTÁ PUESTO EN TRAKTOR.'
  } else {
    $limpio = Limpia $texto
    if ($limpio -eq $texto) { Write-Host 'EL AÑADIDO NO ESTABA PUESTO. NO HAY NADA QUE QUITAR.' }
    else {
      [IO.File]::WriteAllText($qml, $limpio, $utf)
      if (Test-Path -LiteralPath $api) { Remove-Item -LiteralPath $api -Recurse -Force }
      Write-Host 'LISTO. TRAKTOR ESTÁ COMO ANTES.'
    }
  }
} catch { Write-Host $_.Exception.Message -ForegroundColor Yellow; $codigo = 1 }
if (-not $SinPreguntas) { Read-Host 'PULSA INTRO PARA CERRAR' | Out-Null }
exit $codigo
