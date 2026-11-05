package servlet;

import dao.DatabaseConnection;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import util.Json;

@WebServlet("/api/profile")
public class ProfileServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException, ServletException {
        Integer userId = (Integer) request.getSession(false)
                .getAttribute("userId");
        String sql = "SELECT StudentID, FullName, Email, Username "
                + "FROM dbo.Users WHERE UserID = ?";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    response.sendError(HttpServletResponse.SC_NOT_FOUND);
                    return;
                }
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"studentId\":"
                        + Json.quote(result.getString("StudentID"))
                        + ",\"fullName\":"
                        + Json.quote(result.getString("FullName"))
                        + ",\"email\":"
                        + Json.quote(result.getString("Email"))
                        + ",\"username\":"
                        + Json.quote(result.getString("Username")) + "}");
            }
        } catch (SQLException e) {
            getServletContext().log("Could not load student profile.", e);
            throw new ServletException("Profile could not be loaded.", e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws IOException, ServletException {
        request.setCharacterEncoding("UTF-8");
        String username = request.getParameter("username");
        if (username == null) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Enter a username.");
            return;
        }
        username = username.trim();
        if (!isValidUsername(username)) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Username must contain between 1 and 50 characters.");
            return;
        }

        HttpSession session = request.getSession(false);
        Integer userId = (Integer) session.getAttribute("userId");
        String sql = "UPDATE dbo.Users SET Username = ? "
                + "WHERE UserID = ? AND Role = 'STUDENT'";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, username);
            statement.setInt(2, userId);
            if (statement.executeUpdate() != 1) {
                writeConflict(response,
                        "The student account could not be updated. Please retry.");
                return;
            }
            session.setAttribute("username", username);
            response.setStatus(HttpServletResponse.SC_OK);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Username updated successfully.");
        } catch (SQLException e) {
            if (e.getErrorCode() == 2627 || e.getErrorCode() == 2601) {
                writeConflict(response,
                        "That username is already registered. Choose another.");
                return;
            }
            getServletContext().log("Could not update student username.", e);
            throw new ServletException("Username could not be updated.", e);
        }
    }

    static boolean isValidUsername(String username) {
        return username != null && !username.trim().isEmpty()
                && username.length() <= 50;
    }

    private void writeConflict(HttpServletResponse response, String message)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_CONFLICT);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write(message);
    }
}
