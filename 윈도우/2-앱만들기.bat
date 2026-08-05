@echo off
chcp 949 >nul
setlocal enabledelayedexpansion
title 같이 점수판 - 2단계 앱 파일 만들기

echo.
echo ============================================================
echo   같이 점수판 - 2단계 : 앱 파일 만들기   [파일 버전 3]
echo ============================================================
echo.
echo  구글 플레이에 올릴 파일(.aab)과
echo  폰에 직접 넣어 볼 파일(.apk)을 한 번에 만듭니다.
echo.
echo  처음에는 10~20분쯤 걸립니다. 창을 닫지 말고 기다려 주세요.
echo  (필요한 것을 인터넷에서 받아 옵니다. 두 번째부터는 훨씬 빠릅니다.)
echo.
echo ------------------------------------------------------------
echo.

cd /d "%~dp0.."
echo  작업 폴더 : %CD%
echo.

rem ---- 1. Node.js 있는지 ----
where node >nul 2>&1
if not errorlevel 1 goto havenode
echo  [멈춤] Node.js 가 없습니다.
echo.
echo   1. https://nodejs.org/ko/download 에 들어가서
echo   2. 윈도우용 설치 파일을 내려받고
echo   3. 계속 다음을 눌러 설치한 뒤
echo   4. 이 파일을 다시 두 번 누르세요.
echo.
pause
exit /b 1

:havenode
for /f "delims=" %%V in ('node -v') do echo  Node.js %%V 확인.

rem ---- 2. 자바 고르기 ----
rem 빌드 도구(Gradle 8.14)는 자바 25를 못 읽는다("class file major version 69").
rem 그래서 자바 21이 따로 깔려 있으면 그것을 먼저 쓰고, 없으면 스튜디오 것을 쓴다.
set "JAVA_HOME="
for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-21*") do if exist "%%~D\bin\java.exe" set "JAVA_HOME=%%~D"
if not defined JAVA_HOME for /d %%D in ("%ProgramFiles%\Java\jdk-21*") do if exist "%%~D\bin\java.exe" set "JAVA_HOME=%%~D"
if not defined JAVA_HOME for /d %%D in ("%ProgramFiles%\Microsoft\jdk-21*") do if exist "%%~D\bin\java.exe" set "JAVA_HOME=%%~D"
if not defined JAVA_HOME for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-17*") do if exist "%%~D\bin\java.exe" set "JAVA_HOME=%%~D"
if not defined JAVA_HOME for /d %%D in ("%ProgramFiles%\Java\jdk-17*") do if exist "%%~D\bin\java.exe" set "JAVA_HOME=%%~D"
if defined JAVA_HOME goto checkjava

if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jre\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jre"
if defined JAVA_HOME goto checkjava

echo.
echo  [멈춤] 안드로이드 스튜디오를 찾지 못했습니다.
echo  https://developer.android.com/studio 에서 설치한 뒤 다시 해 주세요.
echo.
pause
exit /b 1

:checkjava
rem java.exe 경로에 띄어쓰기가 있어서(Program Files) 따옴표를 겹치면 깨진다.
rem PATH 앞에 붙여 놓고 이름만으로 부른다. gradle 도 이 자바를 쓰게 된다.
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "JVER="
for /f "tokens=3" %%V in ('java -version 2^>^&1 ^| findstr /i "version"') do if not defined JVER set "JVER=%%~V"
set "JMAJOR="
for /f "delims=." %%A in ("%JVER%") do set "JMAJOR=%%A"
echo.
echo  **********************************************************
echo  *  자바 버전 : %JVER%
echo  *  있는 곳   : %JAVA_HOME%
echo  **********************************************************
echo.
if not defined JMAJOR goto havejava
if "%JMAJOR%"=="1" goto javaold
if %JMAJOR% LSS 17 goto javaold
if %JMAJOR% GEQ 22 goto javanew
goto havejava

:javanew
echo.
echo ============================================================
echo   [멈춤] 자바가 너무 최신이라 빌드 도구가 못 읽습니다.
echo ============================================================
echo.
echo   지금 자바 : %JVER%
echo   있는 곳   : %JAVA_HOME%
echo.
echo   안드로이드 스튜디오에 딸려 온 자바가 너무 최신판입니다.
echo   자바 21을 따로 설치하면 이 창이 알아서 그것을 찾아 씁니다.
echo   ^(안드로이드 스튜디오는 손대지 않아도 됩니다^)
echo.
echo   [하실 일]
echo   1. https://adoptium.net/temurin/releases/  에 들어가서
echo      왼쪽에서 이렇게 골라 주세요
echo         Version          : 21 - LTS
echo         Operating System : Windows
echo         Architecture     : x64
echo         Package Type     : JDK
echo   2. 나온 목록에서  .msi  파일을 내려받으세요
echo   3. 두 번 눌러 설치 - 계속 Next 만 누르면 됩니다
echo   4. 이 파일^(2-앱만들기.bat^)을 다시 두 번 누르세요
echo.
pause
exit /b 1

:javaold
echo.
echo  [멈춤] 자바가 너무 오래됐습니다 ^(%JVER%^). 자바 21이 필요합니다.
echo  https://adoptium.net/temurin/releases/ 에서 21 - LTS / Windows / x64 / JDK 를
echo  골라 .msi 를 받아 설치한 뒤 다시 해 주세요.
echo.
pause
exit /b 1

:havejava

rem ---- 3. 안드로이드 SDK 자리 알려 주기 ----
set "SDK=%LOCALAPPDATA%\Android\Sdk"
if not exist "%SDK%" set "SDK=%ProgramFiles%\Android\Sdk"
if exist "%SDK%" goto havesdk

echo.
echo  [알림] 안드로이드 SDK 폴더를 못 찾았습니다.
echo  안드로이드 스튜디오를 한 번 실행해서 첫 설정을 끝내 주세요.
echo  (SDK를 그때 내려받습니다) 그 다음 이 파일을 다시 두 번 누르세요.
echo.
pause
exit /b 1

:havesdk
set "ANDROID_HOME=%SDK%"
set "ANDROID_SDK_ROOT=%SDK%"
echo  안드로이드 SDK 확인 : %SDK%
> "android\local.properties" echo sdk.dir=!SDK:\=\\!

rem ---- 4. 서명 열쇠 있는지 ----
if exist "android\keystore.properties" goto havekey
echo.
echo  [멈춤] 서명 열쇠가 아직 없습니다.
echo  먼저 같은 폴더의 1-키만들기.bat 을 두 번 눌러 주세요.
echo.
pause
exit /b 1

:havekey
echo  서명 열쇠 확인.
echo.

rem ---- 5. 만들기 ----
echo ------------------------------------------------------------
echo  [1/4] 필요한 것 챙기는 중... (몇 분 걸립니다)
echo ------------------------------------------------------------
call npm install
if errorlevel 1 goto failed

echo.
echo ------------------------------------------------------------
echo  [2/4] 화면 만드는 중...
echo ------------------------------------------------------------
call npm run build
if errorlevel 1 goto failed

echo.
echo ------------------------------------------------------------
echo  [3/4] 안드로이드로 옮기는 중...
echo ------------------------------------------------------------
call npx cap sync android
if errorlevel 1 goto failed

echo.
echo ------------------------------------------------------------
echo  [4/4] 앱 파일 굽는 중... (가장 오래 걸립니다)
echo ------------------------------------------------------------
pushd android
call gradlew.bat bundleRelease assembleRelease --no-daemon "-Dorg.gradle.java.home=%JAVA_HOME%"
set "GRADLE_RESULT=%ERRORLEVEL%"
popd
if not "%GRADLE_RESULT%"=="0" goto failed

rem ---- 6. 결과 모으기 ----
set "AAB=android\app\build\outputs\bundle\release\app-release.aab"
set "APK=android\app\build\outputs\apk\release\app-release.apk"
if not exist "%AAB%" goto failed

if not exist "완성된-앱" mkdir "완성된-앱"
copy /y "%AAB%" "완성된-앱\같이점수판.aab" >nul
if exist "%APK%" copy /y "%APK%" "완성된-앱\같이점수판.apk" >nul

echo.
echo ============================================================
echo   다 됐습니다!
echo ============================================================
echo.
echo   완성된-앱 폴더에 두 개가 들어 있습니다.
echo.
echo    - 같이점수판.aab  : 구글 플레이에 올릴 파일
echo    - 같이점수판.apk  : 내 폰에 바로 넣어 볼 파일
echo.
echo   폴더를 열어 드릴게요.
echo.
start "" "%CD%\완성된-앱"
pause
exit /b 0

:failed
echo.
echo ============================================================
echo   [멈춤] 만들다가 실패했습니다.
echo ============================================================
echo.
echo   위로 조금 올려 보면 빨간 글씨로 이유가 적혀 있습니다.
echo   그 부분을 그대로 복사해서 알려 주시면 고쳐 드립니다.
echo.
pause
exit /b 1
