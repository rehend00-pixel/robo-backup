@echo off
cd /d "%~dp0"
echo Mostrando a janela do lembrete de quarta-feira...
powershell -ExecutionPolicy Bypass -File "%~dp0lembrete.ps1"
