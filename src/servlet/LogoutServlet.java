package servlet;

import java.io.IOException;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebServlet("/logout")
public class LogoutServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws IOException {
        logout(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws IOException {
        logout(request, response);
    }

    private void logout(HttpServletRequest request,
                        HttpServletResponse response)
            throws IOException {
        HttpSession session = request.getSession(false);
        boolean administrator = session != null
                && "ADMIN".equals(session.getAttribute("role"));
        if (session != null) {
            session.invalidate();
        }

        String loginPage = request.getContextPath()
                + (administrator ? "/admin-login.html" : "/login.html");
        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        response.setHeader("Pragma", "no-cache");
        response.setDateHeader("Expires", 0);
        response.setContentType("text/html;charset=UTF-8");
        response.getWriter().write(
                "<!DOCTYPE html><html><head><meta charset=\"UTF-8\">"
                        + "<title>Logging out</title></head><body>"
                        + "<script>"
                        + "try {"
                        + "localStorage.removeItem('campusLoopLoggedIn');"
                        + "localStorage.removeItem('campusLoopCurrentUser');"
                        + "localStorage.removeItem('campusLoopAdminLoggedIn');"
                        + "} finally {"
                        + "window.location.replace('"
                        + loginPage + "');"
                        + "}"
                        + "</script></body></html>"
        );
    }
}
