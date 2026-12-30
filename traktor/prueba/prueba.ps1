# Prueba en un Windows de verdad: poner, repetir, quitar, y recibir datos como los de Traktor
$ErrorActionPreference='Stop'; $k=Split-Path $PSScriptRoot; $t=Join-Path $env:TEMP 'csi'; $q="$t\D2\D2.qml"
function Falla($m){ throw "MAL: $m" }
foreach($crlf in $false,$true){
  Remove-Item $t,"$t-c" -Recurse -Force -ErrorAction SilentlyContinue; New-Item -ItemType Directory $t|Out-Null; Copy-Item "$PSScriptRoot\D2" $t -Recurse
  $x=[IO.File]::ReadAllText($q).Replace("`r`n","`n"); if($crlf){$x=$x.Replace("`n","`r`n")}; [IO.File]::WriteAllText($q,$x)
  $antes=(Get-FileHash $q).Hash
  function Pon($a){ powershell -NoProfile -ExecutionPolicy Bypass -File "$k\archivos\traktor.ps1" -Accion $a -Csi $t -Copias "$t-c" -SinPreguntas | Out-Host; $LASTEXITCODE }
  foreach($v in 1,2){ if((Pon instalar) -ne 0){Falla 'instalar'} }
  $y=[IO.File]::ReadAllText($q); if(([regex]::Matches($y,'ApiModule \{\}')).Count -ne 1 -or ([regex]::Matches($y,'import "./Api"')).Count -ne 1){Falla 'lineas'}
  if(-not (Test-Path "$t\D2\Api\ApiDeck.qml")){Falla 'Api'}; if(@(Get-ChildItem "$t-c").Count -ne 1){Falla 'copias'}
  if((Pon quitar) -ne 0){Falla 'quitar'}; if((Get-FileHash $q).Hash -ne $antes -or (Test-Path "$t\D2\Api")){Falla 'no queda igual'}
  "BIEN poner y quitar, crlf=$crlf"
}
$y.Substring(0,500)
if((powershell -NoProfile -ExecutionPolicy Bypass -File "$k\archivos\traktor.ps1" -Csi C:\nada -SinPreguntas; $LASTEXITCODE)[-1] -ne 1){Falla 'carpeta inexistente'}
$r=Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$k\archivos\receptor.ps1`" -SinNavegador" -PassThru
try{
  $u='http://localhost:17830'; for($i=0;$i -lt 40;$i++){try{Invoke-WebRequest "$u/estado" -UseBasicParsing|Out-Null;break}catch{Start-Sleep -Milliseconds 500}}
  $f=Join-Path $env:TEMP 'CANCIÓN ñ [1].mp3'; Set-Content -LiteralPath $f 'x'
  function Manda($p,$o){ Invoke-WebRequest "$u/$p" -Method Post -UseBasicParsing -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes(($o|ConvertTo-Json)))|Out-Null }
  Manda 'deckLoaded/A' @{filePath=$f;title='CANCIÓN ñ';artist='X';elapsedTime=1.5;trackLength=200;bpm=128;tempo=1;isPlaying=$true}
  Manda 'updateChannel/1' @{onAirLevel=0.5}; Manda 'updateMasterClock' @{deck='A';bpm=128}
  $c=[Diagnostics.Stopwatch]::StartNew(); 1..200|%{Manda 'updateDeck/A' @{elapsedTime=$_/4}}; "200 avisos en $($c.ElapsedMilliseconds) ms"
  try{Invoke-WebRequest "$u/updateDeck/B" -Method Post -UseBasicParsing -Body '{roto'|Out-Null}catch{}
  $e=[Text.Encoding]::UTF8.GetString((New-Object Net.WebClient).DownloadData("$u/estado"))|ConvertFrom-Json
  $e|ConvertTo-Json -Depth 5
  if($e.decks.A.title -ne 'CANCIÓN ñ' -or -not $e.decks.A.hayArchivo -or $e.decks.A.elapsedTime -ne 50 -or $e.reloj.''.deck -ne 'A'){Falla 'estado'}
  if((Invoke-WebRequest $u -UseBasicParsing).Content -notmatch 'PRUEBA DE TRAKTOR'){Falla 'pagina'}
  'BIEN recibe'
}finally{Stop-Process -Id $r.Id -Force}
