@echo off
setlocal

set "ROOT=%~dp0"
if not "%~1"=="" set "TOMCAT_HOME=%~1"
if not defined TOMCAT_HOME if defined CATALINA_HOME set "TOMCAT_HOME=%CATALINA_HOME%"

if not defined TOMCAT_HOME (
    echo Usage: start-tomcat.bat "C:\path\to\apache-tomcat"
    echo Or set TOMCAT_HOME before running this script.
    exit /b 1
)
set "CATALINA_HOME=%TOMCAT_HOME%"
if not exist "%TOMCAT_HOME%\bin\catalina.bat" (
    echo ERROR: Tomcat catalina.bat not found under "%TOMCAT_HOME%".
    exit /b 1
)
if not exist "%ROOT%lib\mssql-jdbc_auth-13.6.0.x64.dll" (
    echo ERROR: SQL Server Windows authentication DLL is missing from "%ROOT%lib".
    exit /b 1
)

set "PATH=%ROOT%lib;%PATH%"
call "%TOMCAT_HOME%\bin\catalina.bat" start
if errorlevel 1 (
    echo ERROR: Tomcat did not start. Check the Tomcat logs.
    exit /b 1
)

echo Tomcat started with the CampusLoop JDBC authentication DLL on PATH.
endlocal
