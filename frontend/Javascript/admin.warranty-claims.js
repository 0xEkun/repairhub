// RepairHub - Warranty claim review (admin)

// ---------- Settings ----------
const USE_MOCK = true; // change to false to use the real backend
const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
const LOGIN_PAGE = "login.html"; // where "Sign out" goes
// Pages that exist. Menu links to other pages show "not built yet".
const BUILT_PAGES = ["warranty-claim.html"];
// Which claim to show: warranty-claim.html?id=abc
let claimId = new URLSearchParams(location.search).get("id");

// ---------- Fake data (same shape as the real API) ----------
// With USE_MOCK on, the page keeps the text already written in the HTML.
const mockData = {
  technician: { name: "Emeka Okafor", phone: "(no test number)" },
};
const mockNotifications = [
  { id: "n1", type: "CLAIM_RESPONDED", readAt: null, createdAt: "2026-12-04T14:30:00Z" },
  { id: "n2", type: "JOB_CANCELLED", readAt: null, createdAt: "2026-12-03T09:10:00Z" },
  { id: "n3", type: "JOB_COMPLETED", readAt: "2026-12-02T08:00:00Z", createdAt: "2026-12-01T16:05:00Z" },
];
const mockUser = { fullName: "Admin (test)", email: "admin@repairhub.test" };

// ---------- Helpers ----------
// Finds an element and adds a listener. If the element is missing from
// the HTML, it warns in the Console instead of crashing the whole script.
function on(selector, eventName, handler) {
  const element = document.querySelector(selector);
  if (!element) {
    console.warn(`Not found in the HTML: ${selector}`);
    return;
  }
  element.addEventListener(eventName, handler);
}

const form = document.querySelector("#claim-form");
const notes = document.querySelector("#notes");
const resolution = document.querySelector("#resolution");
const saveButton = form.querySelector('[type="submit"]');
const toast = document.querySelector("#toast");

let toastTimer;
function showMessage(text) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.hidden = !text;
  if (text) {
    toastTimer = setTimeout(() => (toast.hidden = true), 5000);
  }
}

function formatDate(value) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

// ---------- One function for every API call ----------
async function api(path, options = {}) {
  const response = await fetch(BASE_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
  });

  if (response.status === 401) {
    throw new Error("Please log in again.");
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error.message);
  }
  return result.data;
}

// ---------- Menu links (Overview, Verifications, Warranty Claims, Activity) ----------
document.querySelectorAll("[data-nav]").forEach((link) => {
  link.addEventListener("click", (event) => {
    const page = link.getAttribute("href");
    if (link.getAttribute("aria-current") === "page") {
      event.preventDefault(); // already here
    } else if (!BUILT_PAGES.includes(page)) {
      event.preventDefault();
      showMessage(`${link.dataset.nav} is not built yet.`);
    }
    // otherwise the browser opens the page
  });
});

// ---------- Header dropdowns: search, bell, account ----------
const panels = [
  { button: "#search-button", panel: "#search-panel" },
  { button: "#bell-button", panel: "#bell-panel" },
  { button: "#account-button", panel: "#account-panel" },
].map((item) => ({
  button: document.querySelector(item.button),
  panel: document.querySelector(item.panel),
}));

function closePanels() {
  panels.forEach(({ button, panel }) => {
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  });
}

function togglePanel(chosen) {
  const wasOpen = !chosen.panel.hidden;
  closePanels(); // only one open at a time
  if (!wasOpen) {
    chosen.panel.hidden = false;
    chosen.button.setAttribute("aria-expanded", "true");
  }
  return !wasOpen;
}

panels.forEach((item) => {
  item.button.addEventListener("click", (event) => {
    event.stopPropagation();
    const opened = togglePanel(item);
    if (opened && item.panel.id === "search-panel") {
      document.querySelector("#search-input").focus();
    }
    if (opened && item.panel.id === "bell-panel") {
      loadNotifications();
    }
  });
  item.panel.addEventListener("click", (event) => event.stopPropagation());
});

document.addEventListener("click", closePanels); // click anywhere else
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePanels();
});

// ---------- Search: opens a claim by its ID ----------
// The API has no search endpoint, so this opens warranty-claim.html?id=...
on("#search-panel", "submit", (event) => {
  event.preventDefault();
  const id = document.querySelector("#search-input").value.trim();
  if (!id) {
    showMessage("Type a claim ID first.");
    return;
  }
  if (USE_MOCK) {
    showMessage(`Test mode: would open claim ${id}.`);
    return;
  }
  location.href = `warranty-claim.html?id=${encodeURIComponent(id)}`;
});

// ---------- Bell: GET /notifications?unread=true ----------
const bellBadge = document.querySelector("#bell-badge");
const notificationList = document.querySelector("#notification-list");

function describeType(type) {
  const text = type.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function showNotifications(items, unreadCount) {
  bellBadge.textContent = unreadCount;
  bellBadge.hidden = unreadCount === 0;
  notificationList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "px-4 py-6 text-center text-sm text-muted";
    empty.textContent = "No new notifications.";
    notificationList.append(empty);
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("li");
    row.className = "border-b border-line px-4 py-3 last:border-b-0";
    const title = document.createElement("p");
    title.className = item.readAt ? "text-sm" : "text-sm font-medium";
    title.textContent = describeType(item.type);
    const when = document.createElement("p");
    when.className = "mt-1 text-xs text-muted";
    when.textContent = formatDate(item.createdAt);
    row.append(title, when);
    notificationList.append(row);
  });
}

async function loadNotifications() {
  if (USE_MOCK) {
    const unread = mockNotifications.filter((item) => !item.readAt).length;
    showNotifications(mockNotifications, unread);
    return;
  }
  try {
    const result = await api("/notifications?unread=true&limit=10");
    showNotifications(result.items, result.meta.unreadCount);
  } catch (error) {
    showMessage(error.message);
  }
}

// POST /notifications/read-all
on("#mark-all-read", "click", async () => {
  try {
    if (USE_MOCK) {
      mockNotifications.forEach((item) => (item.readAt = item.readAt || new Date().toISOString()));
    } else {
      await api("/notifications/read-all", { method: "POST" });
    }
    showNotifications([], 0);
  } catch (error) {
    showMessage(error.message);
  }
});

// ---------- Account (the D circle): GET /auth/me ----------
async function loadAccount() {
  try {
    const user = USE_MOCK ? mockUser : (await api("/auth/me")).user;
    document.querySelector("#account-name").textContent = user.fullName;
    document.querySelector("#account-email").textContent = user.email;
    if (!USE_MOCK) {
      document.querySelector("#account-button").textContent = user.fullName.charAt(0).toUpperCase();
    }
  } catch (error) {
    showMessage(error.message);
  }
}

on("#sign-out", "click", () => {
  localStorage.removeItem("accessToken");
  if (USE_MOCK) {
    showMessage("Test mode: you would go to the login page now.");
    closePanels();
    return;
  }
  location.href = LOGIN_PAGE;
});

// ---------- Show the claim data on the page ----------
let data = null;

function setText(name, text) {
  document.querySelector(`[data-field="${name}"]`).textContent = text;
}

function showClaim({ claim, job, events, customer, technician }) {
  const device = [job.deviceBrand, job.deviceModel].filter(Boolean).join(" ");
  setText("device", device || "Device");
  setText("customer", `Customer ${customer.name}`);
  setText("technician", technician.name);
  setText("completed", formatDate(job.completedAt));
  setText("warranty", `${job.warrantyDays}-day warranty`);
  setText("opened", formatDate(claim.createdAt));
  setText("job", `Job ${job.id} - Total ???${job.total.toLocaleString("en-NG")}`);
  setText("description", claim.description);
  setText("reply", `Claim status: ${claim.status}. Respond by ${formatDate(claim.respondBy)}`);

  // Was the claim opened before the warranty ended?
  const covered = new Date(claim.createdAt) <= new Date(job.warrantyEndsAt);
  setText("coverage", covered ? "Warranty coverage appears active" : "Warranty appears expired");
  setText("coverage-detail", `Warranty ends ${formatDate(job.warrantyEndsAt)}.`);

  const image = document.querySelector("#evidence");
  if (claim.photos.length > 0) {
    image.src = claim.photos[0].url;
  } else {
    image.removeAttribute("src");
    image.alt = "No photo uploaded";
  }

  const timeline = document.querySelector("#timeline");
  timeline.replaceChildren(); // remove the sample timeline
  events.forEach((item) => {
    const row = document.createElement("li");
    const time = document.createElement("time");
    time.className = "block text-xl font-medium";
    time.textContent = formatDate(item.createdAt);
    const text = document.createElement("p");
    text.className = "mt-2 text-muted";
    text.textContent = item.note || item.toStatus || item.type;
    row.append(time, text);
    timeline.append(row);
  });
}

// ---------- Load: GET /admin/claims/:id ----------
async function loadClaim() {
  if (USE_MOCK) {
    data = mockData;
    return;
  }

  saveButton.disabled = true; // no saving until the claim has loaded
  showMessage("Loading...");

  try {
    // No id in the address bar? Take the first claim in the admin queue
    if (!claimId) {
      const list = await api("/admin/claims?queue=all");
      if (list.items.length === 0) {
        showMessage("There are no claims yet.");
        return;
      }
      claimId = list.items[0].claimId;
    }

    data = await api(`/admin/claims/${claimId}`);
    console.log("Claim data:", data);
    showClaim(data);
    saveButton.disabled = false;
    showMessage("");
  } catch (error) {
    showMessage(error.message);
  }
}

// ---------- Save: POST /admin/claims/:id/resolve ----------
on("#claim-form", "submit", async (event) => {
  event.preventDefault();

  if (resolution.value === "pending") {
    showMessage("Choose Approved or Rejected first.");
    return;
  }

  // The API requires both an outcome and a reason
  const decision = {
    outcome: resolution.options[resolution.selectedIndex].text,
    reason: notes.value.trim(),
  };

  if (!decision.reason) {
    showMessage("Write a reason in the notes box.");
    return;
  }

  saveButton.disabled = true; // stops double clicks
  showMessage("Saving...");

  try {
    if (USE_MOCK) {
      console.log("Would send:", decision);
      showMessage("Decision saved (test only).");
    } else {
      await api(`/admin/claims/${claimId}/resolve`, {
        method: "POST",
        body: JSON.stringify(decision),
      });
      showMessage("Decision saved.");
    }
  } catch (error) {
    showMessage(error.message);
  } finally {
    saveButton.disabled = false;
  }
});

// ---------- Other buttons ----------
on("#contact-technician", "click", () => {
  if (data) {
    showMessage(`${data.technician.name}: ${data.technician.phone}`);
  } else {
    showMessage("The claim has not loaded.");
  }
});

on("#assign-follow-up", "click", () => {
  showMessage("There is no follow-up endpoint yet.");
});

loadClaim();
loadAccount();
loadNotifications();