const API_BASE_URL = "/api/v1";
const MOCK_STORAGE_KEY = "repairhub_technician_profile_mock_v1";

const PROFILE_ENDPOINTS = {
  me: `${API_BASE_URL}/auth/me`,
  technicianProfile: `${API_BASE_URL}/technicians/profile`,
  categories: `${API_BASE_URL}/categories`,
  jobs: `${API_BASE_URL}/jobs`,
  mediaUpload: `${API_BASE_URL}/media`,
  deletionRequest: `${API_BASE_URL}/me/deletion-request`,
  deviceToken: (token) => `${API_BASE_URL}/devices/${encodeURIComponent(token)}`,
};

const DEFAULT_MOCK_DATA = {
  fullName: "Emeka Okafor",
  phone: "+234 8132 5465",
  bankAccountNumber: "0123456789 · GTBank",
  primaryCategory: "Phones & Tablets",
  verificationStatus: "APPROVED",
  rejectionReason: "",
  completedCount: 48,
  acceptingRequests: true,
  avatarUrl: "",
  avatarMediaId: "",
};

const profileState = {
  ...DEFAULT_MOCK_DATA,
  categories: [
    { id: "cat-phones", name: "Phones & Tablets" },
    { id: "cat-laptops", name: "Laptops & Computers" },
    { id: "cat-appliances", name: "Home Appliances" },
  ],
  isBusy: false,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * HELPER: Read Bearer token from storage if present.
 */
function HELPER_getAccessToken() {
  return localStorage.getItem("repairhub_access_token") || "";
}

/**
 * HELPER: Read push device token from storage if present.
 */
function HELPER_getPushToken() {
  return localStorage.getItem("repairhub_push_token") || "";
}

/**
 * HELPER: Persist current mockup/local state so reloads keep edits before API completion.
 */
function HELPER_saveMockState() {
  const snapshot = {
    fullName: profileState.fullName,
    phone: profileState.phone,
    bankAccountNumber: profileState.bankAccountNumber,
    primaryCategory: profileState.primaryCategory,
    verificationStatus: profileState.verificationStatus,
    rejectionReason: profileState.rejectionReason,
    completedCount: profileState.completedCount,
    acceptingRequests: profileState.acceptingRequests,
    avatarUrl: profileState.avatarUrl,
    avatarMediaId: profileState.avatarMediaId,
  };
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(snapshot));
}

/**
 * HELPER: Hydrate state from saved mockup/local storage if available.
 */
function HELPER_loadMockState() {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.assign(profileState, {
      fullName: parsed.fullName || DEFAULT_MOCK_DATA.fullName,
      phone: parsed.phone || DEFAULT_MOCK_DATA.phone,
      bankAccountNumber:
        parsed.bankAccountNumber || DEFAULT_MOCK_DATA.bankAccountNumber,
      primaryCategory:
        parsed.primaryCategory || DEFAULT_MOCK_DATA.primaryCategory,
      verificationStatus:
        parsed.verificationStatus || DEFAULT_MOCK_DATA.verificationStatus,
      rejectionReason: parsed.rejectionReason || "",
      completedCount:
        typeof parsed.completedCount === "number"
          ? parsed.completedCount
          : DEFAULT_MOCK_DATA.completedCount,
      acceptingRequests:
        typeof parsed.acceptingRequests === "boolean"
          ? parsed.acceptingRequests
          : DEFAULT_MOCK_DATA.acceptingRequests,
      avatarUrl: parsed.avatarUrl || "",
      avatarMediaId: parsed.avatarMediaId || "",
    });
  } catch {
    // Ignore malformed local mockup data and keep defaults
  }
}

/**
 * HELPER: Build request headers for JSON or FormData calls.
 */
function HELPER_buildHeaders(isJson = true) {
  const headers = {};
  const token = HELPER_getAccessToken();
  if (isJson) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * HELPER: Execute API call and normalize RepairHub `{ success, data, error }` shape.
 */
async function HELPER_callApi(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...HELPER_buildHeaders(!isFormData && Boolean(options.body)),
      ...(options.headers || {}),
    },
  });

  if (response.status === 204) {
    return { success: true };
  }

  const data = await response.json();
  if (!response.ok || data?.success === false) {
    const err = new Error(
      data?.error?.message || `API request failed (${response.status}).`
    );
    err.status = response.status;
    err.code = data?.error?.code || "API_ERROR";
    throw err;
  }

  return data.data ?? data;
}

/**
 * HELPER: Render feedback banner at `#profile-message` (`info` | `success` | `error`).
 */
function HELPER_showMessage(text = "", type = "info") {
  const el = document.getElementById("profile-message");
  if (!el) return;

  if (!text) {
    el.textContent = "";
    el.classList.add("hidden");
    return;
  }

  el.textContent = text;
  el.classList.remove(
    "hidden",
    "border-red-200",
    "bg-red-50",
    "text-red-700",
    "border-emerald-200",
    "bg-emerald-50",
    "text-emerald-800",
    "border-blue-200",
    "bg-blue-50",
    "text-blue-800"
  );

  if (type === "success") {
    el.classList.add("border-emerald-200", "bg-emerald-50", "text-emerald-800");
  } else if (type === "error") {
    el.classList.add("border-red-200", "bg-red-50", "text-red-700");
  } else {
    el.classList.add("border-blue-200", "bg-blue-50", "text-blue-800");
  }
}

/**
 * HELPER: Compute uppercase initials from technician full name.
 */
function HELPER_getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * HELPER: Sync visual classes & ARIA attributes on availability switch.
 */
function HELPER_syncAvailabilitySwitch(isAvailable) {
  const toggle = document.getElementById("availability-toggle");
  const knob = document.getElementById("availability-knob");
  const badge = document.getElementById("availability-badge");

  if (toggle) {
    toggle.setAttribute("aria-checked", String(Boolean(isAvailable)));
    toggle.classList.toggle("bg-brand", Boolean(isAvailable));
    toggle.classList.toggle("bg-slate-300", !isAvailable);
  }

  if (knob) {
    knob.classList.toggle("translate-x-5", Boolean(isAvailable));
    knob.classList.toggle("translate-x-0", !isAvailable);
  }

  if (badge) {
    badge.textContent = isAvailable ? "Available" : "Paused";
  }
}

/**
 * HELPER: Ship profile payload to backend when available, or keep mockup state cleanly.
 */
async function HELPER_shipProfileUpdate(payload, successNotice) {
  HELPER_saveMockState();

  if (!HELPER_getAccessToken()) {
    HELPER_showMessage(`${successNotice} (Saved in mockup mode.)`, "success");
    return;
  }

  try {
    await HELPER_callApi(PROFILE_ENDPOINTS.technicianProfile, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    HELPER_showMessage(`${successNotice} Synced with RepairHub.`, "success");
  } catch {
    HELPER_showMessage(
      `${successNotice} (Endpoint pending — kept in local mockup state.)`,
      "info"
    );
  }
}

// ============================================================================
// EXPLICIT TASKS
// ============================================================================

/**
 * TASK: Load profile data from backend endpoints when signed in, falling back to mockup data.
 */
async function TASK_fetchProfileData() {
  HELPER_loadMockState();
  TASK_renderProfile();

  if (!HELPER_getAccessToken()) {
    return;
  }

  try {
    const [meRes, profileRes, categoriesRes, completedJobsRes] = await Promise.all([
      HELPER_callApi(PROFILE_ENDPOINTS.me).catch(() => null),
      HELPER_callApi(PROFILE_ENDPOINTS.technicianProfile).catch(() => null),
      HELPER_callApi(PROFILE_ENDPOINTS.categories).catch(() => null),
      HELPER_callApi(`${PROFILE_ENDPOINTS.jobs}?status=COMPLETED&page=1&limit=1`).catch(
        () => null
      ),
    ]);

    if (meRes?.user) {
      profileState.fullName = meRes.user.fullName || profileState.fullName;
      profileState.phone = meRes.user.phone || profileState.phone;
    }

    const techProfile = profileRes?.profile || meRes?.technician;
    if (techProfile) {
      if (Array.isArray(techProfile.categories) && techProfile.categories.length > 0) {
        profileState.primaryCategory = techProfile.categories
          .map((c) => c.name)
          .join(", ");
      }
      if (techProfile.verificationStatus) {
        profileState.verificationStatus = techProfile.verificationStatus;
      }
      if (techProfile.rejectionReason) {
        profileState.rejectionReason = techProfile.rejectionReason;
      }
      if (techProfile.bankAccountNumber) {
        profileState.bankAccountNumber = techProfile.bankAccountNumber;
      }
      if (techProfile.avatarUrl) {
        profileState.avatarUrl = techProfile.avatarUrl;
      }
    }

    if (Array.isArray(categoriesRes?.items) && categoriesRes.items.length > 0) {
      profileState.categories = categoriesRes.items;
    }

    if (typeof completedJobsRes?.meta?.total === "number") {
      profileState.completedCount = completedJobsRes.meta.total;
    }

    HELPER_saveMockState();
    TASK_renderProfile();
  } catch {
    HELPER_showMessage(
      "Using local mockup profile data while backend endpoints are finishing.",
      "info"
    );
  }
}

/**
 * TASK: Render all profile fields, avatar image/initials, verification, and availability state.
 */
function TASK_renderProfile() {
  const avatarTextEl = document.getElementById("profile-avatar");
  const avatarImgEl = document.getElementById("profile-avatar-image");
  const fullNameEl = document.getElementById("technician-fullname");
  const roleEl = document.getElementById("technician-role");
  const completedEl = document.getElementById("completed-jobs-only");
  const phoneEl = document.getElementById("profile-phone");
  const accountNumberEl = document.getElementById("profile-account-number");
  const categoryEl = document.getElementById("profile-category");
  const verificationEl = document.getElementById("verification-status");
  const verifiedBadgeEl = document.getElementById("verified-badge");

  if (fullNameEl) fullNameEl.textContent = profileState.fullName;
  if (roleEl) roleEl.textContent = `${profileState.primaryCategory} Technician`;
  if (completedEl) completedEl.textContent = String(profileState.completedCount);
  if (phoneEl) phoneEl.textContent = profileState.phone;
  if (accountNumberEl) {
    accountNumberEl.textContent = profileState.bankAccountNumber;
  }
  if (categoryEl) categoryEl.textContent = profileState.primaryCategory;

  if (avatarTextEl) {
    avatarTextEl.textContent = HELPER_getInitials(profileState.fullName);
  }

  if (avatarImgEl && avatarTextEl) {
    if (profileState.avatarUrl) {
      avatarImgEl.src = profileState.avatarUrl;
      avatarImgEl.classList.remove("hidden");
      avatarTextEl.classList.add("hidden");
    } else {
      avatarImgEl.classList.add("hidden");
      avatarTextEl.classList.remove("hidden");
    }
  }

  if (verifiedBadgeEl) {
    verifiedBadgeEl.classList.toggle(
      "hidden",
      profileState.verificationStatus !== "APPROVED"
    );
  }

  if (verificationEl) {
    if (profileState.verificationStatus === "APPROVED") {
      verificationEl.textContent = "Identity verified";
    } else if (profileState.verificationStatus === "REJECTED") {
      verificationEl.textContent = profileState.rejectionReason
        ? `Rejected: ${profileState.rejectionReason}`
        : "Verification needs attention";
    } else {
      verificationEl.textContent = "Verification in review";
    }
  }

  HELPER_syncAvailabilitySwitch(profileState.acceptingRequests);
}

/**
 * TASK: Open file picker so technician can choose and upload a profile image.
 */
function TASK_triggerAvatarPicker() {
  const fileInput = document.getElementById("avatar-file-input");
  if (fileInput) {
    fileInput.click();
  }
}

/**
 * TASK: Validate selected profile image (type & 5MB cap), preview it, and ship to media/profile flow.
 */
async function TASK_handleAvatarFileChange(event) {
  const file = event.target?.files?.[0];
  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxBytes = 5 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    HELPER_showMessage("Choose a JPEG, PNG, or WebP image for your profile photo.", "error");
    event.target.value = "";
    return;
  }

  if (file.size > maxBytes) {
    HELPER_showMessage("Profile image must be 5MB or smaller.", "error");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    const previewUrl = typeof reader.result === "string" ? reader.result : "";
    profileState.avatarUrl = previewUrl;
    TASK_renderProfile();
    HELPER_saveMockState();

    if (!HELPER_getAccessToken()) {
      HELPER_showMessage("Profile photo updated in mockup preview.", "success");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploaded = await HELPER_callApi(PROFILE_ENDPOINTS.mediaUpload, {
        method: "POST",
        body: formData,
      });

      if (uploaded?.id) profileState.avatarMediaId = uploaded.id;
      if (uploaded?.url) profileState.avatarUrl = uploaded.url;
      HELPER_saveMockState();
      TASK_renderProfile();

      await HELPER_shipProfileUpdate(
        {
          avatarMediaId: profileState.avatarMediaId,
          avatarUrl: profileState.avatarUrl,
        },
        "Profile photo uploaded"
      );
    } catch {
      HELPER_showMessage(
        "Photo preview saved in mockup mode while media endpoint is finishing.",
        "info"
      );
    }
  };
  reader.readAsDataURL(file);
  event.target.value = "";
}

/**
 * TASK: Toggle technician availability ("Accepting requests") and update switch/state.
 */
async function TASK_toggleAvailability() {
  profileState.acceptingRequests = !profileState.acceptingRequests;
  HELPER_syncAvailabilitySwitch(profileState.acceptingRequests);

  const label = profileState.acceptingRequests
    ? "Availability set to Available"
    : "Availability set to Paused";

  await HELPER_shipProfileUpdate(
    { acceptingRequests: profileState.acceptingRequests },
    label
  );
}

/**
 * TASK: Edit and save technician bank account number.
 */
async function TASK_editBankAccountNumber() {
  const input = window.prompt(
    "Enter bank account number (and optional bank name, e.g. 0123456789 · GTBank):",
    profileState.bankAccountNumber
  );
  if (input === null) return;

  const cleaned = input.trim();
  if (!cleaned) {
    HELPER_showMessage("Bank account number cannot be empty.", "error");
    return;
  }

  profileState.bankAccountNumber = cleaned;
  TASK_renderProfile();

  await HELPER_shipProfileUpdate(
    { bankAccountNumber: profileState.bankAccountNumber },
    "Bank account number updated"
  );
}

/**
 * TASK: Edit and save technician mobile number.
 */
async function TASK_editMobileNumber() {
  const input = window.prompt("Enter mobile number:", profileState.phone);
  if (input === null) return;

  const cleaned = input.trim();
  if (cleaned.length < 7) {
    HELPER_showMessage("Enter a valid mobile number.", "error");
    return;
  }

  profileState.phone = cleaned;
  TASK_renderProfile();

  await HELPER_shipProfileUpdate(
    { phone: profileState.phone },
    "Mobile number updated"
  );
}

/**
 * TASK: Edit and save technician primary category.
 */
async function TASK_editPrimaryCategory() {
  const names = profileState.categories.map((c) => c.name);
  const input = window.prompt(
    `Enter primary category (${names.join(", ")}):`,
    profileState.primaryCategory
  );
  if (input === null) return;

  const cleaned = input.trim();
  if (!cleaned) {
    HELPER_showMessage("Primary category cannot be empty.", "error");
    return;
  }

  const matched = profileState.categories.find(
    (c) => c.name.toLowerCase() === cleaned.toLowerCase()
  );
  const chosenName = matched ? matched.name : cleaned;

  profileState.primaryCategory = chosenName;
  TASK_renderProfile();

  await HELPER_shipProfileUpdate(
    {
      primaryCategory: chosenName,
      categoryIds: matched ? [matched.id] : undefined,
    },
    "Primary category updated"
  );
}

/**
 * TASK: Clean up push token if present, clear local session, and redirect to login.
 */
async function TASK_logoutSession() {
  if (profileState.isBusy) return;
  profileState.isBusy = true;

  const pushToken = HELPER_getPushToken();
  try {
    if (pushToken && HELPER_getAccessToken()) {
      await HELPER_callApi(PROFILE_ENDPOINTS.deviceToken(pushToken), {
        method: "DELETE",
      }).catch(() => {});
    }
  } finally {
    localStorage.removeItem("repairhub_access_token");
    localStorage.removeItem("repairhub_push_token");
    profileState.isBusy = false;
    window.location.href = "login.html";
  }
}

/**
 * TASK: Bind DOM event listeners for profile interactions.
 */
function TASK_bindProfileEvents() {
  const avatarTrigger = document.getElementById("avatar-upload-trigger");
  const avatarInput = document.getElementById("avatar-file-input");
  const availabilityToggle = document.getElementById("availability-toggle");
  const editAccountBtn = document.getElementById("edit-account-number");
  const editPhoneBtn = document.getElementById("edit-phone");
  const editCategoryBtn = document.getElementById("edit-category");
  const logoutBtn = document.getElementById("logout-button");

  if (avatarTrigger) avatarTrigger.addEventListener("click", TASK_triggerAvatarPicker);
  if (avatarInput) avatarInput.addEventListener("change", TASK_handleAvatarFileChange);
  if (availabilityToggle) {
    availabilityToggle.addEventListener("click", TASK_toggleAvailability);
  }
  if (editAccountBtn) {
    editAccountBtn.addEventListener("click", TASK_editBankAccountNumber);
  }
  if (editPhoneBtn) editPhoneBtn.addEventListener("click", TASK_editMobileNumber);
  if (editCategoryBtn) {
    editCategoryBtn.addEventListener("click", TASK_editPrimaryCategory);
  }
  if (logoutBtn) logoutBtn.addEventListener("click", TASK_logoutSession);
}

// ============================================================================
// ENTRY POINT
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  TASK_bindProfileEvents();
  TASK_fetchProfileData();
});
