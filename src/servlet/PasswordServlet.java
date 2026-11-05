package servlet;

import dao.DatabaseConnection;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import security.PasswordHasher;

@WebServlet("/api/password")
public class PasswordServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws IOException, ServletException {
        request.setCharacterEncoding("UTF-8");
        String current = request.getParameter("currentPassword");
        String updated = request.getParameter("newPassword");
        String confirmation = request.getParameter("confirmPassword");

        if (current == null || current.isEmpty()) {
            writeMessage(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please enter your current password.");
            return;
        }
        if (updated == null || confirmation == null) {
            writeMessage(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please enter and confirm your new password.");
            return;
        }
        if (!updated.equals(confirmation)) {
            writeMessage(response, HttpServletResponse.SC_BAD_REQUEST,
                    "New password and confirm password do not match. "
                            + "Please try again.");
            return;
        }

        Integer userId = (Integer) request.getSession(false)
                .getAttribute("userId");
        String findSql = "SELECT PasswordHash FROM dbo.Users WHERE UserID = ?";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement find = connection.prepareStatement(findSql)) {
            find.setInt(1, userId);
            String oldHash;
            try (ResultSet result = find.executeQuery()) {
                if (!result.next()) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                    return;
                }
                oldHash = result.getString("PasswordHash");
            }
            if (!PasswordHasher.verify(current, oldHash)) {
                writeMessage(response, HttpServletResponse.SC_UNAUTHORIZED,
                        "Your current password is incorrect. Please try again.");
                return;
            }

            if (PasswordHasher.verify(updated, oldHash)) {
                writeMessage(response, HttpServletResponse.SC_BAD_REQUEST,
                        "You cannot reuse your current password. "
                                + "Please choose a different password.");
                return;
            }
            if (updated.length() < 6 || updated.length() > 128) {
                writeMessage(response, HttpServletResponse.SC_BAD_REQUEST,
                        "New password must contain between 6 and 128 characters.");
                return;
            }

            String updateSql = "UPDATE dbo.Users SET PasswordHash = ? "
                    + "WHERE UserID = ? AND PasswordHash = ?";
            try (PreparedStatement update =
                         connection.prepareStatement(updateSql)) {
                update.setString(1, PasswordHasher.hash(updated));
                update.setInt(2, userId);
                update.setString(3, oldHash);
                if (update.executeUpdate() != 1) {
                    response.sendError(HttpServletResponse.SC_CONFLICT,
                            "Password changed concurrently. Please retry.");
                    return;
                }
            }
            response.setStatus(HttpServletResponse.SC_OK);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Password changed successfully!");
        } catch (SQLException | GeneralSecurityException e) {
            getServletContext().log("Could not change student password.", e);
            throw new ServletException("Password could not be changed.", e);
        }
    }

    private void writeMessage(HttpServletResponse response, int status,
                              String message)
            throws IOException {
        response.setStatus(status);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write(message);
    }
}
