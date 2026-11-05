package servlet;

import java.io.IOException;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebFilter(urlPatterns = {
    "/dashboard.jsp",
    "/feedback.html",
    "/my-feedback.html",
    "/analytics.html",
    "/profile.html",
    "/settings.html",
    "/admin-dashboard.html",
    "/admin-feedback.html",
    "/admin-analytics.html",
    "/api/*"
})
public class AuthenticationFilter implements Filter {

    @Override
    public void init(FilterConfig filterConfig) {
    }

    @Override
    public void doFilter(ServletRequest request,
                         ServletResponse response,
                         FilterChain chain)
            throws IOException, ServletException {
        if (!(request instanceof HttpServletRequest)
                || !(response instanceof HttpServletResponse)) {
            chain.doFilter(request, response);
            return;
        }

        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        String path = httpRequest.getRequestURI()
                .substring(httpRequest.getContextPath().length());
        boolean adminPath = path.startsWith("/admin-")
                || path.startsWith("/api/admin/");
        boolean apiPath = path.startsWith("/api/");

        if ("/api/admin/login".equals(path)
                && "POST".equalsIgnoreCase(httpRequest.getMethod())) {
            chain.doFilter(request, response);
            return;
        }
        HttpSession session = httpRequest.getSession(false);
        Object role = session == null ? null : session.getAttribute("role");
        boolean authorized = adminPath
                ? "ADMIN".equals(role)
                : "STUDENT".equals(role);

        if (!authorized) {
            if (apiPath) {
                httpResponse.sendError(
                        session == null
                                ? HttpServletResponse.SC_UNAUTHORIZED
                                : HttpServletResponse.SC_FORBIDDEN);
            } else {
                String loginPage = adminPath ? "admin-login.html" : "login.html";
                httpResponse.sendRedirect(
                        httpRequest.getContextPath() + "/" + loginPage);
            }
            return;
        }

        httpResponse.setHeader(
                "Cache-Control", "no-store, no-cache, must-revalidate");
        httpResponse.setHeader("Pragma", "no-cache");
        httpResponse.setDateHeader("Expires", 0);
        chain.doFilter(request, response);
    }

    @Override
    public void destroy() {
    }
}
