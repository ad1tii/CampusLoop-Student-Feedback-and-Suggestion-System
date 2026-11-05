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
import jakarta.servlet.http.HttpSession;
import security.PasswordHasher;
import util.Json;

@WebServlet("/api/admin/*")
public class AdminServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final String ADMIN_USERNAME = "admin";
    private static final String ADMIN_PASSWORD_HASH =
            "pbkdf2-sha256$210000$EG1tgFKI9M+9X8tKM8Fp2A==$eJL1rOEik6BUf3U/MzkWGgLttn87+Oz5l9R9SnLdb2I=";

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws IOException, ServletException {
        request.setCharacterEncoding("UTF-8");
        String path = request.getPathInfo();
        if ("/login".equals(path)) {
            login(request, response);
            return;
        }

        if (path == null || !path.matches("/feedback/[0-9]+")) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        updateFeedback(request, response,
                Long.parseLong(path.substring("/feedback/".length())));
    }

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException, ServletException {
        String path = request.getPathInfo();
        if ("/feedback".equals(path)) {
            listFeedback(request, response);
        } else if ("/summary".equals(path)) {
            listSummary(request, response);
        } else {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
        }
    }

    private void login(HttpServletRequest request,
                       HttpServletResponse response)
            throws IOException, ServletException {
        String username = request.getParameter("username");
        String password = request.getParameter("password");
        if (username == null || username.trim().isEmpty()
                || password == null || password.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Enter your administrator username and password.");
            return;
        }

        try {
            if (!ADMIN_USERNAME.equals(username.trim())
                    || !PasswordHasher.verify(password, ADMIN_PASSWORD_HASH)) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED,
                        "Invalid administrator username or password.");
                return;
            }

            HttpSession previous = request.getSession(false);
            if (previous != null) {
                previous.invalidate();
            }
            HttpSession session = request.getSession(true);
            session.setAttribute("fullName", "Administrator");
            session.setAttribute("username", ADMIN_USERNAME);
            session.setAttribute("role", "ADMIN");
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"username\":"
                    + Json.quote(ADMIN_USERNAME) + ",\"name\":"
                    + Json.quote("Administrator") + "}");
        } catch (GeneralSecurityException e) {
            getServletContext().log("Administrator login failed.", e);
            throw new ServletException(
                    "Administrator login could not be completed.", e);
        }
    }

    private void listFeedback(HttpServletRequest request,
                              HttpServletResponse response)
            throws IOException, ServletException {
        String sql = "SELECT f.FeedbackID, f.FeedbackType, f.Category, "
                + "f.Subject, f.Priority, f.Message, f.SuggestedSolution, "
                + "f.Status, f.AdminResponse, f.SubmittedAt, u.Username, "
                + "u.StudentID, u.FullName FROM dbo.Feedback f "
                + "JOIN dbo.Users u ON u.UserID = f.UserID "
                + "ORDER BY f.SubmittedAt DESC";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet result = statement.executeQuery()) {
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    FeedbackServlet.feedbackArray(result, true));
        } catch (SQLException e) {
            getServletContext().log("Could not load administrator feedback.", e);
            throw new ServletException("Feedback could not be loaded.", e);
        }
    }

    private void listSummary(HttpServletRequest request,
                             HttpServletResponse response)
            throws IOException, ServletException {
        String sql = "SELECT COUNT(*) AS Total, "
                + "SUM(CASE WHEN Status = 'Under Review' THEN 1 ELSE 0 END) AS ReviewCount, "
                + "SUM(CASE WHEN Status = 'In Progress' THEN 1 ELSE 0 END) AS ProgressCount, "
                + "SUM(CASE WHEN Status = 'Resolved' THEN 1 ELSE 0 END) AS ResolvedCount, "
                + "SUM(CASE WHEN Status = 'Acknowledged' THEN 1 ELSE 0 END) AS AcknowledgedCount, "
                + "SUM(CASE WHEN Status = 'Implemented' THEN 1 ELSE 0 END) AS ImplementedCount, "
                + "SUM(CASE WHEN FeedbackType = 'Feedback' "
                + "AND Status = 'Under Review' THEN 1 ELSE 0 END) AS PendingFeedback, "
                + "SUM(CASE WHEN FeedbackType = 'Suggestion' "
                + "AND Status = 'Under Review' THEN 1 ELSE 0 END) AS PendingSuggestions, "
                + "SUM(CASE WHEN FeedbackType = 'Complaint' "
                + "AND Status = 'Under Review' THEN 1 ELSE 0 END) AS PendingComplaints "
                + "FROM dbo.Feedback";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet result = statement.executeQuery()) {
            result.next();
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"total\":"
                    + result.getInt("Total") + ",\"review\":"
                    + result.getInt("ReviewCount") + ",\"progress\":"
                    + result.getInt("ProgressCount") + ",\"resolved\":"
                    + result.getInt("ResolvedCount") + ",\"acknowledged\":"
                    + result.getInt("AcknowledgedCount") + ",\"implemented\":"
                    + result.getInt("ImplementedCount") + ",\"pendingFeedback\":"
                    + result.getInt("PendingFeedback")
                    + ",\"pendingSuggestions\":"
                    + result.getInt("PendingSuggestions")
                    + ",\"pendingComplaints\":"
                    + result.getInt("PendingComplaints") + "}");
        } catch (SQLException e) {
            getServletContext().log("Could not load feedback summary.", e);
            throw new ServletException("Analytics could not be loaded.", e);
        }
    }

    private void updateFeedback(HttpServletRequest request,
                                HttpServletResponse response,
                                long feedbackId)
            throws IOException, ServletException {
        String status = request.getParameter("status");
        String adminResponse = request.getParameter("adminResponse");
        if (status == null || adminResponse == null
                || adminResponse.length() > 8000
                || adminResponse.trim().isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Choose a valid status and provide a response within the allowed length.");
            return;
        }

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement lookup = connection.prepareStatement(
                     "SELECT FeedbackType FROM dbo.Feedback WHERE FeedbackID = ?")) {
            lookup.setLong(1, feedbackId);
            String feedbackType;
            try (ResultSet result = lookup.executeQuery()) {
                if (!result.next()) {
                    response.sendError(HttpServletResponse.SC_NOT_FOUND,
                            "Feedback record was not found.");
                    return;
                }
                feedbackType = result.getString("FeedbackType");
            }

            if (!isStatusAllowed(feedbackType, status)) {
                response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                        "Choose a status allowed for this feedback type.");
                return;
            }
            if ("Feedback".equalsIgnoreCase(feedbackType)
                    && "Acknowledged".equals(status)
                    && adminResponse.trim().length() > 500) {
                response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                        "Acknowledgement responses must be 500 characters or fewer.");
                return;
            }

            String sql = "UPDATE dbo.Feedback SET Status = ?, AdminResponse = ?, "
                    + "UpdatedAt = SYSDATETIME() WHERE FeedbackID = ?";
            try (PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setString(1, status);
                statement.setString(2, adminResponse.trim());
                statement.setLong(3, feedbackId);
                if (statement.executeUpdate() != 1) {
                    response.sendError(HttpServletResponse.SC_NOT_FOUND,
                            "Feedback record was not found.");
                    return;
                }
                response.setStatus(HttpServletResponse.SC_OK);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write(
                        "{\"message\":\"Feedback updated.\"}");
            }
        } catch (SQLException e) {
            getServletContext().log("Could not update feedback.", e);
            throw new ServletException("Feedback could not be updated.", e);
        }
    }

    static boolean isStatusAllowed(String feedbackType, String status) {
        if (feedbackType == null || status == null) {
            return false;
        }
        if ("Feedback".equalsIgnoreCase(feedbackType)) {
            return "Under Review".equals(status)
                    || "Acknowledged".equals(status);
        }
        if ("Suggestion".equalsIgnoreCase(feedbackType)) {
            return "Under Review".equals(status)
                    || "In Progress".equals(status)
                    || "Implemented".equals(status);
        }
        if ("Complaint".equalsIgnoreCase(feedbackType)) {
            return "Under Review".equals(status)
                    || "In Progress".equals(status)
                    || "Resolved".equals(status);
        }
        return false;
    }

}
