(function () {
    const eyeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<path d="M12 5c-5.2 0-9.5 4.2-10.8 6.5a.95.95 0 0 0 0 1C2.5 14.8 6.8 19 12 19s9.5-4.2 10.8-6.5a.95.95 0 0 0 0-1C21.5 9.2 17.2 5 12 5Zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Zm0-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/>'
        + '</svg>';
    const eyeOffIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<path d="M3.3 2 2 3.3l3 3C3.1 7.7 1.8 9.4 1.2 11.5a1 1 0 0 0 0 1C2.5 15 6.8 19 12 19c1.7 0 3.2-.4 4.6-1.1l4.1 4.1 1.3-1.3L3.3 2ZM12 17c-4 0-7.3-2.8-8.8-5  .7-1.1 1.7-2.1 2.9-2.8l2 2A4 4 0 0 0 13 14l1.9 1.9c-.9.7-1.9 1.1-2.9 1.1ZM12 5c-1.3 0-2.5.2-3.6.7l1.8 1.8A4 4 0 0 1 16.5 13l2.1 2.1c1.3-.9 2.4-2 3.2-3.1C20.5 9.8 16.8 5 12 5Z"/>'
        + '</svg>';

    document.querySelectorAll('input[type="password"]').forEach(input => {
        const wrapper = document.createElement("span");
        wrapper.className = "password-input-wrapper";
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "password-visibility-button";
        button.setAttribute("aria-label", "Show password");
        button.setAttribute("aria-pressed", "false");
        button.innerHTML = eyeIcon;
        wrapper.appendChild(button);

        let hideTimer = null;
        button.addEventListener("click", () => {
            if (hideTimer !== null) {
                window.clearTimeout(hideTimer);
            }
            input.type = "text";
            button.setAttribute("aria-label", "Hide password");
            button.setAttribute("aria-pressed", "true");
            button.innerHTML = eyeOffIcon;
            hideTimer = window.setTimeout(() => {
                input.type = "password";
                button.setAttribute("aria-label", "Show password");
                button.setAttribute("aria-pressed", "false");
                button.innerHTML = eyeIcon;
                hideTimer = null;
            }, 1000);
        });
    });

    const activeScript = document.currentScript;
    if (activeScript && activeScript.src.indexOf("database-backed-phase4") >= 0) {
        return;
    }

// ==========================================
// CAMPUSLOOP - CLIENT SIDE JAVASCRIPT
// ==========================================


// ==========================================
// REGISTRATION
// ==========================================


const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const studentId = document.getElementById("studentId").value.trim();
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        // Keep existing validations
        if (!studentId || !name || !email || !username || !password || !confirmPassword) {
            alert("Please fill in all fields.");
            return;
        }

        if (password.length < 6) {
            alert("Password must contain at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        // Send registration to the Java servlet
        try {
            const response = await fetch("register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    studentID: studentId,
                    fullName: name,
                    email: email,
                    username: username,
                    password: password
                })
            });

            if (response.ok) {
                alert("Registration successful! Please log in.");
                window.location.href = "login.html";
            } else if (response.status === 409) {
                alert("Student ID, email, or username is already registered.");
            } else {
                const details = (await response.text()).trim();
                console.error("Registration response:", response.status, details);
                alert(details || `Registration failed (HTTP ${response.status}). Check the Tomcat log.`);
            }
        } catch (error) {
            console.error("Registration error:", error);
            alert("Could not connect to the registration server. Check that Tomcat is running.");
        }
    });
}



// ==========================================
// LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document
            .getElementById("username")
            .value
            .trim();

        const password = document
            .getElementById("password")
            .value;

        if (username === "" || password === "") {
            alert("Please enter your username and password.");
            return;
        }

        try {
            const response = await fetch("login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({ username, password })
            });

            if (response.ok) {
                const user = await response.json();
                localStorage.setItem("campusLoopLoggedIn", "true");
                localStorage.setItem(
                    "campusLoopCurrentUser",
                    JSON.stringify(user)
                );
                alert("Login successful!");
                window.location.href = "dashboard.jsp";
                return;
            }

            if (response.status === 401) {
                alert("Invalid username or password.");
            } else if (response.status === 403) {
                alert("Use the appropriate account login.");
            } else {
                console.error("Login response:", response.status,
                    await response.text());
                alert("Login failed. Check that Tomcat and SQL Server are running.");
            }
        } catch (error) {
            console.error("Login error:", error);
            alert("Could not connect to the login server. Check that Tomcat is running.");
        }
    });
}


// ==========================================
// DASHBOARD
// ==========================================

const studentName =
    document.getElementById("studentName");

if (studentName && document.body.dataset.serverPhase4 !== "true") {

    const currentUser =
        localStorage.getItem("campusLoopCurrentUser");


    if (currentUser) {

        const user = JSON.parse(currentUser);


        // Display actual student's name
        studentName.textContent = user.name;


        // Get all feedback
        const feedbackList =
            JSON.parse(
                localStorage.getItem("campusLoopFeedback")
            ) || [];


        // Only this student's feedback
        const myFeedback =
            feedbackList.filter(function (feedback) {

                return feedback.username === user.username;

            });


        // Calculate statistics
        const total =
            myFeedback.length;

        const review =
            myFeedback.filter(function (feedback) {

                return feedback.status === "Under Review";

            }).length;

        const progress =
            myFeedback.filter(function (feedback) {

                return feedback.status === "In Progress";

            }).length;

        const resolved =
            myFeedback.filter(function (feedback) {

                return feedback.status === "Resolved";

            }).length;


        // Display statistics
        document.getElementById(
            "totalFeedback"
        ).textContent = total;

        document.getElementById(
            "reviewFeedback"
        ).textContent = review;

        document.getElementById(
            "progressFeedback"
        ).textContent = progress;

        document.getElementById(
            "resolvedFeedback"
        ).textContent = resolved;


        // ======================================
        // RECENT FEEDBACK
        // ======================================

        const recentFeedbackList =
            document.getElementById(
                "recentFeedbackList"
            );


        if (recentFeedbackList) {

            if (myFeedback.length === 0) {

                recentFeedbackList.innerHTML = `

                    <div class="recent-empty">

                        <p>
                            You haven't submitted any feedback yet.
                        </p>

                        <a href="feedback.html">
                            Submit your first feedback
                        </a>

                    </div>

                `;

            } else {

                recentFeedbackList.innerHTML = "";


                // Show latest 3
                [...myFeedback]
                    .reverse()
                    .slice(0, 3)
                    .forEach(function (feedback) {

                        let statusClass = "review";

                        if (
                            feedback.status === "In Progress"
                        ) {

                            statusClass = "progress";
                        }

                        if (
                            feedback.status === "Resolved"
                        ) {

                            statusClass = "resolved";
                        }


                        const item =
                            document.createElement("div");

                        item.className = "recent-item";


                        item.innerHTML = `

                            <div>

                                <strong>
                                    ${feedback.title}
                                </strong>

                                <span>
                                    ${feedback.category}
                                    Â·
                                    ${feedback.submittedDate}
                                </span>

                            </div>

                            <span class="status ${statusClass}">
                                ${feedback.status}
                            </span>

                        `;


                        recentFeedbackList.appendChild(item);

                    });

            }

        }

    }
}


// ==========================================
// FEEDBACK SUBMISSION
// ==========================================

const feedbackForm = document.getElementById("feedbackForm");

if (feedbackForm && document.body.dataset.serverPhase4 !== "true") {

    feedbackForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const feedbackType =
            document.getElementById("feedbackType").value;

        const category =
            document.getElementById("category").value;

        const title =
            document.getElementById("title").value.trim();

        const priority =
            document.getElementById("priority").value;

        const description =
            document.getElementById("description").value.trim();

        const solution =
            document.getElementById("solution").value.trim();


        // Check required fields
        if (
            feedbackType === "" ||
            category === "" ||
            title === "" ||
            priority === "" ||
            description === ""
        ) {

            alert("Please fill in all required fields.");

            return;
        }


        // Get logged-in user
        const currentUser =
            localStorage.getItem("campusLoopCurrentUser");

        if (!currentUser) {

            alert("Please login before submitting feedback.");

            window.location.href = "login.html";

            return;
        }


        const user = JSON.parse(currentUser);


        // Get existing feedback
        let feedbackList =
            JSON.parse(
                localStorage.getItem("campusLoopFeedback")
            ) || [];


        // Create feedback object
        const feedback = {

            id: Date.now(),

            studentId: user.studentId,

            username: user.username,

            feedbackType: feedbackType,

            category: category,

            title: title,

            priority: priority,

            description: description,

            solution: solution,

            status: "Under Review",

            submittedDate: new Date().toLocaleDateString("en-GB")

        };


        // Add feedback
        feedbackList.push(feedback);


        // Save feedback
        localStorage.setItem(
            "campusLoopFeedback",
            JSON.stringify(feedbackList)
        );


        alert("Feedback submitted successfully!");


        // Go to My Feedback
        window.location.href = "my-feedback.html";

    });
}


// ==========================================
// MY FEEDBACK
// ==========================================

const myFeedbackList =
    document.getElementById("myFeedbackList");

if (myFeedbackList && document.body.dataset.serverPhase4 !== "true") {

    const currentUser =
        localStorage.getItem("campusLoopCurrentUser");

    if (!currentUser) {

        window.location.href = "login.html";

    } else {

        const user = JSON.parse(currentUser);

        const feedbackList =
            JSON.parse(
                localStorage.getItem("campusLoopFeedback")
            ) || [];


        // Show only the logged-in student's feedback
        const myFeedback =
            feedbackList.filter(function (feedback) {

                return feedback.username === user.username;

            });


        if (myFeedback.length === 0) {

            myFeedbackList.innerHTML = `

                <div class="feedback-card">

                    <h3>No feedback submitted yet</h3>

                    <p class="feedback-details">
                        You have not submitted any feedback or suggestions.
                    </p>

                    <a href="feedback.html" class="form-submit">
                        Submit Feedback
                    </a>

                </div>

            `;

        } else {

            myFeedbackList.innerHTML = "";


            // Newest first
            [...myFeedback]
                .reverse()
                .forEach(function (feedback) {

                    let statusClass = "review";

                    if (feedback.status === "In Progress") {
                        statusClass = "progress";
                    }

                    if (feedback.status === "Resolved") {
                        statusClass = "resolved";
                    }


                    const card =
                        document.createElement("div");

                    card.className = "feedback-card";


                    card.innerHTML = `

                        <div class="feedback-header">

                            <div>

                                <h3>
                                    ${feedback.title}
                                </h3>

                            </div>

                            <span class="status ${statusClass}">
                                ${feedback.status}
                            </span>

                        </div>


                        <div class="feedback-details">

                            <p>
                                <strong>Type:</strong>
                                ${feedback.feedbackType}
                            </p>

                            <p>
                                <strong>Category:</strong>
                                ${feedback.category}
                            </p>

                            <p>
                                <strong>Priority:</strong>
                                ${feedback.priority}
                            </p>

                            <p>
                                <strong>Submitted:</strong>
                                ${feedback.submittedDate}
                            </p>

                            <p>
                                <strong>Description:</strong>
                                ${feedback.description}
                            </p>

                            ${
                                feedback.solution
                                ?
                                `
                                <p>
                                    <strong>
                                        Suggested Solution:
                                    </strong>

                                    ${feedback.solution}
                                </p>
                                `
                                :
                                ""
                            }


                            ${
                                feedback.adminResponse
                                ?
                                `
                                <p>
                                    <strong>
                                        Admin Response:
                                    </strong>

                                    ${feedback.adminResponse}
                                </p>
                                `
                                :
                                `
                                <p>
                                    <strong>
                                        Admin Response:
                                    </strong>

                                    Waiting for review.
                                </p>
                                `
                            }

                        </div>


                        <!-- Status Timeline -->
                        <div class="timeline">

                            <div class="timeline-item">

                                <h4>
                                    Feedback Submitted
                                </h4>

                                <p>
                                    ${feedback.submittedDate}
                                </p>

                            </div>


                            <div class="timeline-item">

                                <h4>
                                    Current Status
                                </h4>

                                <p>
                                    ${feedback.status}
                                </p>

                            </div>


                            ${
                                feedback.status === "Resolved"
                                ?
                                `
                                <div class="timeline-item">

                                    <h4>
                                        Resolution Completed
                                    </h4>

                                    <p>
                                        Your feedback has been marked
                                        as resolved by the administrator.
                                    </p>

                                </div>
                                `
                                :
                                ""
                            }

                        </div>

                    `;


                    myFeedbackList.appendChild(card);

                });

        }

    }
}


// ==========================================
// ADMIN DASHBOARD
// ==========================================

const adminTotalFeedback =
    document.getElementById("adminTotalFeedback");

if (adminTotalFeedback && document.body.dataset.serverPhase4 !== "true") {

    // Check admin login
    const adminLoggedIn =
        localStorage.getItem("campusLoopAdminLoggedIn");

    if (adminLoggedIn !== "true") {

        window.location.href = "admin-login.html";

    } else {

        // Get feedback submitted by students
        const feedbackList =
            JSON.parse(
                localStorage.getItem("campusLoopFeedback")
            ) || [];


        // Count feedback
        const total = feedbackList.length;

        const review =
            feedbackList.filter(function (feedback) {
                return feedback.status === "Under Review";
            }).length;
        // Admin notification for pending feedback
        if (review > 0) {
            const feedbackMessage =
                review === 1
                    ? "item is"
                    : "items are";

            alert(
                "Admin Notification\n\nYou have " +
                review + " pending feedback " + feedbackMessage +
                " waiting for review. Please check the Feedback Management page."
            );
        }

        const progress =
            feedbackList.filter(function (feedback) {
                return feedback.status === "In Progress";
            }).length;

        const resolved =
            feedbackList.filter(function (feedback) {
                return feedback.status === "Resolved";
            }).length;


        // Display statistics
        document.getElementById(
            "adminTotalFeedback"
        ).textContent = total;

        document.getElementById(
            "adminReviewFeedback"
        ).textContent = review;

        document.getElementById(
            "adminProgressFeedback"
        ).textContent = progress;

        document.getElementById(
            "adminResolvedFeedback"
        ).textContent = resolved;


        // Recent feedback
        const recentContainer =
            document.getElementById("adminRecentFeedback");


        if (feedbackList.length === 0) {

            recentContainer.innerHTML = `

                <div class="recent-empty">

                    <p>
                        No feedback has been submitted yet.
                    </p>

                </div>

            `;

        } else {

            recentContainer.innerHTML = "";


            // Show newest feedback first
            const recentFeedback =
                [...feedbackList]
                .reverse()
                .slice(0, 5);


            recentFeedback.forEach(function (feedback) {

                let statusClass = "review";

                if (feedback.status === "In Progress") {
                    statusClass = "progress";
                }

                if (feedback.status === "Resolved") {
                    statusClass = "resolved";
                }


                const item =
                    document.createElement("div");

                item.className = "recent-item";


                item.innerHTML = `

                    <div>

                        <strong>
                            ${feedback.title}
                        </strong>

                        <span>
                            ${feedback.category}
                            Â·
                            ${feedback.priority}
                            Â·
                            ${feedback.submittedDate}
                        </span>

                    </div>

                    <span class="status ${statusClass}">
                        ${feedback.status}
                    </span>

                `;


                recentContainer.appendChild(item);

            });

        }

    }
}


// ==========================================
// ADMIN FEEDBACK MANAGEMENT
// ==========================================

const adminFeedbackList =
    document.getElementById("adminFeedbackList");

if (adminFeedbackList && document.body.dataset.serverPhase4 !== "true") {

    const adminLoggedIn =
        localStorage.getItem("campusLoopAdminLoggedIn");

    if (adminLoggedIn !== "true") {

        window.location.href = "admin-login.html";

    } else {

        const statusFilter =
            document.getElementById("statusFilter");

        const categoryFilter =
            document.getElementById("categoryFilter");


        function displayAdminFeedback() {

            const feedbackList =
                JSON.parse(
                    localStorage.getItem("campusLoopFeedback")
                ) || [];


            const selectedStatus =
                statusFilter.value;

            const selectedCategory =
                categoryFilter.value;


            const filteredFeedback =
                feedbackList.filter(function (feedback) {

                    const statusMatches =
                        selectedStatus === "All" ||
                        feedback.status === selectedStatus;

                    const categoryMatches =
                        selectedCategory === "All" ||
                        feedback.category === selectedCategory;

                    return statusMatches && categoryMatches;

                });


            adminFeedbackList.innerHTML = "";


            if (filteredFeedback.length === 0) {

                adminFeedbackList.innerHTML = `

                    <div class="feedback-card">

                        <h3>No matching feedback</h3>

                        <p class="feedback-details">
                            There are no submissions matching
                            the selected filters.
                        </p>

                    </div>

                `;

                return;
            }


            // Newest feedback first
            [...filteredFeedback]
                .reverse()
                .forEach(function (feedback) {

                    let statusClass = "review";

                    if (feedback.status === "In Progress") {
                        statusClass = "progress";
                    }

                    if (feedback.status === "Resolved") {
                        statusClass = "resolved";
                    }


                    const card =
                        document.createElement("div");

                    card.className = "feedback-card";


                    card.innerHTML = `

                        <div class="feedback-header">

                            <div>

                                <h3>
                                    ${feedback.title}
                                </h3>

                            </div>

                            <span class="status ${statusClass}">
                                ${feedback.status}
                            </span>

                        </div>


                        <div class="feedback-details">

                            <p>
                                <strong>Student:</strong>
                                ${feedback.username}
                            </p>

                            <p>
                                <strong>Student ID:</strong>
                                ${feedback.studentId}
                            </p>

                            <p>
                                <strong>Type:</strong>
                                ${feedback.feedbackType}
                            </p>

                            <p>
                                <strong>Category:</strong>
                                ${feedback.category}
                            </p>

                            <p>
                                <strong>Priority:</strong>
                                ${feedback.priority}
                            </p>

                            <p>
                                <strong>Submitted:</strong>
                                ${feedback.submittedDate}
                            </p>

                            <p>
                                <strong>Description:</strong>
                                ${feedback.description}
                            </p>

                            ${
                                feedback.solution
                                ?
                                `
                                <p>
                                    <strong>
                                        Suggested Solution:
                                    </strong>

                                    ${feedback.solution}
                                </p>
                                `
                                :
                                ""
                            }

                        </div>


                        <!-- Admin Controls -->
                        <div class="admin-controls">

                            <div class="form-group">

                                <label>
                                    Update Status
                                </label>

                                <select class="admin-status">

                                    <option value="Under Review"
                                        ${feedback.status === "Under Review" ? "selected" : ""}>
                                        Under Review
                                    </option>

                                    <option value="In Progress"
                                        ${feedback.status === "In Progress" ? "selected" : ""}>
                                        In Progress
                                    </option>

                                    <option value="Resolved"
                                        ${feedback.status === "Resolved" ? "selected" : ""}>
                                        Resolved
                                    </option>

                                </select>

                            </div>


                            <div class="form-group">

                                <label>
                                    Admin Response
                                </label>

                                <textarea
                                    class="admin-response"
                                    placeholder="Enter action taken or response..."
                                >${feedback.adminResponse || ""}</textarea>

                            </div>


                            <button
                                class="form-submit update-feedback-btn">

                                Update Feedback

                            </button>

                        </div>

                    `;


                    // Update button
                    const updateButton =
                        card.querySelector(
                            ".update-feedback-btn"
                        );


                    updateButton.addEventListener(
                        "click",
                        function () {

                            const newStatus =
                                card.querySelector(
                                    ".admin-status"
                                ).value;

                            const adminResponse =
                                card.querySelector(
                                    ".admin-response"
                                ).value.trim();


                            // Find original feedback
                            const allFeedback =
                                JSON.parse(
                                    localStorage.getItem(
                                        "campusLoopFeedback"
                                    )
                                ) || [];


                            const feedbackIndex =
                                allFeedback.findIndex(
                                    function (item) {

                                        return item.id === feedback.id;

                                    }
                                );


                            if (feedbackIndex === -1) {

                                alert(
                                    "Feedback could not be found."
                                );

                                return;
                            }


                            // Update status
                            allFeedback[feedbackIndex].status =
                                newStatus;


                            // Update admin response
                            allFeedback[feedbackIndex].adminResponse =
                                adminResponse;


                            // Save updated feedback
                            localStorage.setItem(
                                "campusLoopFeedback",
                                JSON.stringify(allFeedback)
                            );


                            alert(
                                "Feedback updated successfully!"
                            );


                            // Refresh list
                            displayAdminFeedback();

                        }
                    );


                    adminFeedbackList.appendChild(card);

                });

        }


        // Initial display
        displayAdminFeedback();


        // Filter changes
        statusFilter.addEventListener(
            "change",
            displayAdminFeedback
        );

        categoryFilter.addEventListener(
            "change",
            displayAdminFeedback
        );

    }
}


// ==========================================
// STUDENT ANALYTICS
// ==========================================

const reviewBar =
    document.getElementById("reviewBar");

if (reviewBar && document.body.dataset.serverPhase4 !== "true") {

    const currentUser =
        localStorage.getItem("campusLoopCurrentUser");

    if (!currentUser) {

        window.location.href = "login.html";

    } else {

        const user = JSON.parse(currentUser);

        // Get all feedback
        const allFeedback =
            JSON.parse(
                localStorage.getItem("campusLoopFeedback")
            ) || [];


        // Only show current student's feedback
        const feedbackList =
            allFeedback.filter(function (feedback) {

                return feedback.username === user.username;

            });


        // ======================================
        // STATUS COUNTS
        // ======================================

        const total =
            feedbackList.length;

        const review =
            feedbackList.filter(function (feedback) {

                return feedback.status === "Under Review";

            }).length;

        const progress =
            feedbackList.filter(function (feedback) {

                return feedback.status === "In Progress";

            }).length;

        const resolved =
            feedbackList.filter(function (feedback) {

                return feedback.status === "Resolved";

            }).length;


        // ======================================
        // SUMMARY CARDS
        // ======================================

        document.getElementById(
            "totalFeedback"
        ).textContent = total;

        document.getElementById(
            "reviewFeedback"
        ).textContent = review;

        document.getElementById(
            "progressFeedback"
        ).textContent = progress;

        document.getElementById(
            "resolvedFeedback"
        ).textContent = resolved;


        // ======================================
        // PERCENTAGES
        // ======================================

        let reviewPercent = 0;
        let progressPercent = 0;
        let resolvedPercent = 0;


        if (total > 0) {

            reviewPercent =
                Math.round((review / total) * 100);

            progressPercent =
                Math.round((progress / total) * 100);

            resolvedPercent =
                Math.round((resolved / total) * 100);
        }


        // Display percentages
        document.getElementById(
            "reviewPercent"
        ).textContent = reviewPercent + "%";

        document.getElementById(
            "progressPercent"
        ).textContent = progressPercent + "%";

        document.getElementById(
            "resolvedPercent"
        ).textContent = resolvedPercent + "%";


        // ======================================
        // STATUS BARS
        // ======================================

        document.getElementById(
            "reviewBar"
        ).style.width = reviewPercent + "%";

        document.getElementById(
            "progressBar"
        ).style.width = progressPercent + "%";

        document.getElementById(
            "resolvedBar"
        ).style.width = resolvedPercent + "%";


        // ======================================
        // UNRESOLVED TREND
        // ======================================

        const trendArrow =
            document.getElementById("trendArrow");

        const trendText =
            document.getElementById("trendText");

        const trendDescription =
            document.getElementById("trendDescription");


        const unresolved =
            review + progress;


        if (total === 0) {

            trendArrow.textContent = "â€”";

            trendText.textContent =
                "No data available";

            trendDescription.textContent =
                "Trend information will appear when feedback data is available.";

        } else if (unresolved === 0) {

            trendArrow.textContent = "â†“";

            trendText.textContent =
                "All feedback resolved";

            trendDescription.textContent =
                "You currently have no unresolved feedback.";

        } else {

            trendArrow.textContent = "â†’";

            trendText.textContent =
                unresolved + " unresolved feedback";

            trendDescription.textContent =
                "These submissions are still under review or in progress.";

        }


        // ======================================
        // CATEGORY ANALYSIS
        // ======================================

        const categoryChart =
            document.getElementById("categoryChart");


        if (feedbackList.length === 0) {

            categoryChart.innerHTML = `

                <p class="empty-message">
                    No feedback data available yet.
                </p>

            `;

        } else {

            const categories = {};


            feedbackList.forEach(function (feedback) {

                if (!categories[feedback.category]) {

                    categories[feedback.category] = 0;
                }

                categories[feedback.category]++;

            });


            categoryChart.innerHTML = "";


            Object.keys(categories)
                .forEach(function (category) {

                    const count =
                        categories[category];

                    const percentage =
                        Math.round(
                            (count / total) * 100
                        );


                    const row =
                        document.createElement("div");

                    row.className = "chart-row";


                    row.innerHTML = `

                        <span>
                            ${category}
                        </span>

                        <div class="chart-bar">

                            <div
                                class="chart-fill"
                                style="width: ${percentage}%">
                            </div>

                        </div>

                        <strong>
                            ${count}
                        </strong>

                    `;


                    categoryChart.appendChild(row);

                });

        }

    }
}


// ==========================================
// LOGOUT
// ==========================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", function () {

        localStorage.removeItem("campusLoopLoggedIn");
        localStorage.removeItem("campusLoopCurrentUser");

    });
}


const adminLogoutBtn =
    document.getElementById("adminLogoutBtn");

if (adminLogoutBtn) {

    adminLogoutBtn.addEventListener("click", function () {

        localStorage.removeItem("campusLoopAdminLoggedIn");

    });
}


// ==========================================
// STUDENT PAGE ACCESS PROTECTION
// ==========================================

const studentPages = [
    "dashboard.html",
    "feedback.html",
    "my-feedback.html",
    "analytics.html"
];

const currentPage =
    window.location.pathname
        .split("/")
        .pop();

if (studentPages.includes(currentPage)
        && document.body.dataset.serverPhase4 !== "true") {

    const loggedIn =
        localStorage.getItem("campusLoopLoggedIn");

    if (loggedIn !== "true") {

        window.location.href = "login.html";

    }
}


})();
