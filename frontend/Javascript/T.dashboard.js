
(function () {
    "use strict";

    // Add the confirmed backend URL when the team verifies it.
    const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
    const PAGE_LIMIT = 20;

    const ACTIVE_JOB_STATUSES = [
        "BOOKED",
        "DIAGNOSED",
        "PARTS_ORDERED",
        "REPAIRING",
        "AWAITING_APPROVAL",
        "READY"
    ];

    const state = {
        user: null,
        technician: null,
        requests: [],
        jobs: [],
        notifications: [],
        claims: []
    };

    const selectors = {
        welcomeHeading: ".welcome-section h1",
        profileButton: ".profile-avatar",
        notificationButton: ".notification-button",
        alert: ".customer-alert",
        alertTitle: ".alert-title",
        alertDescription: ".alert-description",
        alertButton: ".alert-button",
        statCards: ".stat-card",
        activeJobCard: ".active-job-card",
        matchingRequests: ".matching-requests-section"
    };

    function getAccessToken() {
        if (window.REPAIRHUB_ACCESS_TOKEN) {
            return window.REPAIRHUB_ACCESS_TOKEN;
        }

        const possibleKeys = [
            "accessToken",
            "access_token",
            "repairhub_access_token",
            "repairHubToken",
            "token"
        ];

        for (const key of possibleKeys) {
            const token =
                localStorage.getItem(key) ||
                sessionStorage.getItem(key);

            if (token) return token;
        }

        return null;
    }

    function showMessage(message, type) {
        let notice = document.querySelector(".dashboard-api-message");

        if (!notice) {
            notice = document.createElement("div");
            notice.className = "dashboard-api-message";

            notice.style.padding = "12px";
            notice.style.margin = "12px 0";
            notice.style.borderRadius = "8px";
            notice.style.fontSize = "14px";

            const dashboard = document.querySelector(
                ".technician-dashboard"
            );

            if (dashboard) {
                dashboard.prepend(notice);
            }
        }

        notice.textContent = message;

        notice.style.background =
            type === "error" ? "#FEE2E2" : "#EEF0FA";

        notice.style.color =
            type === "error" ? "#991B1B" : "#1B1B1B";
    }

    async function apiGet(endpoint) {
        const token = getAccessToken();

        if (!token) {
            throw new Error("No login token found. Please sign in first.");
        }

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                method: "GET",
                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        let result;

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {
            const errorMessage =
                result?.error?.message ||
                result?.message ||
                result?.error ||
                `Request failed with status ${response.status}`;

            const error = new Error(errorMessage);
            error.status = response.status;
            error.data = result;
            error.code = result?.error?.code;

            throw error;
        }

        return result?.data ?? result;
    }

    function getItems(response) {
        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.items)) {
            return response.items;
        }

        if (Array.isArray(response?.data?.items)) {
            return response.data.items;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        return [];
    }

    function getUserName() {
        const name =
            state.user?.fullName ||
            state.user?.name ||
            state.technician?.fullName ||
            "Technician";

        return String(name).split(" ")[0];
    }

    function getRequestId(item) {
        return (
            item?.id ||
            item?.requestId ||
            ""
        );
    }

    function getJobId(item) {
        return (
            item?.id ||
            item?.jobId ||
            ""
        );
    }

    function getRequestTitle(request) {
        const device =
            request?.deviceName ||
            request?.deviceModel ||
            request?.device ||
            "Repair request";

        const issue =
            request?.issue ||
            request?.problem ||
            request?.description ||
            "";

        const location =
            request?.serviceArea?.name ||
            request?.serviceArea ||
            request?.location ||
            "";

        return [device, issue, location]
            .filter(Boolean)
            .join(" · ");
    }

    function getJobTitle(job) {
        return (
            job?.title ||
            job?.deviceName ||
            job?.deviceModel ||
            job?.serviceName ||
            "Repair job"
        );
    }

    function getJobLocation(job) {
        return (
            job?.workshopAddress ||
            job?.address ||
            job?.serviceArea?.name ||
            job?.serviceArea ||
            ""
        );
    }

    function getJobStatus(job) {
        return job?.status || "UNKNOWN";
    }

    function formatStatus(status) {
        return String(status)
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, letter => letter.toUpperCase());
    }

    function getNotificationText(notification) {
        return (
            notification?.message ||
            notification?.title ||
            notification?.description ||
            "You have a new notification."
        );
    }

    function getNotificationRequestId(notification) {
        return (
            notification?.payload?.requestId ||
            notification?.requestId ||
            null
        );
    }

    function notificationLink(notification) {
        const requestId = getNotificationRequestId(notification);

        if (requestId) {
            return `T.repair-request.html?id=${encodeURIComponent(requestId)}`;
        }

        return "T.repair-request.html";
    }

    function formatDate(dateValue) {
        if (!dateValue) return "New repair request";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "New repair request";
        }

        return `Received ${date.toLocaleDateString()}`;
    }

    function renderWelcome() {
        const heading = document.querySelector(
            selectors.welcomeHeading
        );

        if (heading) {
            heading.childNodes[0].textContent =
                `Hello, ${getUserName()}. `;
        }
    }

    function renderStatistics() {
        const cards = document.querySelectorAll(
            selectors.statCards
        );

        if (cards.length < 3) return;

        const activeJobs = state.jobs.filter(job => {
            return ACTIVE_JOB_STATUSES.includes(
                String(getJobStatus(job)).toUpperCase()
            );
        });

        cards[0].querySelector("h2").textContent =
            activeJobs.length;

        cards[1].querySelector("h2").textContent =
            state.requests.length;

        cards[2].querySelector("h2").textContent =
            state.claims.length;
    }

    function renderAlert() {
        const alert = document.querySelector(selectors.alert);
        const title = document.querySelector(selectors.alertTitle);
        const description = document.querySelector(
            selectors.alertDescription
        );
        const button = document.querySelector(selectors.alertButton);

        if (!alert || !title || !description || !button) return;

        const notification = state.notifications.find(item => {
            return Boolean(getNotificationRequestId(item));
        });

        if (!notification) {
            alert.hidden = true;
            return;
        }

        alert.hidden = false;

        title.textContent = getNotificationText(notification);

        description.textContent =
            notification?.payload?.description ||
            notification?.description ||
            "You have a new update.";

        button.href = notificationLink(notification);
    }

    function renderActiveJob() {
        const card = document.querySelector(
            selectors.activeJobCard
        );

        if (!card) return;

        const activeJob = state.jobs.find(job => {
            return ACTIVE_JOB_STATUSES.includes(
                String(getJobStatus(job)).toUpperCase()
            );
        });

        if (!activeJob) {
            card.hidden = true;
            return;
        }

        card.hidden = false;

        const heading = card.querySelector("h3");
        const location = card.querySelector(".job-location");
        const status = card.querySelector(".job-status");
        const button = card.querySelector(
            ".job-footer .primary-button"
        );

        const dueDetails = card.querySelector(".job-due");

        if (heading) {
            heading.textContent = getJobTitle(activeJob);
        }

        if (location) {
            location.textContent = getJobLocation(activeJob);
        }

        if (status) {
            status.textContent = formatStatus(
                getJobStatus(activeJob)
            );
        }

        // Do not display the hardcoded "Due Today" example.
        if (dueDetails) {
            dueDetails.hidden = true;
        }

        if (button) {
            const jobId = getJobId(activeJob);

            button.href = jobId
                ? `job-details.html?id=${encodeURIComponent(jobId)}`
                : "job-details.html";
        }
    }

    function renderRequests() {
        const section = document.querySelector(
            selectors.matchingRequests
        );

        if (!section) return;

        section.querySelectorAll(".request-card").forEach(card => {
            card.remove();
        });

        const oldMessage = section.querySelector(
            ".empty-requests-message"
        );

        if (oldMessage) {
            oldMessage.remove();
        }

        if (state.requests.length === 0) {
            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-requests-message";
            emptyMessage.textContent = "No new matching requests.";

            section.appendChild(emptyMessage);
            return;
        }

        state.requests.forEach(request => {
            const card = document.createElement("article");
            card.className = "request-card";

            const information = document.createElement("div");
            information.className = "request-information";

            const heading = document.createElement("h3");
            heading.textContent = getRequestTitle(request);

            const description = document.createElement("p");
            description.textContent = formatDate(
                request?.createdAt || request?.created_at
            );

            const button = document.createElement("a");
            button.className = "primary-button request-button";
            button.textContent = "View Request";

            const requestId = getRequestId(request);

            button.href = requestId
                ? `T.repair-request.html?id=${encodeURIComponent(requestId)}`
                : "T.repair-request.html";

            information.appendChild(heading);
            information.appendChild(description);

            card.appendChild(information);
            card.appendChild(button);

            section.appendChild(card);
        });
    }

    function renderNotificationCount() {
        const button = document.querySelector(
            selectors.notificationButton
        );

        if (!button) return;

        const unreadCount = state.notifications.filter(notification => {
            return (
                notification?.read === false ||
                notification?.isRead === false
            );
        }).length;

        button.setAttribute(
            "aria-label",
            unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
        );
    }

    function renderDashboard() {
        renderWelcome();
        renderStatistics();
        renderAlert();
        renderActiveJob();
        renderRequests();
        renderNotificationCount();
    }

    async function loadDashboard() {
        if (!API_BASE_URL) {
            showMessage(
                "The backend API URL has not been configured yet.",
                "error"
            );
            return;
        }

        if (!getAccessToken()) {
            showMessage(
                "No login token found. Please sign in first.",
                "error"
            );
            return;
        }

        showMessage("Loading dashboard data...", "info");

        const jobsEndpoint =
            `/jobs?page=1&limit=${PAGE_LIMIT}`;

        const results = await Promise.allSettled([
            apiGet("/auth/me"),
            apiGet(`/technicians/requests?page=1&limit=${PAGE_LIMIT}`),
            apiGet(jobsEndpoint),
            apiGet(`/notifications?page=1&limit=${PAGE_LIMIT}`),
            apiGet(`/claims?page=1&limit=${PAGE_LIMIT}`)
        ]);

        const errors = [];

        if (results[0].status === "fulfilled") {
            const userData = results[0].value;

            state.user =
                userData?.user ||
                userData;

            state.technician =
                userData?.technician ||
                null;
        } else {
            errors.push(results[0].reason);
        }

        if (results[1].status === "fulfilled") {
            state.requests = getItems(results[1].value);
        } else {
            errors.push(results[1].reason);
        }

        if (results[2].status === "fulfilled") {
            state.jobs = getItems(results[2].value);
        } else {
            errors.push(results[2].reason);
        }

        if (results[3].status === "fulfilled") {
            state.notifications = getItems(results[3].value);
        } else {
            errors.push(results[3].reason);
        }

        if (results[4].status === "fulfilled") {
            state.claims = getItems(results[4].value);
        } else {
            errors.push(results[4].reason);
        }

        renderDashboard();

        const notice = document.querySelector(
            ".dashboard-api-message"
        );

        if (errors.length === 0) {
            if (notice) notice.remove();
            return;
        }

        const notVerified = errors.some(error => {
            return error?.status === 403 &&
                error?.code === "NOT_VERIFIED";
        });

        const unauthorised = errors.some(error => {
            return error?.status === 401;
        });

        if (unauthorised) {
            showMessage(
                "Your session has expired or you are not logged in. Please sign in again.",
                "error"
            );
        } else if (notVerified) {
            showMessage(
                "Your technician account is awaiting admin verification. Technician requests are unavailable until approval.",
                "info"
            );
        } else {
            console.error("RepairHub dashboard API errors:", errors);

            showMessage(
                `Some dashboard information could not be loaded: ${errors[0].message}`,
                "error"
            );
        }
    }

    function setupNavigation() {
        const profileButton = document.querySelector(
            selectors.profileButton
        );

        if (profileButton) {
            profileButton.addEventListener("click", function () {
                window.location.href = "technician-profile.html";
            });
        }

        const notificationButton = document.querySelector(
            selectors.notificationButton
        );

        if (notificationButton) {
            notificationButton.addEventListener("click", function () {
                const notification = state.notifications.find(item => {
                    return Boolean(getNotificationRequestId(item));
                });

                if (notification) {
                    window.location.href =
                        notificationLink(notification);
                } else {
                    showMessage(
                        "There are no request notifications to display.",
                        "info"
                    );
                }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        setupNavigation();
        loadDashboard();
    });

})();
