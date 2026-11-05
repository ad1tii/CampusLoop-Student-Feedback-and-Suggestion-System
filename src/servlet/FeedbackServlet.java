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
import util.Json;

@WebServlet("/api/feedback")
public class FeedbackServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException, ServletException {
        Integer userId = (Integer) request.getSession(false)
                .getAttribute("userId");
        String sql = "SELECT FeedbackID, FeedbackType, Category, Subject, "
                + "Priority, Message, SuggestedSolution, Status, "
                + "AdminResponse, SubmittedAt "
                + "FROM dbo.Feedback WHERE UserID = ? ORDER BY SubmittedAt DESC";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            try (ResultSet result = statement.executeQuery()) {
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write(feedbackArray(result, false));
            }
        } catch (SQLException e) {
            getServletContext().log("Could not load student feedback.", e);
            throw new ServletException("Feedback could not be loaded.", e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws IOException, ServletException {
        request.setCharacterEncoding("UTF-8");
        String type = request.getParameter("feedbackType");
        String category = request.getParameter("category");
        String title = request.getParameter("title");
        String priority = request.getParameter("priority");
        String message = request.getParameter("description");
        String solution = request.getParameter("solution");

        if (isBlank(type) || isBlank(category) || isBlank(title)
                || isBlank(priority) || isBlank(message)
                || !allowed(type, "Feedback", "Suggestion", "Complaint")
                || !allowed(category, "Academics", "Faculty", "Infrastructure",
                        "Laboratory", "Library", "Facilities", "Other")
                || !allowed(priority, "Low", "Medium", "High")
                || title.trim().length() > 150
                || category.length() > 80
                || message.length() > 8000
                || (solution != null && solution.length() > 8000)) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Check the feedback fields and try again.");
            return;
        }

        Integer userId = (Integer) request.getSession(false)
                .getAttribute("userId");
        String sql = "INSERT INTO dbo.Feedback "
                + "(UserID, FeedbackType, Subject, Category, Priority, "
                + "Message, SuggestedSolution) VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            statement.setString(2, type.trim());
            statement.setString(3, title.trim());
            statement.setString(4, category.trim());
            statement.setString(5, priority.trim());
            statement.setString(6, message.trim());
            statement.setString(7, solution == null ? "" : solution.trim());
            statement.executeUpdate();
            response.setStatus(HttpServletResponse.SC_CREATED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"message\":\"Feedback submitted.\"}");
        } catch (SQLException e) {
            request.getServletContext().log("Could not save student feedback.", e);
            throw new ServletException("Feedback could not be submitted.", e);
        }
    }

    static String feedbackArray(ResultSet result, boolean includeStudent)
            throws SQLException {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        while (result.next()) {
            if (!first) {
                json.append(',');
            }
            first = false;
            json.append('{')
                    .append("\"id\":").append(result.getLong("FeedbackID"))
                    .append(",\"feedbackType\":")
                    .append(Json.quote(result.getString("FeedbackType")))
                    .append(",\"category\":")
                    .append(Json.quote(result.getString("Category")))
                    .append(",\"title\":")
                    .append(Json.quote(result.getString("Subject")))
                    .append(",\"priority\":")
                    .append(Json.quote(result.getString("Priority")))
                    .append(",\"description\":")
                    .append(Json.quote(result.getString("Message")))
                    .append(",\"solution\":")
                    .append(Json.quote(result.getString("SuggestedSolution")))
                    .append(",\"status\":")
                    .append(Json.quote(result.getString("Status")))
                    .append(",\"adminResponse\":")
                    .append(Json.quote(result.getString("AdminResponse")))
                    .append(",\"submittedDate\":")
                    .append(Json.quote(
                            result.getTimestamp("SubmittedAt").toInstant().toString()));
            if (includeStudent) {
                json.append(",\"username\":")
                        .append(Json.quote(result.getString("Username")))
                        .append(",\"studentId\":")
                        .append(Json.quote(result.getString("StudentID")))
                        .append(",\"studentName\":")
                        .append(Json.quote(result.getString("FullName")));
            }
            json.append('}');
        }
        return json.append(']').toString();
    }

    private boolean allowed(String value, String... options) {
        for (String option : options) {
            if (option.equalsIgnoreCase(value.trim())) {
                return true;
            }
        }
        return false;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
