@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 로또 당첨확인
echo  최근 당첨번호를 받아 옵니다 (superkts.com)...
curl -sL -A "Mozilla/5.0" "https://superkts.com/lotto/list/?pg=1" > "%TEMP%\lotto-new.txt"
node scripts\lotto\lotto-import.mjs "%TEMP%\lotto-new.txt" --apply >nul 2>&1
echo.
node scripts\lotto\lotto-check.mjs
echo.
echo  ── 위에 ❌ 가 떴다면(아직 사이트에 안 올라온 것), 당첨번호를 직접 적어 주세요 ──
echo  회차 (예: 1243) — 그냥 Enter 하면 닫힙니다
set /p R=  회차:
if "%R%"=="" goto :end
echo  당첨번호 6개와 보너스 (예: 2 4 10 16 31 41 + 9)
set /p W=  당첨번호:
echo.
node scripts\lotto\lotto-check.mjs %R% --winning "%W%"
:end
echo.
echo  (이 창은 아무 키나 누르면 닫힙니다)
pause >nul
