package servlet;

import dao.DatabaseConnection;
import security.PasswordHasher;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

@WebServlet("/register")
public class RegisterServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException {
        response.sendRedirect(request.getContextPath() + "/register.html");
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");
        response.setContentType("text/plain;charset=UTF-8");

        String studentID = request.getParameter("studentID");
        String fullName = request.getParameter("fullName");
        String email = request.getParameter("email");
        String username = request.getParameter("username");
        String password = request.getParameter("password");

        // Validate the submitted fields
        if (isEmpty(studentID) || isEmpty(fullName)
                || isEmpty(email) || isEmpty(username)
                || isEmpty(password)) {

            response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Please fill in all required fields."
            );
            return;
        }

        studentID = studentID.trim();
        fullName = fullName.trim();
        email = email.trim();
        username = username.trim();

        if (studentID.length() > 30 || fullName.length() > 100
                || email.length() > 150 || username.length() > 50
                || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Check the email format and maximum field lengths."
            );
            return;
        }

        if (password.length() < 6 || password.length() > 128) {
            response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Password must contain between 6 and 128 characters."
            );
            return;
        }

        try {
            String passwordHash = PasswordHasher.hash(password);
            saveUser(studentID, fullName, email, username, passwordHash,
                    response);
        } catch (GeneralSecurityException e) {
            getServletContext().log(
                    "Password hashing failed.", e);
            throw new ServletException(
                    "Unable to process registration.", e);
        }
    }

    private void saveUser(String studentID, String fullName,
                          String email, String username, String passwordHash,
                          HttpServletResponse response)
            throws IOException {
        String sql =
                "INSERT INTO Users " +
                "(StudentID, FullName, Email, Username, PasswordHash) " +
                "VALUES (?, ?, ?, ?, ?)";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, studentID);
            statement.setString(2, fullName);
            statement.setString(3, email);
            statement.setString(4, username);
            statement.setString(5, passwordHash);

            statement.executeUpdate();

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write("Registration successful.");

            getServletContext().log(
                    "CampusLoop registration completed successfully.");

        } catch (SQLException e) {

            getServletContext().log(
                    "CampusLoop registration database error. " +
                    "SQLState=" + e.getSQLState() +
                    ", ErrorCode=" + e.getErrorCode(),
                    e
            );

            if (e.getErrorCode() == 2627
                    || e.getErrorCode() == 2601) {

                response.sendError(
                        HttpServletResponse.SC_CONFLICT,
                        "Student ID, email, or username is already registered."
                );

            } else {
                response.setStatus(
                        HttpServletResponse.SC_INTERNAL_SERVER_ERROR
                );
                response.getWriter().write(
                        "Registration failed because of a database error. "
                                + "Check the SQL Server connection and the "
                                + "Tomcat log for details."
                );
            }
        }
    }

    private boolean isEmpty(String value) {
        return value == null || value.trim().isEmpty();
    }
}
