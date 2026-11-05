IF DB_ID(N'CampusLoopDB') IS NULL
BEGIN
    CREATE DATABASE CampusLoopDB;
END;
GO

USE CampusLoopDB;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserID INT IDENTITY(1,1) PRIMARY KEY,
        StudentID VARCHAR(30) NOT NULL UNIQUE,
        FullName VARCHAR(100) NOT NULL,
        Email VARCHAR(150) NOT NULL UNIQUE,
        Username VARCHAR(50) NOT NULL UNIQUE,
        PasswordHash VARCHAR(255) NOT NULL,
        Role VARCHAR(10) NOT NULL DEFAULT 'STUDENT',
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.Feedback', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Feedback (
        FeedbackID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NOT NULL,
        Subject VARCHAR(150) NOT NULL,
        Category VARCHAR(80) NOT NULL,
        Message VARCHAR(MAX) NOT NULL,
        Status VARCHAR(30) NOT NULL DEFAULT 'Under Review',
        AdminResponse VARCHAR(MAX) NULL,
        SubmittedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_Feedback_Users
            FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID)
    );
END;
GO

IF COL_LENGTH(N'dbo.Feedback', N'FeedbackType') IS NULL
BEGIN
    ALTER TABLE dbo.Feedback
        ADD FeedbackType VARCHAR(30) NOT NULL
            CONSTRAINT DF_Feedback_FeedbackType DEFAULT ('Feedback');
END;
GO

IF COL_LENGTH(N'dbo.Feedback', N'Priority') IS NULL
BEGIN
    ALTER TABLE dbo.Feedback
        ADD Priority VARCHAR(10) NOT NULL
            CONSTRAINT DF_Feedback_Priority DEFAULT ('Medium');
END;
GO

IF COL_LENGTH(N'dbo.Feedback', N'SuggestedSolution') IS NULL
BEGIN
    ALTER TABLE dbo.Feedback
        ADD SuggestedSolution VARCHAR(MAX) NULL;
END;
GO

SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE';
GO