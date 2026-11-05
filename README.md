# CampusLoop - Project Status (Phases 1-4)

This document records the current implementation and verification status.
The existing application logic and frontend design are preserved; the project
builds with the JDK and Tomcat without Maven.

## Phase completion

### Phase 1 - Core application setup and design

- **Implemented:** `model.User` stores username and password, provides
  constructors and accessors, and contains the original basic validation and
  authentication methods.
- **Verified:** The existing `UserTest` compiles and reports valid user details
  and successful authentication.

### Phase 2 - Structured programming and reliability

- **Implemented:** `model`, `service`, and `exception` packages; the
  `UserOperations` interface; and `InvalidUserException`.
- **Verified:** `UserTest` and `Phase2Test` compile and run using the JDK.

### Phase 3 - Web application and frontend

- **Implemented:** Existing HTML pages, CSS, JavaScript interactions, browser
  form validation, and page design are retained. Feedback pages use the
  database-backed Phase 4 endpoints.

### Phase 4 - Server integration, sessions, and deployment

- **Implemented:** Jakarta registration, student/admin login, session logout,
  server-side role protection, the protected JSP dashboard, profile and
  password-change pages, SQL-backed feedback submission and ownership-filtered
  history, administrator feedback updates, a database-backed pending-review
  count on the Admin dashboard, and database-backed analytics.
- **Password storage:** New and changed passwords use salted PBKDF2-HMAC-SHA256.
  Existing SHA-256 hashes remain verifiable and are upgraded after a successful
  login.
- **Password changes:** The current password is verified before the update.
  Reusing the current password is rejected.
- **Verified so far:** All Java sources compile for Java 11, the WAR builds
  without Maven, the WAR contains the new servlet classes without a duplicate
  Servlet API, Phase 1/2 tests pass, and SQL Server connectivity was checked.
  Registration and other database-writing browser flows still need controlled
  end-to-end verification.

## Existing Phase 4 requirements

The course image lists registration/login servlets, server-side credential
validation, `HttpSession`, a protected JSP dashboard, logout/session
invalidation, and web-server deployment. These are implemented. Student
feedback, administrator management, and analytics are connected to SQL Server.

## Requirements

- JDK 11 or newer (`java`, `javac`, and `jar` available on `PATH`)
- Apache Tomcat 10.1.x or newer (the application uses Jakarta Servlet 6.0)
- SQL Server / SQL Server Express and SQL Server Management Studio

VS Code is configured to use the installed JavaSE-27 runtime for this project.
The Java extension's Standard launch mode avoids its separate lightweight
syntax server; the application itself still builds with `javac --release 11`.

## Prepare SQL Server

1. Open `database\CampusLoopDB_Setup.sql` in SSMS and execute it. It creates
   `CampusLoopDB` and the `Users` and `Feedback` tables if they do not exist.
   For an existing database it only adds missing feedback columns
   (`FeedbackType`, `Priority`, and `SuggestedSolution`), applying defaults to
   old rows; it does not drop or reset user data.
2. The default JDBC connection targets the local `SQLEXPRESS` instance and uses
   Windows integrated authentication on TCP port 1433. Ensure TCP/IP is enabled,
   SQL Server is listening on port 1433, and the Windows account running Tomcat
   has access to `CampusLoopDB`.
   The included `mssql-jdbc_auth-13.6.0.x64.dll` must also be discoverable by
   the Tomcat JVM. Stop Tomcat if it is already running, then start it with the
   project helper below so its PATH includes the DLL.
3. For SQL Server authentication, configure these environment variables for
   Tomcat before starting it:

   - `CAMPUSLOOP_DB_URL`, for example
     `jdbc:sqlserver://localhost:1433;databaseName=CampusLoopDB;encrypt=true;trustServerCertificate=true;`
   - `CAMPUSLOOP_DB_USER`
   - `CAMPUSLOOP_DB_PASSWORD`

   Set both username and password. The JDBC URL must not include
   `integratedSecurity=true` when using SQL Server authentication.

## Build and deploy without Maven

From the project folder in Command Prompt or the VS Code terminal:

```bat
build.bat "C:\Users\aditi\Downloads\Apps\apache-tomcat-10.1.61-windows-x64\apache-tomcat-10.1.61"
```

This compiles using the JDK and libraries in `lib\`, includes the JDBC driver,
creates `build\CampusLoop.war`, and copies it into Tomcat. The Servlet API is
compile-time only and is not duplicated in the WAR. If Tomcat is already
running, stop it before redeploying when using Windows integrated
authentication. Start Tomcat with:

```bat
start-tomcat.bat "C:\Users\aditi\Downloads\Apps\apache-tomcat-10.1.61-windows-x64\apache-tomcat-10.1.61"
```

This starts Tomcat with the SQL Server integrated-authentication DLL on PATH.
Do not start another Tomcat instance if ports 8080 or 8005 are already in use.
Open `http://localhost:8080/CampusLoop/`.

To test the same JDBC connection settings before deploying, run these commands
from the project folder (with the SQL Server JDBC driver and, for Windows
authentication, its DLL available):

```bat
javac -cp "lib\mssql-jdbc-13.6.0.jre11.jar" -d out src\dao\DatabaseConnection.java src\DatabaseConnectionTest.java
java -cp "out;lib\mssql-jdbc-13.6.0.jre11.jar" DatabaseConnectionTest
```

## Verify Phase 4

1. Register at `http://localhost:8080/CampusLoop/register.html`, then sign in
   at `login.html`.
2. Submit feedback and confirm it appears in My Feedback and the dashboard
   counts.
3. Log out; direct visits to `dashboard.jsp`, `feedback.html`, or
   `my-feedback.html` without a student session should redirect to login.
4. Promote an administrator account as described below and verify that admin
   pages redirect unless the account has an administrator session.
5. Update feedback status and response from the admin page; confirm those
   changes are visible in the student's feedback and in analytics.

### Administrator sign-in

There is no Admin registration page or database account requirement. The
separate `/admin-login.html` endpoint validates the fixed `admin` account on
the server with the existing PBKDF2 password verifier and creates an `ADMIN`
session. Student registration continues to create only student-role accounts.
The plain-text password is not stored; `AdminServlet` contains a salted
PBKDF2 verifier for this fixed project account. If the project password is
changed, replace the verifier with a new salted value produced by
`PasswordHasher`; never commit a plain-text password.

## Cleanup record

- Removed `pom.xml` and the obsolete Maven `target\` output. The project now
  builds with `build.bat`; no replacement build framework was added.
- Removed the outdated duplicate `build\CampusLoop\` deployment copy and
  `build\phase4-check\` compiled test classes. Both were generated copies, not
  source files; the application WAR is rebuilt from `web\` and `src\`.
- Removed temporary `build\manual-war\` staging and test output. `build.bat`
  recreates staging for each build and removes it after a successful build.
- Retained `src\`, `web\`, `database\`, `lib\`, `.vscode\`, `out\`, the ZIP
  backup, and `build\CampusLoop.war`. The VS Code output folder and project
  libraries are still used by the configured Java project/build.

## Current project folders

```text
.vscode\       VS Code Java project settings
build\         Deployable CampusLoop.war
database\      SQL Server database setup script
lib\           Servlet API, SQL Server JDBC driver, Windows auth DLL
out\           VS Code Java compiler output
src\           Java source and existing tests
web\           HTML, CSS, JavaScript, and JSP web resources
build.bat      JDK-only compilation and WAR packaging
start-tomcat.bat  Starts Tomcat with the JDBC auth DLL on PATH
README.md      Build, deployment, and project status
```
