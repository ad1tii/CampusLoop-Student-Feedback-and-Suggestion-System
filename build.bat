@echo off
setlocal

set "ROOT=%~dp0"
set "APP_DIR=%ROOT%build\manual-war\CampusLoop"
set "CLASSES_DIR=%APP_DIR%\WEB-INF\classes"
set "LIB_DIR=%APP_DIR%\WEB-INF\lib"
set "SERVLET_API=%ROOT%lib\servlet-api.jar"
set "JDBC_DRIVER=%ROOT%lib\mssql-jdbc-13.6.0.jre11.jar"
set "WAR_FILE=%ROOT%build\CampusLoop.war"

if not exist "%SERVLET_API%" (
    echo ERROR: Servlet API not found: "%SERVLET_API%"
    exit /b 1
)
if not exist "%JDBC_DRIVER%" (
    echo ERROR: SQL Server JDBC driver not found: "%JDBC_DRIVER%"
    exit /b 1
)
where javac >nul 2>&1
if errorlevel 1 (
    echo ERROR: javac is not on PATH. Install a JDK and configure JAVA_HOME.
    exit /b 1
)
where jar >nul 2>&1
if errorlevel 1 (
    echo ERROR: jar is not on PATH. Install a JDK and configure JAVA_HOME.
    exit /b 1
)

if exist "%APP_DIR%" rmdir /S /Q "%APP_DIR%"
if not exist "%CLASSES_DIR%" mkdir "%CLASSES_DIR%"
if not exist "%LIB_DIR%" mkdir "%LIB_DIR%"
xcopy "%ROOT%web\*" "%APP_DIR%\" /E /I /Y >nul
if errorlevel 1 (
    echo ERROR: Could not copy web application files.
    exit /b 1
)

javac --release 11 -encoding UTF-8 -cp "%SERVLET_API%" -d "%CLASSES_DIR%" ^
    "%ROOT%src\dao\DatabaseConnection.java" ^
    "%ROOT%src\exception\InvalidUserException.java" ^
    "%ROOT%src\model\User.java" ^
    "%ROOT%src\service\UserOperations.java" ^
    "%ROOT%src\security\PasswordHasher.java" ^
    "%ROOT%src\util\Json.java" ^
    "%ROOT%src\servlet\AuthenticationFilter.java" ^
    "%ROOT%src\servlet\LoginServlet.java" ^
    "%ROOT%src\servlet\LogoutServlet.java" ^
    "%ROOT%src\servlet\RegisterServlet.java" ^
    "%ROOT%src\servlet\FeedbackServlet.java" ^
    "%ROOT%src\servlet\AdminServlet.java" ^
    "%ROOT%src\servlet\ProfileServlet.java" ^
    "%ROOT%src\servlet\PasswordServlet.java"
if errorlevel 1 (
    echo ERROR: Java compilation failed.
    exit /b 1
)

copy /Y "%JDBC_DRIVER%" "%LIB_DIR%\mssql-jdbc-13.6.0.jre11.jar" >nul
if errorlevel 1 (
    echo ERROR: Could not copy the SQL Server JDBC driver.
    exit /b 1
)
if exist "%WAR_FILE%" del /Q "%WAR_FILE%"
jar --create --file "%WAR_FILE%" -C "%APP_DIR%" .
if errorlevel 1 (
    echo ERROR: WAR packaging failed.
    exit /b 1
)

if not "%~1"=="" set "TOMCAT_HOME=%~1"
if not defined TOMCAT_HOME if defined CATALINA_HOME set "TOMCAT_HOME=%CATALINA_HOME%"
if defined TOMCAT_HOME (
    if not exist "%TOMCAT_HOME%\webapps\" (
        echo ERROR: Tomcat webapps folder not found under "%TOMCAT_HOME%".
        exit /b 1
    )
    copy /Y "%WAR_FILE%" "%TOMCAT_HOME%\webapps\CampusLoop.war" >nul
    if errorlevel 1 (
        echo ERROR: Could not deploy the WAR to Tomcat.
        exit /b 1
    )
    echo Deployed to "%TOMCAT_HOME%\webapps\CampusLoop.war"
)

rmdir /S /Q "%ROOT%build\manual-war"
echo Build complete: "%WAR_FILE%"
endlocal
