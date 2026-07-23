@echo off
cd /d "%~dp0"
echo MODO SIMULACAO - nada sera copiado nem apagado.
echo.
node backup.js --simular
echo.
pause
