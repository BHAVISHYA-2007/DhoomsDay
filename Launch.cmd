@echo off
cd /d "%~dp0"
if not exist node_modules\tsx (
  call npm ci
  if errorlevel 1 goto failed
)
if not exist dist\index.html (
  call npm run build
  if errorlevel 1 goto failed
)
if exist .venv\Scripts\python.exe (
  start "RAKSHA-X detector" /min .venv\Scripts\python.exe -m uvicorn engine:app --host 127.0.0.1 --port 8070
)
set PORT=4080
start "Open RAKSHA-X" /min node -e "let tries=0;const t=setInterval(async()=>{if(++tries>45)process.exit(1);try{const r=await fetch('http://127.0.0.1:4080/api/state');if(r.ok){clearInterval(t);require('child_process').execFile('explorer.exe',['http://127.0.0.1:4080'])}}catch{}},500)"
call npm start
if errorlevel 1 goto failed
exit /b
:failed
echo Launch failed. Check Node.js 22.20 or later and see README.md.
pause

