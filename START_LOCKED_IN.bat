@echo off
setlocal
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3001/api/health' -TimeoutSec 1; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  wscript.exe //B "%~dp0scripts\start-hidden.vbs"
  powershell -NoProfile -ExecutionPolicy Bypass -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3001/api/health' -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Milliseconds 250 }; exit 1"
)

start "" msedge "http://127.0.0.1:3001" || start "" "http://127.0.0.1:3001"
