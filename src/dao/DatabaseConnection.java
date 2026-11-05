package dao;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConnection {
private static final String DEFAULT_URL =
        "jdbc:sqlserver://localhost:1433;"
        + "databaseName=CampusLoopDB;"
        + "integratedSecurity=true;"
        + "encrypt=true;"
        + "trustServerCertificate=true;";
    static {
        try {
            Class.forName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        } catch (ClassNotFoundException e) {
            throw new RuntimeException(
                "SQL Server JDBC driver could not be loaded.", e);
        }
    }

    public static Connection getConnection() throws SQLException {
        String url = System.getenv("CAMPUSLOOP_DB_URL");
        if (url == null || url.trim().isEmpty()) {
            url = DEFAULT_URL;
        }

        String username = System.getenv("CAMPUSLOOP_DB_USER");
        String password = System.getenv("CAMPUSLOOP_DB_PASSWORD");

        boolean hasUsername = username != null && !username.isEmpty();
        boolean hasPassword = password != null && !password.isEmpty();

        if (hasUsername != hasPassword) {
            throw new SQLException(
                    "Set both CAMPUSLOOP_DB_USER and "
                            + "CAMPUSLOOP_DB_PASSWORD, or neither."
            );
        }

        if (hasUsername) {
            return DriverManager.getConnection(url, username, password);
        }

        return DriverManager.getConnection(url);
    }
}
