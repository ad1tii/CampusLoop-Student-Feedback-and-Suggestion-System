import dao.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class DatabaseConnectionTest {

    public static void main(String[] args) {

        try (Connection connection = DatabaseConnection.getConnection()) {
            System.out.println("Database connected successfully!");
            System.out.println("Connected to: "
                + connection.getCatalog());

            String sql = "SELECT TOP (0) UserID, StudentID, FullName, "
                    + "Email, Username, PasswordHash, Role FROM dbo.Users";
            try (PreparedStatement statement = connection.prepareStatement(sql);
                 ResultSet result = statement.executeQuery()) {
                int checkedColumns = result.getMetaData().getColumnCount();
                System.out.println("CampusLoop Users table is ready ("
                        + checkedColumns + " columns checked).");
            }

        } catch (SQLException e) {
            System.out.println("Database connection failed.");
            System.out.println(e.getMessage());
        }
    }
}
