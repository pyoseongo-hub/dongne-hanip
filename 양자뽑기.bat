@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 로또 양자뽑기
echo  최신 당첨번호를 받는 중입니다... (약 10초)
del "%TEMP%\lotto-new.txt" >nul 2>&1
for /L %%i in (1,1,5) do curl -sL -A "Mozilla/5.0" "https://superkts.com/lotto/list/?pg=%%i" >> "%TEMP%\lotto-new.txt"
node scripts\lotto\lotto-import.mjs "%TEMP%\lotto-new.txt" --apply >nul 2>&1
node scripts\lotto\lotto-quantum.mjs --ask
echo.
echo  (아무 키나 누르면 닫힙니다)
pause >nul
