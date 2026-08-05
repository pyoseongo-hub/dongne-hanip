@echo off
chcp 949 >nul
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
set "JKS=%CD%\android\gachi-release.jks"
set "PROPS=%CD%\android\keystore.properties"

if not exist "%JKS%" goto findjava

echo.
echo  이미 열쇠가 있습니다 : %JKS%
echo  덮어쓰면 예전 열쇠는 사라지고, 스토어에 올린 앱을 못 고치게 됩니다.
echo.
set "OVER="
set /p OVER="  그래도 새로 만들까요? 새로 만들려면  새로  라고 치고 Enter : "
if /i "!OVER!"=="새로" goto remakekey
echo.
echo  그대로 두었습니다. 2-앱만들기.bat 로 넘어가세요.
echo.
pause
exit /b 0

:remakekey
del "%JKS%"

rem ---- 자바(keytool) 찾기 : 안드로이드 스튜디오에 들어 있는 것을 먼저 쓴다 ----
:findjava
set "KEYTOOL="
if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\keytool.exe" set "KEYTOOL=%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\keytool.exe"
if not defined KEYTOOL if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\keytool.exe" set "KEYTOOL=%ProgramFiles%\Android\Android Studio\jbr\bin\keytool.exe"
if not defined KEYTOOL if exist "%ProgramFiles%\Android\Android Studio\jre\bin\keytool.exe" set "KEYTOOL=%ProgramFiles%\Android\Android Studio\jre\bin\keytool.exe"
if not defined KEYTOOL for /f "delims=" %%K in ('where keytool 2^>nul') do set "KEYTOOL=%%K"
if defined KEYTOOL goto askpw

echo.
echo  [멈춤] keytool 을 찾지 못했습니다.
echo  안드로이드 스튜디오가 설치되어 있는지 확인해 주세요.
echo  https://developer.android.com/studio
echo.
pause
exit /b 1

:askpw
echo  자바 도구를 찾았습니다.
echo.
echo ------------------------------------------------------------
echo  암호를 정합니다. 영문+숫자로 6자 이상 (예: gachi2026)
echo  * 화면에 그대로 보입니다. 옆에 사람이 없을 때 입력하세요.
echo ------------------------------------------------------------
echo.
set "PW="
set /p PW="  암호를 입력하고 Enter : "
if not defined PW goto nopw

echo.
echo  이름을 적습니다. 아무 이름이나 괜찮습니다 (예: Pyo).
set "WHO="
set /p WHO="  이름을 입력하고 Enter : "
if not defined WHO set "WHO=Gachi Scoreboard"

echo.
echo  열쇠를 만드는 중...
"%KEYTOOL%" -genkeypair -v -keystore "%JKS%" -alias gachi -keyalg RSA -keysize 2048 -validity 10000 -storepass "%PW%" -keypass "%PW%" -dname "CN=%WHO%, OU=Family, O=Gachi, L=Seoul, S=Seoul, C=KR"

if not exist "%JKS%" goto failed

rem ---- gradle 이 읽을 쪽지 남기기 ----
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
echo   1. 위 .jks 파일을 USB나 구글 드라이브에 복사해 두세요.
echo   2. 암호를 메모장이나 종이에 적어 두세요.
echo      둘 중 하나라도 잃어버리면 앱을 다시는 못 고칩니다.
echo.
echo   다음 : 2-앱만들기.bat 을 두 번 누르세요.
echo.
pause
exit /b 0

:nopw
echo.
echo  [멈춤] 암호를 입력하지 않았습니다. 다시 실행해 주세요.
echo.
pause
exit /b 1

:failed
echo.
echo  [멈춤] 열쇠를 만들지 못했습니다.
echo  위에 나온 영어 문장을 그대로 알려 주시면 고쳐 드립니다.
echo.
pause
exit /b 1
