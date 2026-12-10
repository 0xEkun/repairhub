
document.addEventListener("DOMContentLoaded", () => {
  // API settings
  const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
  const token = localStorage.getItem("accessToken") || localStorage.getItem("token");

  const tableBody = document.getElementById("activityTableBody");
  const searchInput = document.getElementById("activitySearch");
  const searchToggle = document.getElementById("searchToggle");
  const notificationToggle = document.getElementById("notificationToggle");
  const notificationPanel = document.getElementById("notificationPanel");
  const notificationList = document.getElementById("notificationList");
  const profileToggle = document.getElementById("adminProfileToggle");
  const profileMenu = document.getElementById("adminProfileMenu");
  const logoutButton = document.getElementById("logoutButton");

  let activeFilter = "all";
  let activityRecords = [
    { event: "Quote accepted", actor: "Emeka Okafor", reference: "RH-2048", time: "4 Dec - 10:42", outcome: "Job created", category: "repairs", source: "Demo" },
    { event: "Claim raised", actor: "Daniel Adebayo", reference: "RH-1931", time: "4 Dec - 09:18", outcome: "SLA clock started", category: "claims", source: "Demo" },
    { event: "Verification approved", actor: "Seyi Adekemi", reference: "TECH-018", time: "3 Dec - 16:20", outcome: "Can receive requests", category: "verifications", source: "Demo" },
    { event: "Repair marked ready", actor: "Emeka Okafor", reference: "RH-2019", time: "3 Dec - 14:05", outcome: "Customer notified", category: "repairs", source: "Demo" },
    { event: "Quote sent", actor: "Emeka Okafor", reference: "RH-2048", time: "3 Dec - 11:32", outcome: "Awaiting customer", category: "repairs", source: "Demo" }
  ];

  // API request helper
  async function apiRequest(endpoint) {
    if (!API_BASE_URL) throw new Error("The web API base URL has not been configured.");
    if (!token) throw new Error("Please log in to access admin records.");

    const response = await fetch(`${API_BASE_URL.replace(/\/$/, "")}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || result.success === false) {
      throw new Error(result.error?.message || "Unable to load this record.");
    }

    return result.data ?? result;
  }

  // Read list data from the API response
  function getList(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.results)) return data.results;
    return [];
  }

  // Load documented admin queues
  async function loadAdminQueues() {
    if (!API_BASE_URL || !token) return;

    try {
      const [claimsData, verificationsData] = await Promise.all([
        apiRequest("/admin/claims?queue=all&page=1&limit=100"),
        apiRequest("/admin/verifications?page=1&limit=100")
      ]);

      const claims = getList(claimsData);
      const verifications = getList(verificationsData);

      // Only use verification fields confirmed in the API documentation.
      verifications.forEach(item => {
        if (!item.technicianId) return;

        activityRecords.push({
          event: "Verification submitted",
          actor: item.name || "Technician",
          reference: item.technicianId,
          time: item.submittedAt || "Date unavailable",
          outcome: "Awaiting review",
          category: "verifications",
          source: "API",
          id: item.technicianId,
          details: item
        });
      });

      // Keep claim records only when the API supplies an identifiable ID.
      claims.forEach(item => {
        const claimId = item.id || item.claimId;
        if (!claimId) return;

        activityRecords.push({
          event: "Warranty claim",
          actor: "Claim record",
          reference: claimId,
          time: item.createdAt || "Date unavailable",
          outcome: "Claim record available",
          category: "claims",
          source: "API",
          id: claimId,
          details: item
        });
      });

      renderActivity();
      renderNotifications();
    } catch (error) {
      console.error("Admin activity API:", error.message);
    }
  }

  // Create details window
  function createDetailsModal() {
    if (document.getElementById("activityDetailsModal")) return;

    const modal = document.createElement("div");
    modal.id = "activityDetailsModal";
    modal.className = "hidden fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4";

    modal.innerHTML = `
      <div class="bg-white rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-5 shadow-xl">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold text-lg">Activity details</h2>
          <button type="button" id="closeActivityModal" class="text-gray-500 text-xl">&times;</button>
        </div>
        <div id="activityDetailsContent" class="text-sm space-y-2"></div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector("#closeActivityModal").addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", event => {
      if (event.target === modal) modal.classList.add("hidden");
    });
  }

  // Show activity details
  async function showDetails(record) {
    createDetailsModal();

    const modal = document.getElementById("activityDetailsModal");
    const content = document.getElementById("activityDetailsContent");

    modal.classList.remove("hidden");
    content.textContent = "Loading details...";

    try {
      let details = record.details || {
        event: record.event,
        actor: record.actor,
        reference: record.reference,
        time: record.time,
        outcome: record.outcome,
        source: record.source
      };

      if (record.source === "API" && record.category === "claims") {
        details = await apiRequest(`/admin/claims/${encodeURIComponent(record.id)}`);
      }

      if (record.source === "API" && record.category === "verifications") {
        details = await apiRequest(`/admin/verifications/${encodeURIComponent(record.id)}`);
      }

      content.innerHTML = `<pre class="whitespace-pre-wrap break-words text-xs bg-gray-50 p-3 rounded-lg"></pre>`;
      content.querySelector("pre").textContent = JSON.stringify(details, null, 2);
    } catch (error) {
      content.textContent = error.message;
    }
  }

  // Render activity table
  function renderActivity() {
    if (!tableBody) return;

    let filtered = activityRecords;

    if (activeFilter !== "all") {
      filtered = filtered.filter(item => item.category === activeFilter);
    }

    const searchText = searchInput?.value.trim().toLowerCase() || "";

    if (searchText) {
      filtered = filtered.filter(item =>
        [item.event, item.actor, item.reference, item.outcome]
          .some(value => String(value || "").toLowerCase().includes(searchText))
      );
    }

    tableBody.innerHTML = "";

    if (!filtered.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="py-6 text-center text-gray-500">No matching activity found.</td>
        </tr>
      `;
      return;
    }

    filtered.forEach(record => {
      const row = document.createElement("tr");
      row.className = "border-t border-gray-100";

      row.innerHTML = `
        <td class="py-2.5 pr-4"></td>
        <td class="py-2.5 pr-4"></td>
        <td class="py-2.5 pr-4"></td>
        <td class="py-2.5 pr-4 whitespace-nowrap"></td>
        <td class="py-2.5 pr-4"></td>
        <td class="py-2.5 text-center">
          <button type="button" class="details-button text-xs border border-brand bg-[#DCE5FF] rounded-full px-3 py-1 hover:bg-[#C9D7FF]">Details</button>
        </td>
      `;

      const cells = row.querySelectorAll("td");
      cells[0].textContent = record.event;
      cells[1].textContent = record.actor;
      cells[2].textContent = record.reference;
      cells[3].textContent = record.time;
      cells[4].textContent = record.outcome;

      row.querySelector(".details-button").addEventListener("click", () => showDetails(record));
      tableBody.appendChild(row);
    });
  }

  // Search button
  searchToggle?.addEventListener("click", () => {
    const isHidden = searchInput.classList.contains("hidden");
    searchInput.classList.toggle("hidden");
    searchToggle.setAttribute("aria-expanded", String(isHidden));

    if (isHidden) {
      searchInput.focus();
    } else {
      searchInput.value = "";
      renderActivity();
    }
  });

  searchInput?.addEventListener("input", renderActivity);

  // Activity filters
  document.querySelectorAll(".activity-filter").forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;

      document.querySelectorAll(".activity-filter").forEach(item => {
        item.classList.remove("bg-white", "font-medium");
      });

      button.classList.add("bg-white", "font-medium");
      renderActivity();
    });
  });

  // Notifications
  function renderNotifications() {
    if (!notificationList) return;

    const latest = activityRecords.slice(-3).reverse();
    notificationList.innerHTML = "";

    if (!latest.length) {
      notificationList.innerHTML = `<p class="p-4 text-sm text-gray-500">No notifications to display.</p>`;
      return;
    }

    latest.forEach(item => {
      const notification = document.createElement("div");
      notification.className = "px-4 py-3 border-b border-gray-100";
      notification.innerHTML = `<p class="text-sm font-medium"></p><p class="text-xs text-gray-500 mt-1"></p>`;
      notification.children[0].textContent = item.event;
      notification.children[1].textContent = `${item.reference} ?? ${item.time}`;
      notificationList.appendChild(notification);
    });
  }

  notificationToggle?.addEventListener("click", () => {
    notificationPanel.classList.toggle("hidden");
    profileMenu?.classList.add("hidden");
    notificationToggle.setAttribute("aria-expanded", String(!notificationPanel.classList.contains("hidden")));
  });

  // Admin profile menu
  profileToggle?.addEventListener("click", () => {
    profileMenu.classList.toggle("hidden");
    notificationPanel?.classList.add("hidden");
    profileToggle.setAttribute("aria-expanded", String(!profileMenu.classList.contains("hidden")));
  });

  // Close menus when clicking elsewhere
  document.addEventListener("click", event => {
    if (!event.target.closest("#notificationToggle") && !event.target.closest("#notificationPanel")) {
      notificationPanel?.classList.add("hidden");
      notificationToggle?.setAttribute("aria-expanded", "false");
    }

    if (!event.target.closest("#adminProfileToggle") && !event.target.closest("#adminProfileMenu")) {
      profileMenu?.classList.add("hidden");
      profileToggle?.setAttribute("aria-expanded", "false");
    }
  });

  // Log out
  logoutButton?.addEventListener("click", () => {
    const confirmLogout = confirm("Are you sure you want to log out?");
    if (!confirmLogout) return;

    localStorage.removeItem("accessToken");
    localStorage.removeItem("token");
    alert("You have been logged out. Please return to the login page to sign in again.");
  });

  // Export currently displayed activity as CSV
  document.getElementById("exportLogBtn")?.addEventListener("click", () => {
    const rows = [["Event", "Actor", "Reference", "Time", "Outcome"]];

    let filtered = activityRecords;
    if (activeFilter !== "all") {
      filtered = filtered.filter(item => item.category === activeFilter);
    }

    const searchText = searchInput?.value.trim().toLowerCase() || "";
    if (searchText) {
      filtered = filtered.filter(item =>
        [item.event, item.actor, item.reference, item.outcome]
          .some(value => String(value || "").toLowerCase().includes(searchText))
      );
    }

    filtered.forEach(item => {
      rows.push([item.event, item.actor, item.reference, item.time, item.outcome]);
    });

    const csv = rows.map(row =>
      row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const file = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "repairhub-activity-log.csv";
    link.click();

    URL.revokeObjectURL(url);
  });

  // Start page
  createDetailsModal();
  renderActivity();
  renderNotifications();
  loadAdminQueues();
});
