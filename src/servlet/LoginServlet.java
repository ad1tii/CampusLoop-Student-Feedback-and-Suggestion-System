package servlet;

import dao.DatabaseConnection;
import security.PasswordHasher;
import util.Json;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.security.GeneralSecurityException;
import java.sql.SQLException;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebServlet("/login")
public class LoginServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException {
        response.sendRedirect(request.getContextPath() + "/login.html");
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        String username = request.getParameter("username");
        String password = request.getParameter("password");

        if (username == null || password == null
                || username.trim().isEmpty()
                || password.isEmpty()) {
            response.sendError(400, "Enter your username and password.");
            return;
        }

        String sql = "SELECT UserID, StudentID, FullName, Username, "
                   + "PasswordHash, Role "
                   + "FROM Users WHERE Username = ?";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, username.trim());

            int userId;
            String fullName;
            String accountName;
            String studentId;
            String storedHash;
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    response.sendError(401, "Invalid username or password.");
                    return;
                }

                storedHash = result.getString("PasswordHash");
                if (!PasswordHasher.verify(password, storedHash)) {
                    response.sendError(401, "Invalid username or password.");
                    return;
                }

                if (!"STUDENT".equalsIgnoreCase(result.getString("Role"))) {
                    response.sendError(403, "Use the appropriate account login.");
                    return;
                }

                userId = result.getInt("UserID");
                fullName = result.getString("FullName");
                accountName = result.getString("Username");
                studentId = result.getString("StudentID");
                storedHash = result.getString("PasswordHash");
            }

            if (PasswordHasher.needsUpgrade(storedHash)) {
                upgradePasswordHash(connection, userId,
                        storedHash, PasswordHasher.hash(password));
            }

            HttpSession oldSession = request.getSession(false);
            if (oldSession != null) {
                oldSession.invalidate();
            }

            HttpSession session = request.getSession(true);
            session.setAttribute("userId", userId);
            session.setAttribute("fullName", fullName);
            session.setAttribute("username", accountName);
            session.setAttribute("role", "STUDENT");

            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"username\":" + Json.quote(accountName)
                            + ",\"name\":" + Json.quote(fullName)
                            + ",\"studentId\":" + Json.quote(studentId)
                            + "}");
        } catch (SQLException | GeneralSecurityException e) {
            getServletContext().log("CampusLoop login failed.", e);
            throw new ServletException("Login could not be completed.", e);
        }
    }

    private void upgradePasswordHash(Connection connection, int userId,
                                     String oldHash, String newHash)
            throws SQLException {
        String sql = "UPDATE Users SET PasswordHash = ? "
                   + "WHERE UserID = ? AND PasswordHash = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, newHash);
            statement.setInt(2, userId);
            statement.setString(3, oldHash);
            statement.executeUpdate();
        }
    }
}
