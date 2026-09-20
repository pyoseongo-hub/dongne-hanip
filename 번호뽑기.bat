@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 로또 번호뽑기 — 이론 43개 짬뽕
node scripts\lotto\lotto-mix.mjs --ask
echo.
echo  (이 창은 아무 키나 누르면 닫힙니다)
pause >nul
