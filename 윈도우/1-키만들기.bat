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
echo  자바 도구(keytool)를 찾는 중...
set "KEYTOOL="
set "ASDIR="

rem ---- 흔한 자리 먼저 ----
if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\keytool.exe" set "KEYTOOL=%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\keytool.exe"
if not defined KEYTOOL if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\keytool.exe" set "KEYTOOL=%ProgramFiles%\Android\Android Studio\jbr\bin\keytool.exe"
if not defined KEYTOOL if exist "%ProgramFiles%\Android\Android Studio\jre\bin\keytool.exe" set "KEYTOOL=%ProgramFiles%\Android\Android Studio\jre\bin\keytool.exe"
if not defined KEYTOOL if exist "%ProgramW6432%\Android\Android Studio\jbr\bin\keytool.exe" set "KEYTOOL=%ProgramW6432%\Android\Android Studio\jbr\bin\keytool.exe"

rem ---- 윈도우 등록정보에 적힌 안드로이드 스튜디오 자리 ----
for /f "tokens=2,*" %%A in ('reg query "HKLM\SOFTWARE\Android Studio" /v Path 2^>nul ^| findstr /i "REG_SZ"') do set "ASDIR=%%B"
if not defined KEYTOOL if defined ASDIR if exist "%ASDIR%\jbr\bin\keytool.exe" set "KEYTOOL=%ASDIR%\jbr\bin\keytool.exe"

rem ---- 이미 길에 있거나 JAVA_HOME 이 잡혀 있으면 ----
if not defined KEYTOOL for /f "delims=" %%K in ('where keytool 2^>nul') do if not defined KEYTOOL set "KEYTOOL=%%K"
if not defined KEYTOOL if defined JAVA_HOME if exist "%JAVA_HOME%\bin\keytool.exe" set "KEYTOOL=%JAVA_HOME%\bin\keytool.exe"
if defined KEYTOOL goto foundjava

rem ---- 그래도 없으면 컴퓨터를 뒤진다 ----
echo  흔한 자리에 없어서 컴퓨터를 뒤져 봅니다. 1분쯤 걸릴 수 있습니다...
for /f "delims=" %%K in ('dir /s /b "%LOCALAPPDATA%\Programs\keytool.exe" 2^>nul') do if not defined KEYTOOL set "KEYTOOL=%%K"
if not defined KEYTOOL for /f "delims=" %%K in ('dir /s /b "%ProgramFiles%\keytool.exe" 2^>nul') do if not defined KEYTOOL set "KEYTOOL=%%K"
if not defined KEYTOOL for /f "delims=" %%K in ('dir /s /b "%LOCALAPPDATA%\JetBrains\keytool.exe" 2^>nul') do if not defined KEYTOOL set "KEYTOOL=%%K"
if defined KEYTOOL goto foundjava

echo.
echo ============================================================
echo   [멈춤] keytool 을 찾지 못했습니다.
echo ============================================================
echo.
echo   keytool 은 안드로이드 스튜디오 안에 들어 있는 도구입니다.
echo.
echo   [먼저 확인해 주세요]
echo   윈도우 시작 버튼을 누르고  Android Studio  를 검색해 보세요.
echo.
echo    - 안 나오면 : 아직 설치가 안 된 것입니다.
echo                  다운로드 폴더의 android-studio-...-windows.exe 를
echo                  두 번 눌러 설치하고, 한 번 실행해 주세요.
echo.
echo    - 나오면    : 설치 자리가 특이한 곳입니다.
echo                  아래 [찾아본 자리]를 그대로 알려 주시면 맞춰 드립니다.
echo.
echo   [찾아본 자리]
echo    1. %LOCALAPPDATA%\Programs\Android Studio
if exist "%LOCALAPPDATA%\Programs\Android Studio" (echo        =^> 폴더 있음) else (echo        =^> 없음)
echo    2. %ProgramFiles%\Android\Android Studio
if exist "%ProgramFiles%\Android\Android Studio" (echo        =^> 폴더 있음) else (echo        =^> 없음)
echo    3. 등록정보  : "%ASDIR%"
echo    4. JAVA_HOME : "%JAVA_HOME%"
echo.
pause
exit /b 1

:foundjava
echo  찾았습니다 : %KEYTOOL%

:askpw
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
