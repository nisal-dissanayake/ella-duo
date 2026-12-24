@echo off
title ARCH and PEAK demo
cd /d "%~dp0"
if not exist out\index.html call npm run build
node tools\serve.mjs --open
pause
