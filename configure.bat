@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -X utf8 scripts\configure_site.py
) else (
  python -X utf8 scripts\configure_site.py
)
pause
