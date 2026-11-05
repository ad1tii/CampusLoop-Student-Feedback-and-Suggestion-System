"use strict";

async function phase4Request(url, method, values) {
    const options = { method: method || "GET" };
    if (values) {
        options.headers = {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        };
        options.body = new URLSearchParams(values);
    }

    const response = await fetch(url, options);
    if ((response.status === 401 || response.status === 403)
            && url !== "api/admin/login"
            && url !== "api/password") {
        const adminRequest = url.indexOf("/api/admin/") >= 0;
        window.location.replace(adminRequest ? "admin-login.html" : "login.html");
        throw new Error("Your session has ended. Please sign in again.");
    }
    if (!response.ok) {
        const defaultMessages = {
            400: "Check the submitted information and try again.",
            401: url === "api/admin/login"
                ? "Invalid administrator username or password."
                : (url === "api/password"
                    ? "Your current password is incorrect. Please try again."
                    : "Your session is not authorized for this request."),
            403: "Your account does not have permission for this action.",
            404: "The requested record or page was not found.",
            409: "The information conflicts with a recent account update.",
            500: "The server could not complete this request. Check the Tomcat log."
        };
        const contentType = response.headers.get("Content-Type") || "";
        if (contentType.indexOf("text/html") >= 0) {
            throw new Error(defaultMessages[response.status]
                || `Request failed (HTTP ${response.status}).`);
        }
        const message = (await response.text()).trim();
        throw new Error(message || defaultMessages[response.status]
            || `Request failed (HTTP ${response.status}).`);
    }
    if (response.status === 204) {
        return null;
    }
    const contentType = response.headers.get("Content-Type") || "";
    return contentType.indexOf("application/json") >= 0
        ? response.json()
        : response.text();
}

function phase4Escape(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function phase4StatusClass(status) {
    if (status === "Resolved" || status === "Implemented"
            || status === "Acknowledged") {
        return "resolved";
    }
    if (status === "In Progress") {
        return "progress";
    }
    return "review";
}

function phase4DisplayDate(value) {
    if (!value) {
        return "";
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString("en-GB");
}

function phase4ShowError(container, error) {
    console.error("CampusLoop request failed:", error);
    if (container) {
        container.innerHTML = `<p class="empty-message">${phase4Escape(error.message)}</p>`;
    } else {
        alert(error.message);
    }
}

function phase4Counts(feedback) {
    return {
        total: feedback.length,
        review: feedback.filter(item => item.status === "Under Review").length,
        progress: feedback.filter(item => item.status === "In Progress").length,
        completed: feedback.filter(item =>
            item.status === "Acknowledged"
                || item.status === "Implemented"
                || item.status === "Resolved").length
    };
}

function phase4SetCounts(counts, prefix) {
    const ids = {
        total: prefix + "TotalFeedback",
        review: prefix + "ReviewFeedback",
        progress: prefix + "ProgressFeedback",
        resolved: prefix + "ResolvedFeedback",
        acknowledged: prefix + "AcknowledgedFeedback",
        implemented: prefix + "ImplementedFeedback"
    };
    Object.keys(ids).forEach(key => {
        const element = document.getElementById(ids[key]);
        if (element) {
            element.textContent = counts[key];
        }
    });
}

function phase4RenderStudentFeedbackCard(item) {
    const response = item.adminResponse
        ? `<p><strong>Administrator response:</strong> ${phase4Escape(item.adminResponse)}</p>`
        : "";
    return `<article class="feedback-card">
        <div class="feedback-header">
            <h3>${phase4Escape(item.title)}</h3>
            <span class="status ${phase4StatusClass(item.status)}">${phase4Escape(item.status)}</span>
        </div>
        <div class="feedback-details">
            <p><strong>Type:</strong> ${phase4Escape(item.feedbackType)}</p>
            <p><strong>Category:</strong> ${phase4Escape(item.category)}</p>
            <p><strong>Priority:</strong> ${phase4Escape(item.priority)}</p>
            <p><strong>Submitted:</strong> ${phase4Escape(phase4DisplayDate(item.submittedDate))}</p>
            <p><strong>Description:</strong> ${phase4Escape(item.description)}</p>
            ${item.solution ? `<p><strong>Suggested solution:</strong> ${phase4Escape(item.solution)}</p>` : ""}
            ${response}
        </div>
    </article>`;
}

function phase4AdminStatuses(feedbackType) {
    if (feedbackType === "Feedback") {
        return ["Under Review", "Acknowledged"];
    }
    if (feedbackType === "Suggestion") {
        return ["Under Review", "In Progress", "Implemented"];
    }
    if (feedbackType === "Complaint") {
        return ["Under Review", "In Progress", "Resolved"];
    }
    return ["Under Review"];
}

function phase4AdminResponseLimit(feedbackType) {
    return feedbackType === "Feedback" ? 500 : 8000;
}

function phase4ShowAdminPendingAlert(summary, loginSuccess) {
    const feedbackCount = Number(summary.pendingFeedback);
    const suggestionCount = Number(summary.pendingSuggestions);
    const complaintCount = Number(summary.pendingComplaints);
    if (![feedbackCount, suggestionCount, complaintCount].every(Number.isFinite)) {
        throw new Error("Pending feedback counts could not be loaded.");
    }
    const hasPending = feedbackCount + suggestionCount + complaintCount > 0;
    const message = hasPending
        ? `You have ${feedbackCount} feedback item${feedbackCount === 1 ? "" : "s"} awaiting acknowledgement, `
            + `${suggestionCount} suggestion${suggestionCount === 1 ? "" : "s"} awaiting action, and `
            + `${complaintCount} complaint${complaintCount === 1 ? "" : "s"} awaiting action.`
        : "You're all caught up. There are no pending feedback items.";
    alert(loginSuccess ? `Admin Login Successful! ${message}` : message);
}

async function phase4LoadDashboard() {
    const name = document.getElementById("studentName");
    if (!name) {
        return;
    }
    const recent = document.getElementById("recentFeedbackList");
    try {
        const [profile, feedback] = await Promise.all([
            phase4Request("api/profile"),
            phase4Request("api/feedback")
        ]);
        name.textContent = profile.fullName;
        const counts = phase4Counts(feedback);
        document.getElementById("totalFeedback").textContent = counts.total;
        document.getElementById("reviewFeedback").textContent = counts.review;
        document.getElementById("progressFeedback").textContent = counts.progress;
        document.getElementById("resolvedFeedback").textContent = counts.completed;
        if (recent) {
            recent.innerHTML = feedback.length
                ? feedback.slice(0, 3).map(item => `<div class="recent-item">
                    <div><strong>${phase4Escape(item.title)}</strong>
                    <span>${phase4Escape(item.category)} · ${phase4Escape(phase4DisplayDate(item.submittedDate))}</span></div>
                    <span class="status ${phase4StatusClass(item.status)}">${phase4Escape(item.status)}</span>
                </div>`).join("")
                : `<div class="recent-empty"><p>You haven't submitted any feedback yet.</p>
                   <a href="feedback.html">Submit your first feedback</a></div>`;
        }
    } catch (error) {
        phase4ShowError(recent, error);
    }
}

function phase4SetupFeedbackForm() {
    const form = document.getElementById("feedbackForm");
    if (!form) {
        return;
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const values = {
            feedbackType: document.getElementById("feedbackType").value,
            category: document.getElementById("category").value,
            title: document.getElementById("title").value.trim(),
            priority: document.getElementById("priority").value,
            description: document.getElementById("description").value.trim(),
            solution: document.getElementById("solution").value.trim()
        };
        if (!values.feedbackType || !values.category || !values.title
                || !values.priority || !values.description) {
            alert("Please fill in all required fields.");
            return;
        }
        try {
            await phase4Request("api/feedback", "POST", values);
            alert("Feedback submitted successfully!");
            window.location.href = "my-feedback.html";
        } catch (error) {
            phase4ShowError(null, error);
        }
    });
}

async function phase4LoadMyFeedback() {
    const container = document.getElementById("myFeedbackList");
    if (!container) {
        return;
    }
    try {
        const feedback = await phase4Request("api/feedback");
        container.innerHTML = feedback.length
            ? feedback.map(phase4RenderStudentFeedbackCard).join("")
            : `<div class="feedback-card"><h3>No feedback submitted yet</h3>
               <p class="feedback-details">You have not submitted any feedback or suggestions.</p>
               <a href="feedback.html" class="form-submit">Submit Feedback</a></div>`;
    } catch (error) {
        phase4ShowError(container, error);
    }
}

async function phase4LoadStudentAnalytics() {
    const reviewBar = document.getElementById("reviewBar");
    if (!reviewBar) {
        return;
    }
    const categoryChart = document.getElementById("categoryChart");
    try {
        const feedback = await phase4Request("api/feedback");
        const counts = phase4Counts(feedback);
        const total = counts.total;
        const percentages = {
            review: total ? Math.round(counts.review * 100 / total) : 0,
            progress: total ? Math.round(counts.progress * 100 / total) : 0,
            resolved: total ? Math.round(counts.completed * 100 / total) : 0
        };
        document.getElementById("totalFeedback").textContent = total;
        document.getElementById("reviewFeedback").textContent = counts.review;
        document.getElementById("progressFeedback").textContent = counts.progress;
        document.getElementById("resolvedFeedback").textContent = counts.completed;
        ["review", "progress", "resolved"].forEach(status => {
            document.getElementById(status + "Percent").textContent =
                percentages[status] + "%";
            document.getElementById(status + "Bar").style.width =
                percentages[status] + "%";
        });

        const unresolved = counts.review + counts.progress;
        document.getElementById("trendArrow").textContent =
            total === 0 ? "—" : (unresolved === 0 ? "↓" : "→");
        document.getElementById("trendText").textContent =
            total === 0 ? "No data available"
                : (unresolved === 0 ? "All submissions are complete"
                    : unresolved + " submissions still need action");
        document.getElementById("trendDescription").textContent =
            total === 0
                ? "Trend information will appear when your feedback is available."
                : (unresolved === 0
                    ? "Your feedback is acknowledged, implemented, or resolved."
                    : "Your submissions are still under review or in progress.");

        const categories = {};
        feedback.forEach(item => {
            categories[item.category] = (categories[item.category] || 0) + 1;
        });
        const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);
        categoryChart.innerHTML = entries.length
            ? entries.map(([category, count]) => `<div class="chart-row">
                <span>${phase4Escape(category)}</span>
                <div class="chart-bar"><div class="chart-fill progress-fill"
                    style="width:${Math.round(count * 100 / total)}%"></div></div>
                <strong>${count}</strong></div>`).join("")
            : `<p class="empty-message">No feedback data available yet.</p>`;
    } catch (error) {
        phase4ShowError(categoryChart, error);
    }
}

function phase4SetupAdminLogin() {
    const form = document.getElementById("adminLoginForm");
    if (!form) {
        return;
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const username = document.getElementById("adminUsername").value.trim();
        const password = document.getElementById("adminPassword").value;
        if (!username || !password) {
            alert("Please enter admin username and password.");
            return;
        }
        try {
            await phase4Request("api/admin/login", "POST", { username, password });
            localStorage.removeItem("campusLoopAdminLoggedIn");
            window.location.href = "admin-dashboard.html?login=success";
        } catch (error) {
            phase4ShowError(null, error);
        }
    });
}

async function phase4LoadAdminData() {
    const summaryTarget = document.getElementById("adminTotalFeedback");
    const feedbackTarget = document.getElementById("adminFeedbackList");
    const recentTarget = document.getElementById("adminRecentFeedback");
    const categoryTarget = document.getElementById("adminCategoryChart");
    if (!summaryTarget && !feedbackTarget && !recentTarget && !categoryTarget) {
        return;
    }
    try {
        const [summary, feedback] = await Promise.all([
            phase4Request("api/admin/summary"),
            phase4Request("api/admin/feedback")
        ]);
        phase4SetCounts(summary, "admin");
        if (summaryTarget) {
            const loginSuccess = new URLSearchParams(window.location.search)
                .get("login") === "success";
            if (loginSuccess) {
                window.history.replaceState(
                    null,
                    document.title,
                    window.location.pathname + window.location.hash);
            }
            phase4ShowAdminPendingAlert(summary, loginSuccess);
        }
        if (feedbackTarget) {
            phase4RenderAdminFeedback(feedbackTarget, feedback);
        }
        if (recentTarget) {
            recentTarget.innerHTML = feedback.length
                ? feedback.slice(0, 3).map(item => `<div class="recent-item">
                    <div><strong>${phase4Escape(item.title)}</strong>
                    <span>${phase4Escape(item.studentName)} · ${phase4Escape(phase4DisplayDate(item.submittedDate))}</span></div>
                    <span class="status ${phase4StatusClass(item.status)}">${phase4Escape(item.status)}</span>
                </div>`).join("")
                : `<div class="recent-empty"><p>No feedback has been submitted yet.</p></div>`;
        }
        if (categoryTarget) {
            const categories = {};
            feedback.forEach(item => {
                categories[item.category] = (categories[item.category] || 0) + 1;
            });
            const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);
            categoryTarget.innerHTML = entries.length
                ? entries.map(([category, count]) => `<div class="chart-row">
                    <span>${phase4Escape(category)}</span><strong>${count}</strong></div>`).join("")
                : `<p class="empty-message">No feedback data available yet.</p>`;
        }
        phase4RenderAdminStatusBars(summary);
        const resolution = document.getElementById("adminResolutionSummary");
        if (resolution) {
            const completed = summary.acknowledged + summary.implemented
                + summary.resolved;
            const percent = summary.total
                ? Math.round(completed * 100 / summary.total) : 0;
            resolution.textContent = summary.total
                ? `${percent}% of submissions are acknowledged, implemented, or resolved`
                : "No feedback has been submitted yet.";
        }
    } catch (error) {
        phase4ShowError(feedbackTarget || recentTarget || categoryTarget, error);
    }
}

function phase4RenderAdminStatusBars(summary) {
    const values = [
        ["review", "adminReviewPercent", "adminReviewBar", summary.review],
        ["progress", "adminProgressPercent", "adminProgressBar", summary.progress],
        ["acknowledged", "adminAcknowledgedPercent", "adminAcknowledgedBar", summary.acknowledged],
        ["implemented", "adminImplementedPercent", "adminImplementedBar", summary.implemented],
        ["resolved", "adminResolvedPercent", "adminResolvedBar", summary.resolved]
    ];
    values.forEach(([, labelId, barId, count]) => {
        const label = document.getElementById(labelId);
        const bar = document.getElementById(barId);
        const percent = summary.total
            ? Math.round(count * 100 / summary.total) : 0;
        if (label) {
            label.textContent = percent + "%";
        }
        if (bar) {
            bar.style.width = percent + "%";
        }
    });
}

function phase4RenderAdminFeedback(container, feedback) {
    const statusFilter = document.getElementById("statusFilter");
    const categoryFilter = document.getElementById("categoryFilter");
    const feedbackTypeFilter = document.getElementById("feedbackTypeFilter");
    const selectedStatus = statusFilter ? statusFilter.value : "All";
    const selectedCategory = categoryFilter ? categoryFilter.value : "All";
    const selectedType = feedbackTypeFilter ? feedbackTypeFilter.value : "All";
    const filtered = feedback.filter(item =>
        (selectedStatus === "All" || item.status === selectedStatus)
        && (selectedType === "All" || item.feedbackType === selectedType)
        && (selectedCategory === "All" || item.category === selectedCategory));
    if (!filtered.length) {
        container.innerHTML = `<div class="feedback-card"><h3>No matching feedback</h3>
            <p class="feedback-details">There are no submissions matching the selected filters.</p></div>`;
        return;
    }

    container.innerHTML = filtered.map(item => `<article class="feedback-card" data-feedback-id="${item.id}">
        <div class="feedback-header"><div><h3>${phase4Escape(item.title)}</h3></div>
        <span class="status ${phase4StatusClass(item.status)}">${phase4Escape(item.status)}</span></div>
        <div class="admin-feedback-details">
            <p><strong>Student</strong>${phase4Escape(item.studentName)} (${phase4Escape(item.username)})</p>
            <p><strong>Student ID</strong>${phase4Escape(item.studentId)}</p>
            <p><strong>Type</strong>${phase4Escape(item.feedbackType)}</p>
            <p><strong>Category</strong>${phase4Escape(item.category)}</p>
            <p><strong>Priority</strong>${phase4Escape(item.priority)}</p>
            <p><strong>Submitted</strong>${phase4Escape(phase4DisplayDate(item.submittedDate))}</p>
            <p class="admin-feedback-description"><strong>Description</strong>${phase4Escape(item.description)}</p>
            ${item.solution ? `<p class="admin-feedback-description"><strong>Suggested Solution</strong>${phase4Escape(item.solution)}</p>` : ""}
        </div>
        <div class="admin-controls">
            <div class="form-group"><label>Update Status</label>
                <select class="admin-status">
                    ${phase4AdminStatuses(item.feedbackType).map(status =>
                        `<option value="${status}" ${item.status === status ? "selected" : ""}>${status}</option>`).join("")}
                    ${phase4AdminStatuses(item.feedbackType).includes(item.status)
                        ? ""
                        : `<option value="${phase4Escape(item.status)}" selected disabled>${phase4Escape(item.status)} (existing)</option>`}
                </select>
            </div>
            <div class="form-group"><label>Admin Response</label>
                <textarea class="admin-response" maxlength="${phase4AdminResponseLimit(item.feedbackType)}"
                    placeholder="Enter action taken or response...">${phase4Escape(item.adminResponse)}</textarea>
            </div>
            <button type="button" class="form-submit update-feedback-btn">Update Feedback</button>
        </div>
    </article>`).join("");

    container.querySelectorAll(".update-feedback-btn").forEach(button => {
        button.addEventListener("click", async () => {
            const card = button.closest("[data-feedback-id]");
            button.disabled = true;
            try {
                await phase4Request(
                    `api/admin/feedback/${card.dataset.feedbackId}`,
                    "POST",
                    {
                        status: card.querySelector(".admin-status").value,
                        adminResponse: card.querySelector(".admin-response").value.trim()
                    });
                alert("Feedback updated successfully.");
                await phase4LoadAdminData();
            } catch (error) {
                phase4ShowError(null, error);
                button.disabled = false;
            }
        });
    });
}

function phase4SetupAdminFilters() {
    ["statusFilter", "feedbackTypeFilter", "categoryFilter"].forEach(id => {
        const filter = document.getElementById(id);
        if (filter) {
            filter.addEventListener("change", phase4LoadAdminData);
        }
    });
}

async function phase4LoadProfile() {
    const profileName = document.getElementById("profileFullName");
    const usernameField = document.getElementById("newUsername");
    if (!profileName && !usernameField) {
        return;
    }
    try {
        const profile = await phase4Request("api/profile");
        [
            ["profileFullName", profile.fullName],
            ["profileDetailFullName", profile.fullName],
            ["profileStudentId", profile.studentId],
            ["profileEmail", profile.email],
            ["profileUsername", profile.username]
        ].forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
        if (usernameField) {
            usernameField.value = profile.username;
        }
    } catch (error) {
        phase4ShowError(document.querySelector(".profile-details-grid"), error);
    }
}

function phase4SetupUsernameForm() {
    const form = document.getElementById("usernameForm");
    if (!form) {
        return;
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const username = form.elements.username.value.trim();
        if (!username || username.length > 50) {
            alert("Username must contain between 1 and 50 characters.");
            return;
        }
        try {
            await phase4Request("api/profile", "POST", { username });
            alert("Username updated successfully.");
            await phase4LoadProfile();
        } catch (error) {
            phase4ShowError(null, error);
        }
    });
}

function phase4SetupPasswordForm() {
    const form = document.getElementById("passwordForm");
    if (!form) {
        return;
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const values = {
            currentPassword: form.elements.currentPassword.value,
            newPassword: form.elements.newPassword.value,
            confirmPassword: form.elements.confirmPassword.value
        };
        if (values.newPassword !== values.confirmPassword) {
            alert("New password and confirm password do not match. Please try again.");
            form.reset();
            return;
        }
        if ((values.newPassword.length < 6
                || values.newPassword.length > 128)
                && values.newPassword !== values.currentPassword) {
            alert("New password must contain between 6 and 128 characters.");
            form.reset();
            return;
        }
        try {
            await phase4Request("api/password", "POST", values);
            alert("Password changed successfully!");
        } catch (error) {
            phase4ShowError(null, error);
        } finally {
            form.reset();
        }
    });
}

phase4SetupFeedbackForm();
phase4SetupAdminLogin();
phase4SetupAdminFilters();
phase4SetupUsernameForm();
phase4SetupPasswordForm();
phase4LoadDashboard();
phase4LoadMyFeedback();
phase4LoadStudentAnalytics();
phase4LoadAdminData();
phase4LoadProfile();

window.addEventListener("pageshow", event => {
    if (event.persisted && document.getElementById("adminTotalFeedback")) {
        phase4LoadAdminData();
    }
});
