@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 로또 내 번호
node scripts\lotto\lotto-add.mjs --show
echo  (이 창은 아무 키나 누르면 닫힙니다)
pause >nul
