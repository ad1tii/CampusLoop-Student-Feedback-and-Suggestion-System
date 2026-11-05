<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%!
    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
%>
<%
    response.setHeader("Cache-Control", "no-store");
    Object userId = session.getAttribute("userId");
    Object role = session.getAttribute("role");
    if (userId == null || !"STUDENT".equals(role)) {
        response.sendRedirect(request.getContextPath() + "/login.html");
        return;
    }
    String fullName = (String) session.getAttribute("fullName");
%>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - CampusLoop</title>
    <link rel="stylesheet" href="css/app.css">
</head>
<body data-server-phase4="true">
    <header class="app-header">
        <div class="app-logo">
            <div class="logo-icon">CL</div>
            <h2>CampusLoop</h2>
        </div>
        <nav class="app-nav">
            <a href="dashboard.jsp" class="active">Dashboard</a>
            <a href="feedback.html">Feedback</a>
            <a href="my-feedback.html">My Feedback</a>
            <a href="analytics.html">Analytics</a>
            <a href="profile.html">Profile</a>
        </nav>
        <a href="logout" class="logout-btn">Logout</a>
    </header>

    <main class="page-container">
        <div class="page-title">
            <h1>Welcome, <span id="studentName"><%= escapeHtml(fullName) %></span></h1>
            <p>Here's an overview of your feedback activity.</p>
        </div>

        <div class="dashboard-grid">
            <div class="stat-card"><span>Total Feedback</span><strong id="totalFeedback">0</strong></div>
            <div class="stat-card"><span>Under Review</span><strong id="reviewFeedback">0</strong></div>
            <div class="stat-card"><span>In Progress</span><strong id="progressFeedback">0</strong></div>
            <div class="stat-card"><span>Completed</span><strong id="resolvedFeedback">0</strong></div>
        </div>

        <div class="dashboard-actions">
            <a href="feedback.html" class="action-card">
                <h3>Submit Feedback</h3>
                <p>Share a concern, suggestion, or improvement idea with the college.</p>
            </a>
            <a href="my-feedback.html" class="action-card">
                <h3>My Feedback</h3>
                <p>View your submitted feedback and check its current status.</p>
            </a>
            <a href="analytics.html" class="action-card">
                <h3>View Analytics</h3>
                <p>See feedback statistics and the overall resolution trend.</p>
            </a>
        </div>

        <div class="content-card recent-section">
            <h2>Recent Feedback</h2>
            <div id="recentFeedbackList">
                <div class="recent-empty">
                    <p>You haven't submitted any feedback yet.</p>
                    <a href="feedback.html">Submit your first feedback</a>
                </div>
            </div>
        </div>
    </main>

    <footer class="app-footer">
        CampusLoop — Student Feedback &amp; Suggestion System
    </footer>
    <script src="js/script.js?v=database-backed-phase4"></script>
    <script src="js/phase4.js?v=1"></script>
</body>
</html>
