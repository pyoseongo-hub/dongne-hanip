@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 같이 점수판 - 1단계 서명 열쇠 만들기

echo.
echo ============================================================
echo   같이 점수판 - 1단계 : 서명 열쇠 만들기
echo ============================================================
echo.
echo  구글 플레이는 "이 앱을 만든 사람이 맞다"는 도장을 요구합니다.
echo  그 도장이 서명 열쇠(.jks 파일)입니다.
echo.
echo  [매우 중요] 이 파일과 암호를 잃어버리면
echo  앱을 영영 업데이트할 수 없습니다. 만들고 나서 꼭 백업하세요.
echo.
echo ------------------------------------------------------------

cd /d "%~dp0.."
set "ANDROID_DIR=%CD%\android"
set "JKS=%ANDROID_DIR%\gachi-release.jks"
set "PROPS=%ANDROID_DIR%\keystore.properties"

if exist "%JKS%" (
  echo.
  echo  이미 열쇠가 있습니다 : %JKS%
  echo  덮어쓰면 예전 열쇠는 사라지고, 스토어에 올린 앱을 못 고치게 됩니다.
  echo.
  set /p OVER="  그래도 새로 만들까요? 새로 만들려면 새로 라고 치고 Enter : "
  if /i not "!OVER!"=="새로" (
    echo.
    echo  그대로 두었습니다. 2-앱만들기.bat 로 넘어가세요.
    echo.
    pause
    exit /b 0
  )
  del "%JKS%"
)

rem ── 자바(keytool) 찾기 : 안드로이드 스튜디오에 들어 있는 것을 먼저 쓴다 ──
set "KEYTOOL="
for %%P in (
  "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\keytool.exe"
  "%ProgramFiles%\Android\Android Studio\jbr\bin\keytool.exe"
  "%ProgramFiles%\Android\Android Studio\jre\bin\keytool.exe"
) do if exist %%P set "KEYTOOL=%%~P"

if not defined KEYTOOL (
  where keytool >nul 2>&1 && for /f "delims=" %%K in ('where keytool') do set "KEYTOOL=%%K"
)

if not defined KEYTOOL (
  echo.
  echo  [멈춤] keytool 을 찾지 못했습니다.
  echo  안드로이드 스튜디오가 설치되어 있는지 확인해 주세요.
  echo  https://developer.android.com/studio
  echo.
  pause
  exit /b 1
)
echo  자바 도구를 찾았습니다.
echo.

rem ── 암호 받기 ────────────────────────────────────────────────
echo ------------------------------------------------------------
echo  암호를 정합니다. 영문+숫자로 6자 이상 (예: gachi2026)
echo  * 화면에 그대로 보입니다. 옆에 사람이 없을 때 입력하세요.
echo ------------------------------------------------------------
echo.
set "PW="
set /p PW="  암호를 입력하고 Enter : "

if "%PW%"=="" (
  echo.
  echo  [멈춤] 암호를 입력하지 않았습니다.
  pause
  exit /b 1
)

echo.
echo  이름을 적습니다. 아무 이름이나 괜찮습니다 (예: Pyo).
set "WHO="
set /p WHO="  이름을 입력하고 Enter : "
if "%WHO%"=="" set "WHO=Gachi Scoreboard"

echo.
echo  열쇠를 만드는 중...
"%KEYTOOL%" -genkeypair -v ^
  -keystore "%JKS%" ^
  -alias gachi ^
  -keyalg RSA -keysize 2048 -validity 10000 ^
  -storepass "%PW%" -keypass "%PW%" ^
  -dname "CN=%WHO%, OU=Family, O=Gachi, L=Seoul, S=Seoul, C=KR"

if not exist "%JKS%" (
  echo.
  echo  [멈춤] 열쇠를 만들지 못했습니다. 위의 빨간 글씨를 알려 주세요.
  pause
  exit /b 1
)

rem ── gradle 이 읽을 쪽지 남기기 ───────────────────────────────
> "%PROPS%" echo storeFile=gachi-release.jks
>> "%PROPS%" echo storePassword=%PW%
>> "%PROPS%" echo keyAlias=gachi
>> "%PROPS%" echo keyPassword=%PW%

echo.
echo ============================================================
echo   끝났습니다.
echo ============================================================
echo.
echo   만든 것 : %JKS%
echo   암호     : %PW%
echo.
echo   [지금 바로 하세요]
echo   1) 위 .jks 파일을 USB나 구글 드라이브에 복사해 두세요.
echo   2) 암호를 메모장이나 종이에 적어 두세요.
echo      둘 중 하나라도 잃어버리면 앱을 다시는 못 고칩니다.
echo.
echo   다음 : 2-앱만들기.bat 을 두 번 누르세요.
echo.
pause
