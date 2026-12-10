$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

if (Get-Command py -ErrorAction SilentlyContinue) {
  $ServerPath = (Get-Command py).Source
  $ServerArgs = @('-3', '-m', 'http.server')
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
  $ServerPath = (Get-Command python).Source
  $ServerArgs = @('-m', 'http.server')
} else {
  Write-Host 'Python 3 is required for the included local server. Install Python or use another static HTTP server.' -ForegroundColor Red
  Read-Host 'Press Enter to exit'
  exit 1
}

$Port = 8765
while ($Port -le 8775) {
  $Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
  try { $Listener.Start(); $Listener.Stop(); break }
  catch { $Port++ }
}
if ($Port -gt 8775) { throw 'Ports 8765-8775 are already in use. Close another server and try again.' }

$PidFile = Join-Path $env:TEMP 'pulse-studio-server.pid'
$Arguments = $ServerArgs + @([string]$Port, '--bind', '127.0.0.1')
$Process = Start-Process -FilePath $ServerPath -ArgumentList $Arguments -WorkingDirectory $ProjectRoot -PassThru -NoNewWindow
Set-Content -Path $PidFile -Value $Process.Id
$Url = "http://127.0.0.1:$Port/"
Start-Sleep -Milliseconds 900
if ($Process.HasExited) { Remove-Item $PidFile -Force -ErrorAction SilentlyContinue; throw 'The static server exited unexpectedly.' }
Write-Host "Pulse Studio is running at $Url" -ForegroundColor Green
Write-Host 'Keep this window open while using the application. Press CTRL+C to stop.' -ForegroundColor Yellow
Start-Process $Url
Wait-Process -Id $Process.Id
Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
