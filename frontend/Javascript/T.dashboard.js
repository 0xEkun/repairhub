document.addEventListener("DOMContentLoaded", () => {
  console.log("RepairHub Technician Dashboard is connected!");

  const API_BASE_URL = (window.REPAIRHUB_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/$/, "");
  const ACTIVE_STATUSES = ["BOOKED", "DIAGNOSED", "PARTS_ORDERED", "REPAIRING", "AWAITING_APPROVAL", "READY"];
  const PAGE_LIMIT = 20;
  const tokenKeys = ["accessToken", "access_token", "repairhubAccessToken", "repairhub_access_token", "repairhub_token", "authToken", "token"];

  function getToken() {
    if (window.REPAIRHUB_ACCESS_TOKEN) return window.REPAIRHUB_ACCESS_TOKEN;

    for (const key of tokenKeys) {
      try {
        const token = localStorage.getItem(key) || sessionStorage.getItem(key);
        if (token) return token;
      } catch (error) {
        console.warn("Could not read the access token:", error);
        return null;
      }
    }

    return null;
  }

  const accessToken = getToken();
  const now = Date.now();

  // mock data follows the API response structures
  const mock = {
    me: {
      user: {
        id: "tech-001",
        role: "TECHNICIAN",
        email: "emeka@example.com",
        fullName: "Emeka",
        phone: "+2348012345678",
        createdAt: new Date(now - 30 * 86400000).toISOString()
      },
      technician: {
        workshopAddress: "Yaba, Lagos",
        categories: [{ id: "category-phones", name: "Phones and tablets", slug: "phones-tablets" }],
        serviceAreas: [{ id: "area-yaba", name: "Yaba", city: "Lagos" }],
        brands: ["Apple", "Samsung"],
        verificationStatus: "APPROVED",
        rejectionReason: null,
        documents: []
      }
    },

    requests: {
      items: [
        {
          id: "request-001",
          category: { id: "category-phones", name: "Phones and tablets", slug: "phones-tablets" },
          serviceArea: { id: "area-ajah", name: "Ajah", city: "Lagos" },
          deviceBrand: "iPhone",
          deviceModel: "13",
          description: "Cracked screen",
          serviceMode: "HOME_VISIT",
          preferredTime: null,
          photos: [],
          quoteDeadline: new Date(now + 36 * 3600000).toISOString(),
          myQuote: null,
          createdAt: new Date(now - 12 * 60000).toISOString()
        },
        {
          id: "request-002",
          category: { id: "category-appliances", name: "Home appliances", slug: "home-appliances" },
          serviceArea: { id: "area-lekki", name: "Lekki", city: "Lagos" },
          deviceBrand: "Samsung",
          deviceModel: "Washing machine",
          description: "Not draining",
          serviceMode: "HOME_VISIT",
          preferredTime: null,
          photos: [],
          quoteDeadline: new Date(now + 35 * 3600000).toISOString(),
          myQuote: null,
          createdAt: new Date(now - 38 * 60000).toISOString()
        },
        {
          id: "request-003",
          category: { id: "category-computers", name: "Laptops and computers", slug: "laptops-computers" },
          serviceArea: { id: "area-ikeja", name: "Ikeja", city: "Lagos" },
          deviceBrand: "HP",
          deviceModel: "Laptop",
          description: "Screen replacement",
          serviceMode: "DROP_OFF",
          preferredTime: null,
          photos: [],
          quoteDeadline: new Date(now + 34 * 3600000).toISOString(),
          myQuote: null,
          createdAt: new Date(now - 45 * 60000).toISOString()
        },
        {
          id: "request-004",
          category: { id: "category-phones", name: "Phones and tablets", slug: "phones-tablets" },
          serviceArea: { id: "area-yaba", name: "Yaba", city: "Lagos" },
          deviceBrand: "Tecno",
          deviceModel: "Camon",
          description: "Charging problem",
          serviceMode: "DROP_OFF",
          preferredTime: null,
          photos: [],
          quoteDeadline: new Date(now + 33 * 3600000).toISOString(),
          myQuote: null,
          createdAt: new Date(now - 60 * 60000).toISOString()
        },
        {
          id: "request-005",
          category: { id: "category-appliances", name: "Home appliances", slug: "home-appliances" },
          serviceArea: { id: "area-surulere", name: "Surulere", city: "Lagos" },
          deviceBrand: "LG",
          deviceModel: "Refrigerator",
          description: "Not cooling",
          serviceMode: "HOME_VISIT",
          preferredTime: null,
          photos: [],
          quoteDeadline: new Date(now + 32 * 3600000).toISOString(),
          myQuote: null,
          createdAt: new Date(now - 2 * 3600000).toISOString()
        }
      ],
      meta: { page: 1, limit: PAGE_LIMIT, total: 5 }
    },

    jobs: {
      items: [
        {
          id: "job-001",
          status: "REPAIRING",
          deviceBrand: "iPhone",
          deviceModel: "13 Screen Repair",
          otherPartyName: "Ada Obi",
          scheduledAt: new Date(now).toISOString(),
          total: 78500,
          warrantyEndsAt: null,
          prompt: null
        },
        {
          id: "job-002",
          status: "BOOKED",
          deviceBrand: "Samsung",
          deviceModel: "Battery Replacement",
          otherPartyName: "John Musa",
          scheduledAt: new Date(now + 86400000).toISOString(),
          total: 42000,
          warrantyEndsAt: null,
          prompt: null
        },
        {
          id: "job-003",
          status: "DIAGNOSED",
          deviceBrand: "HP",
          deviceModel: "Laptop Keyboard Repair",
          otherPartyName: "Grace Okafor",
          scheduledAt: new Date(now + 2 * 86400000).toISOString(),
          total: 35000,
          warrantyEndsAt: null,
          prompt: null
        }
      ],
      meta: { page: 1, limit: PAGE_LIMIT, total: 3 }
    },

    notifications: {
      items: [{
        id: "notification-001",
        type: "PRICE_CHANGE",
        payload: {
          title: "1 customer needs your answer",
          message: "Price change on iPhone 13 · ₦8,000 added",
          requestId: "request-001"
        },
        readAt: null,
        createdAt: new Date(now - 5 * 60000).toISOString()
      }],
      meta: { page: 1, limit: PAGE_LIMIT, total: 1, unreadCount: 1 }
    },

    claims: {
      items: [{
        id: "claim-001",
        jobId: "job-001",
        status: "OPEN",
        description: "Customer reported an issue after the repair.",
        photos: [],
        respondBy: new Date(now + 86400000).toISOString(),
        declineReason: null,
        outcome: null,
        createdAt: new Date(now - 3600000).toISOString()
      }],
      meta: { page: 1, limit: PAGE_LIMIT, total: 1 }
    }
  };

  async function apiGet(endpoint) {
    if (!accessToken) throw new Error("No access token. Using mock data.");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        signal: controller.signal
      });

      const text = await response.text();
      let body = {};

      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          throw new Error(`The API response for ${endpoint} was not valid JSON.`);
        }
      }

      if (!response.ok || body.success === false) {
        const error = new Error(body?.error?.message || body?.message || `Request failed: ${response.status}`);
        error.status = response.status;
        throw error;
      }

      return Object.prototype.hasOwnProperty.call(body, "data") ? body.data : body;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function loadData(name, endpoint, fallback) {
    if (!accessToken) {
      console.info(`[RepairHub] ${name}: using mock data (no access token).`);
      return { data: fallback, source: "mock" };
    }

    try {
      const data = await apiGet(endpoint);
      console.info(`[RepairHub] ${name}: loaded from API.`);
      return { data, source: "api" };
    } catch (error) {
      console.warn(`[RepairHub] ${name}: using mock data.`, error.message);
      return { data: fallback, source: "mock", error };
    }
  }

  function getItems(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data?.items)) return data.data.items;
    return [];
  }

  const welcomeHeading = document.querySelector(".welcome-section h1");
  const profileAvatar = document.querySelector(".profile-avatar");
  const notificationButton = document.querySelector(".notification-button");
  const alertCard = document.querySelector(".customer-alert");
  const alertTitle = document.querySelector(".alert-title");
  const alertDescription = document.querySelector(".alert-description");
  const alertButton = document.querySelector(".alert-button");
  const statCards = document.querySelectorAll(".stat-card");
  const activeJobCard = document.querySelector(".active-job-card");
  const requestCards = document.querySelectorAll(".request-card");

  let data = {
    user: mock.me.user,
    technician: mock.me.technician,
    requests: mock.requests.items,
    jobs: mock.jobs.items,
    notifications: mock.notifications.items,
    claims: mock.claims.items
  };

  let notificationPopup = null;
  let profilePopup = null;
  let openPopup = null;

  function formatStatus(status) {
    const labels = {
      BOOKED: "Booked",
      DIAGNOSED: "Diagnosed",
      PARTS_ORDERED: "Parts ordered",
      REPAIRING: "In progress",
      AWAITING_APPROVAL: "Awaiting approval",
      READY: "Ready",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled"
    };
    return labels[status] || String(status || "Status unavailable").replaceAll("_", " ");
  }

  function timeAgo(value) {
    if (!value) return "Recently received";
    const date = new Date(value).getTime();
    if (!Number.isFinite(date)) return "Recently received";

    const minutes = Math.max(0, Math.floor((Date.now() - date) / 60000));
    if (minutes < 1) return "Received just now";
    if (minutes < 60) return `Received ${minutes} min ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Received ${hours} hour${hours === 1 ? "" : "s"} ago`;

    const days = Math.floor(hours / 24);
    return `Received ${days} day${days === 1 ? "" : "s"} ago`;
  }

  function dueDate(value) {
    if (!value) return "Date not set";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date not set";

    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";

    return date.toLocaleDateString("en-NG", {
      weekday: "long",
      day: "numeric",
      month: "short"
    });
  }

  function requestTitle(request) {
    const device = [request.deviceBrand, request.deviceModel].filter(Boolean).join(" ");

    return [
      device,
      request.description || request.category?.name,
      request.serviceArea?.name
    ].filter(Boolean).join(" · ") || "Repair request";
  }

  function notificationTitle(item) {
    return item?.payload?.title || item?.payload?.heading ||
      (item?.type ? String(item.type).replaceAll("_", " ") : "New notification");
  }

  function notificationMessage(item) {
    return item?.payload?.message || item?.payload?.description ||
      item?.payload?.body || "Open notifications to view the details.";
  }

  function notificationLink(item) {
    if (item?.payload?.jobId) {
      return `job-details.html?id=${encodeURIComponent(item.payload.jobId)}`;
    }

    if (item?.payload?.requestId) {
      return `repair-request.html?id=${encodeURIComponent(item.payload.requestId)}`;
    }

    return null;
  }

  function renderWelcome() {
    const fullName = data.user?.fullName || "Technician";
    const firstName = fullName.trim().split(/\s+/)[0] || "Technician";

    if (welcomeHeading) {
      const nameSlot = welcomeHeading.querySelector(".technician-name, [data-technician-name]");

      if (nameSlot) {
        nameSlot.textContent = firstName;
      } else {
        const textNode = Array.from(welcomeHeading.childNodes).find(node =>
          node.nodeType === Node.TEXT_NODE && node.textContent.includes("Hello")
        );

        if (textNode) textNode.textContent = `Hello, ${firstName}.`;
      }
    }

    if (profileAvatar) {
      profileAvatar.textContent = firstName.charAt(0).toUpperCase();
      profileAvatar.setAttribute("aria-label", `Open ${fullName}'s profile`);
      profileAvatar.title = fullName;
    }

    const verification = document.querySelector(".verification-status, [data-verification-status]");

    if (verification && data.technician?.verificationStatus) {
      verification.textContent = data.technician.verificationStatus.replaceAll("_", " ");
    }
  }

  function renderStats() {
    const activeJobs = data.jobs.filter(job => ACTIVE_STATUSES.includes(job.status)).length;

    const counts = {
      "active job": activeJobs,
      "new request": data.requests.length,
      claim: data.claims.length
    };

    statCards.forEach(card => {
      const label = card.textContent.toLowerCase();
      const key = Object.keys(counts).find(item => label.includes(item));

      if (!key) return;

      const number = Array.from(
        card.querySelectorAll(".stat-number, .stat-value, strong, h2, h3, p, span")
      ).find(element => /^\d+$/.test(element.textContent.trim()));

      if (number) number.textContent = counts[key];
    });
  }

  function renderAlert() {
    const item = data.notifications.find(notification => !notification.readAt) || data.notifications[0];

    if (!item) {
      if (alertTitle) alertTitle.textContent = "You're all caught up";
      if (alertDescription) alertDescription.textContent = "You have no new notifications.";
      if (alertButton) alertButton.hidden = true;
      return;
    }

    if (alertTitle) alertTitle.textContent = notificationTitle(item);
    if (alertDescription) alertDescription.textContent = notificationMessage(item);

    if (alertButton) {
      alertButton.hidden = false;

      const link = notificationLink(item);

      if (link && alertButton.tagName === "A") {
        alertButton.href = link;
      } else if (link) {
        alertButton.onclick = () => {
          window.location.href = link;
        };
      }
    }

    if (alertCard) alertCard.dataset.notificationId = item.id || "";
  }

  function renderActiveJob() {
    if (!activeJobCard) return;

    const job = data.jobs.find(item => ACTIVE_STATUSES.includes(item.status));

    const title = activeJobCard.querySelector(".job-main-details h3");
    const location = activeJobCard.querySelector(".job-location");
    const status = activeJobCard.querySelector(".job-status");
    const due = activeJobCard.querySelector(".job-due strong");
    const button = activeJobCard.querySelector(".job-footer .primary-button");

    if (!job) {
      if (title) title.textContent = "No active jobs yet";
      if (location) location.textContent = "New accepted jobs will appear here.";
      if (status) status.textContent = "No active job";
      if (button) button.hidden = true;
      return;
    }

    if (title) {
      title.textContent = [job.deviceBrand, job.deviceModel].filter(Boolean).join(" ") || "Repair job";
    }

    if (location) {
      location.textContent = job.otherPartyName
        ? `Customer: ${job.otherPartyName}`
        : "Customer details available in job details";
    }

    if (status) status.textContent = formatStatus(job.status);
    if (due) due.textContent = dueDate(job.scheduledAt);

    if (button) {
      button.hidden = false;

      const link = `job-details.html?id=${encodeURIComponent(job.id)}`;

      if (button.tagName === "A") {
        button.href = link;
      } else {
        button.onclick = () => {
          window.location.href = link;
        };
      }
    }
  }

  function renderRequests() {
    requestCards.forEach((card, index) => {
      const request = data.requests[index];

      const title = card.querySelector(".request-information h3");
      const received = card.querySelector(".request-information p");
      const button = card.querySelector(".request-button");

      if (!request) {
        card.hidden = true;
        return;
      }

      card.hidden = false;

      if (title) title.textContent = requestTitle(request);
      if (received) received.textContent = timeAgo(request.createdAt);

      if (button) {
        const link = `repair-request.html?id=${encodeURIComponent(request.id)}`;

        if (button.tagName === "A") {
          button.href = link;
        } else {
          button.onclick = () => {
            window.location.href = link;
          };
        }
      }
    });
  }

  function makePopup(id, title) {
    const popup = document.createElement("div");

    popup.id = id;
    popup.className = "dashboard-popup";
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-modal", "false");

    const heading = document.createElement("h3");
    heading.className = "dashboard-popup-title";
    heading.textContent = title;

    popup.appendChild(heading);

    return popup;
  }

  function closePopups() {
    if (notificationPopup) notificationPopup.hidden = true;
    if (profilePopup) profilePopup.hidden = true;

    openPopup = null;

    if (notificationButton) notificationButton.setAttribute("aria-expanded", "false");
    if (profileAvatar) profileAvatar.setAttribute("aria-expanded", "false");
  }

  function togglePopup(popup, type) {
    if (!popup) return;

    if (openPopup === type && !popup.hidden) {
      closePopups();
      return;
    }

    closePopups();
    popup.hidden = false;
    openPopup = type;

    if (type === "notifications" && notificationButton) {
      notificationButton.setAttribute("aria-expanded", "true");
    }

    if (type === "profile" && profileAvatar) {
      profileAvatar.setAttribute("aria-expanded", "true");
    }
  }

  function renderNotificationPopup() {
    if (!notificationButton) return;

    if (!notificationPopup) {
      notificationPopup = makePopup("technician-notifications-popup", "Notifications");
      notificationButton.parentElement.appendChild(notificationPopup);
    }

    notificationPopup.querySelectorAll(
      ".dashboard-popup-item, .dashboard-popup-empty, .dashboard-popup-footer"
    ).forEach(element => element.remove());

    if (!data.notifications.length) {
      const empty = document.createElement("p");
      empty.className = "dashboard-popup-empty";
      empty.textContent = "You have no notifications.";
      notificationPopup.appendChild(empty);
    } else {
      data.notifications.slice(0, 5).forEach(item => {
        const row = document.createElement("div");
        row.className = "dashboard-popup-item";

        const title = document.createElement("p");
        title.className = "dashboard-popup-item-title";
        title.textContent = notificationTitle(item);

        const message = document.createElement("p");
        message.className = "dashboard-popup-item-message";
        message.textContent = notificationMessage(item);

        row.append(title, message);

        const link = notificationLink(item);

        if (link) {
          row.classList.add("is-clickable");
          row.tabIndex = 0;
          row.setAttribute("role", "link");

          row.addEventListener("click", () => {
            window.location.href = link;
          });

          row.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
              window.location.href = link;
            }
          });
        }

        notificationPopup.appendChild(row);
      });
    }

    const footer = document.createElement("p");
    footer.className = "dashboard-popup-footer";
    footer.textContent = `${data.notifications.length} notification(s)`;

    notificationPopup.appendChild(footer);
  }

  function renderProfilePopup() {
    if (!profileAvatar) return;

    if (!profilePopup) {
      profilePopup = makePopup("technician-profile-popup", "Technician profile");
      profileAvatar.parentElement.appendChild(profilePopup);
    }

    profilePopup.querySelectorAll(".dashboard-popup-item").forEach(element => element.remove());

    const details = [
      `Name: ${data.user?.fullName || "Technician"}`,
      `Email: ${data.user?.email || "Email unavailable"}`,
      `Verification: ${(data.technician?.verificationStatus || "Unavailable").replaceAll("_", " ")}`
    ];

    details.forEach(value => {
      const line = document.createElement("p");
      line.className = "dashboard-popup-item";
      line.textContent = value;
      profilePopup.appendChild(line);
    });
  }

  function setupPopups() {
    if (notificationButton) {
      notificationButton.setAttribute("aria-haspopup", "dialog");
      notificationButton.setAttribute("aria-expanded", "false");

      notificationButton.addEventListener("click", event => {
        event.stopPropagation();
        renderNotificationPopup();
        togglePopup(notificationPopup, "notifications");
      });
    }

    if (profileAvatar) {
      profileAvatar.setAttribute("aria-haspopup", "dialog");
      profileAvatar.setAttribute("aria-expanded", "false");

      if (!profileAvatar.hasAttribute("tabindex")) profileAvatar.tabIndex = 0;

      profileAvatar.addEventListener("click", event => {
        event.stopPropagation();
        renderProfilePopup();
        togglePopup(profilePopup, "profile");
      });

      profileAvatar.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          renderProfilePopup();
          togglePopup(profilePopup, "profile");
        }
      });
    }

    document.addEventListener("click", event => {
      const insidePopup = event.target.closest(".dashboard-popup");
      const onBell = notificationButton?.contains(event.target);
      const onAvatar = profileAvatar?.contains(event.target);

      if (!insidePopup && !onBell && !onAvatar) closePopups();
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closePopups();
    });
  }

  async function loadDashboard() {
    const jobsQuery = new URLSearchParams({
      status: ACTIVE_STATUSES.join(","),
      page: "1",
      limit: String(PAGE_LIMIT)
    });

    const listQuery = new URLSearchParams({
      page: "1",
      limit: String(PAGE_LIMIT)
    });

    const [meResult, requestsResult, jobsResult, notificationsResult, claimsResult] =
      await Promise.all([
        loadData("Technician account", "/auth/me", mock.me),
        loadData("Matching requests", `/technicians/requests?${listQuery}`, mock.requests),
        loadData("Active jobs", `/jobs?${jobsQuery}`, mock.jobs),
        loadData("Notifications", `/notifications?${listQuery}`, mock.notifications),
        loadData("Claims", `/claims?${listQuery}`, mock.claims)
      ]);

    const me = meResult.data || mock.me;
    const user = me.user || mock.me.user;

    const technician = Object.prototype.hasOwnProperty.call(me, "technician")
      ? me.technician
      : mock.me.technician;

    let requests = getItems(requestsResult.data);

    const jobs = getItems(jobsResult.data);
    const notifications = getItems(notificationsResult.data);
    const claims = getItems(claimsResult.data);

    if (requestsResult.error?.status === 403 &&
        technician?.verificationStatus !== "APPROVED") {
      requests = [];
    }

    data = { user, technician, requests, jobs, notifications, claims };

    renderWelcome();
    renderStats();
    renderAlert();
    renderActiveJob();
    renderRequests();

    console.table([
      { section: "Technician account", source: meResult.source },
      { section: "Matching requests", source: requestsResult.source },
      { section: "Active jobs", source: jobsResult.source },
      { section: "Notifications", source: notificationsResult.source },
      { section: "Claims", source: claimsResult.source }
    ]);

    if (!accessToken) {
      console.info("No access token was found. The dashboard is using API-shaped mock data.");
    }
  }

  setupPopups();

  loadDashboard().catch(error => {
    console.error("Technician dashboard could not finish loading:", error);
  });
});