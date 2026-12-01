
// ==========================================
// REPAIRHUB DASHBOARD - MOCK DATA
// ==========================================

// This data temporarily replaces the real backend response.
// We will connect the actual API when the backend is ready.

const mockMe = {
  user: {
    id: "u1",
    role: "CUSTOMER",
    email: "daniel@example.com",
    fullName: "Ada Obi",
    phone: "+2348012345678",
    createdAt: "2026-11-20T10:00:00Z"
  },
  technician: null
};


// Sample repair services for frontend testing.
// These are demonstration records, NOT real RepairHub shops.

const demoServices = [
  {
    name: "Demo Mobile Repair Service",
    location: "Ajah",
    category: "mobile"
  },
  {
    name: "Demo Laptop Repair Service",
    location: "Lekki",
    category: "laptop"
  },
  {
    name: "Demo Tablet Repair Service",
    location: "Yaba",
    category: "tablet"
  },
  {
    name: "Demo Computer Repair Service",
    location: "Ikeja",
    category: "computers"
  },
  {
    name: "Demo Appliance Repair Service",
    location: "Surulere",
    category: "appliances"
  },
  {
    name: "Demo Watch Repair Service",
    location: "Victoria Island",
    category: "watch"
  },
  {
    name: "Demo Camera Repair Service",
    location: "Ikoyi",
    category: "camera"
  }
];


// ==========================================
// HELPER: SHOW A MESSAGE ON THE SCREEN
// ==========================================

function showMessage(message) {
  let messageBox = document.querySelector("#dashboard-message");

  if (!messageBox) {
    messageBox = document.createElement("div");
    messageBox.id = "dashboard-message";
    messageBox.className =
      "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-gray-900 px-4 py-3 text-sm text-white shadow-lg";
    messageBox.setAttribute("role", "status");
    messageBox.setAttribute("aria-live", "polite");

    document.body.appendChild(messageBox);
  }

  messageBox.textContent = message;
  messageBox.classList.remove("hidden");

  clearTimeout(messageBox.hideTimer);

  messageBox.hideTimer = setTimeout(() => {
    messageBox.classList.add("hidden");
  }, 3000);
}


// ==========================================
// TASK 1: USER GREETING AND AVATAR
// ==========================================

const userNameEl = document.querySelector("#user-name");
const avatarEl = document.querySelector("#user-avatar");

const firstName = mockMe.user.fullName.split(" ")[0];

if (userNameEl) {
  userNameEl.textContent = firstName;
}

if (avatarEl) {
  avatarEl.textContent = firstName.charAt(0).toUpperCase();
}


// ==========================================
// TASK 2: SEARCH FUNCTIONALITY
// ==========================================

const searchInput = document.querySelector("#search-input");

let selectedCategory = "all";

let searchResults = document.createElement("div");

searchResults.id = "search-results";
searchResults.className = "mt-3 space-y-2";

if (searchInput && searchInput.parentElement) {
  searchInput.parentElement.insertAdjacentElement(
    "afterend",
    searchResults
  );
}


function displayServices(services, heading = "Demo search results") {
  if (!searchResults) return;

  searchResults.replaceChildren();

  const title = document.createElement("p");
  title.className = "mb-2 text-xs font-semibold text-gray-500";
  title.textContent = heading;

  searchResults.appendChild(title);

  if (services.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "rounded-lg bg-white p-3 text-sm text-gray-500";
    emptyMessage.textContent = "No matching demo services found.";

    searchResults.appendChild(emptyMessage);
    return;
  }

  services.forEach((service) => {
    const card = document.createElement("div");

    card.className =
      "rounded-lg border border-gray-100 bg-white p-3";

    const serviceName = document.createElement("p");
    serviceName.className = "text-sm font-semibold text-gray-800";
    serviceName.textContent = service.name;

    const serviceLocation = document.createElement("p");
    serviceLocation.className = "mt-1 text-xs text-gray-500";
    serviceLocation.textContent =
      service.location + " · " + service.category;

    card.appendChild(serviceName);
    card.appendChild(serviceLocation);

    searchResults.appendChild(card);
  });

  const notice = document.createElement("p");
  notice.className = "text-xs text-gray-400";
  notice.textContent =
    "Demo data only. Real repair services will come from the backend.";

  searchResults.appendChild(notice);
}


function filterServices() {
  if (!searchInput) return;

  const searchValue = searchInput.value.trim().toLowerCase();

  const filteredServices = demoServices.filter((service) => {
    const matchesSearch =
      service.name.toLowerCase().includes(searchValue) ||
      service.location.toLowerCase().includes(searchValue) ||
      service.category.toLowerCase().includes(searchValue);

    const matchesCategory =
      selectedCategory === "all" ||
      service.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  if (searchValue === "" && selectedCategory === "all") {
    searchResults.replaceChildren();
    return;
  }

  displayServices(filteredServices);
}


if (searchInput) {
  searchInput.addEventListener("input", filterServices);
}


// ==========================================
// TASK 3: DEVICE CATEGORY BUTTONS
// ==========================================

const categoryButtons = document.querySelectorAll(".category-btn");

categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedCategory = button.dataset.category;

    categoryButtons.forEach((categoryButton) => {
      const isActive = categoryButton === button;

      categoryButton.setAttribute("aria-pressed", String(isActive));

      const iconBox = categoryButton.querySelector("span:first-child");

      if (iconBox) {
        iconBox.classList.toggle("border-brand", isActive);
        iconBox.classList.toggle("border-gray-100", !isActive);
        iconBox.classList.toggle("text-brand", isActive);
      }
    });

    filterServices();
  });
});


// ==========================================
// TASK 4: BOTTOM NAVIGATION
// ==========================================

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();

    const selectedPage = link.dataset.nav;

    if (selectedPage === "dashboard") {
      showMessage("You're already on the Dashboard.");
    } else {
      showMessage(
        selectedPage.charAt(0).toUpperCase() +
        selectedPage.slice(1) +
        " page is not connected yet."
      );
    }
  });
});


// ==========================================
// TASK 5: REPAIR REQUESTS LINK
// ==========================================

const repairRequestsLink =
  document.querySelector("#link-repair-requests");

if (repairRequestsLink) {
  repairRequestsLink.addEventListener("click", (event) => {
    event.preventDefault();
    showMessage("Repair Requests page is not connected yet.");
  });
}


// ==========================================
// TASK 6: NOTIFICATIONS
// ==========================================

const notificationsBtn =
  document.querySelector("#notifications-btn");

let notificationPanel = null;

if (notificationsBtn) {
  notificationsBtn.addEventListener("click", (event) => {
    event.preventDefault();

    if (notificationPanel) {
      notificationPanel.remove();
      notificationPanel = null;
      return;
    }

    notificationPanel = document.createElement("div");

    notificationPanel.className =
      "fixed right-4 top-20 z-50 w-72 max-w-[90vw] rounded-xl border border-gray-200 bg-white p-4 shadow-xl";

    const heading = document.createElement("h3");
    heading.className = "font-semibold text-gray-800";
    heading.textContent = "Notifications";

    const message = document.createElement("p");
    message.className = "mt-3 text-sm text-gray-500";
    message.textContent = "You're all caught up. No new notifications.";

    const closeButton = document.createElement("button");
    closeButton.className =
      "mt-4 rounded-lg bg-brand px-4 py-2 text-sm text-white";
    closeButton.textContent = "Close";

    closeButton.addEventListener("click", () => {
      notificationPanel.remove();
      notificationPanel = null;
    });

    notificationPanel.appendChild(heading);
    notificationPanel.appendChild(message);
    notificationPanel.appendChild(closeButton);

    document.body.appendChild(notificationPanel);
  });
}


// ==========================================
// TASK 7: SHOPS NEAR YOU LINK
// ==========================================

const shopsLink =
  document.querySelector("#link-shops-near-you");

if (shopsLink) {
  shopsLink.addEventListener("click", (event) => {
    event.preventDefault();
    showMessage("Shops Near You page is not connected yet.");
  });
}


// ==========================================
// TASK 8: MESSAGE TECHNICIAN LINK
// ==========================================

const messageTechnicianLink =
  document.querySelector("#link-message-technician");

if (messageTechnicianLink) {
  messageTechnicianLink.addEventListener("click", (event) => {
    event.preventDefault();
    showMessage("Messaging is not connected yet.");
  });
}


// ==========================================
// TASK 9: VIEW ALL CATEGORIES
// ==========================================

const viewAllLinks = document.querySelectorAll('a[href="#"]');

viewAllLinks.forEach((link) => {
  if (link.textContent.trim().toLowerCase() === "view all") {
    link.addEventListener("click", (event) => {
      event.preventDefault();

      const categoryGrid = document.querySelector("#category-grid");

      if (categoryGrid) {
        categoryGrid.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      }

      showMessage("All device categories are displayed.");
    });
  }
});


console.log("RepairHub Dashboard JavaScript is connected!");
