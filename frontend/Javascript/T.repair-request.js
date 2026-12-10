
document.addEventListener("DOMContentLoaded", () => {
  console.log("RepairHub Repair Request JavaScript is connected!");

  // 1. API SETTINGS
  const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";

  const params = new URLSearchParams(window.location.search);
  const requestId = params.get("id");

  const IMAGE_PATH = "../images/Rectangle 1.png";

  // 2. HTML ELEMENTS
  const elements = {
    title: document.querySelector("#request-title"),
    location: document.querySelector("#request-location"),
    description: document.querySelector("#request-description"),
    photo: document.querySelector("#request-photo"),
    photoCaption: document.querySelector("#photo-caption"),
    noPhoto: document.querySelector("#no-photo-message"),
    message: document.querySelector("#request-message"),

    prepareButton: document.querySelector("#prepare-quote-button"),
    modal: document.querySelector("#quote-modal"),
    closeModal: document.querySelector("#close-quote-modal"),

    quoteForm: document.querySelector("#quote-form"),
    quoteParts: document.querySelector("#quote-parts"),
    addPart: document.querySelector("#add-part-button"),
    total: document.querySelector("#quote-total"),
    formMessage: document.querySelector("#quote-form-message"),
    submitButton: document.querySelector("#submit-quote-button")
  };

  // 3. TEMPORARY MOCK DATA
  // This displays only for the matching demo request ID.

  const mockRequest = {
    id: "request-001",

    category: {
      id: "category-phones",
      name: "Phones and tablets",
      slug: "phones-tablets"
    },

    serviceArea: {
      id: "area-ajah",
      name: "Ajah",
      city: "Lagos"
    },

    deviceBrand: "iPhone",
    deviceModel: "13",

    description:
      "The screen is cracked after a fall. Touch still works but there are black lines all over the screen.",

    serviceMode: "DROP_OFF",

    preferredTime: null,

    photos: [
      {
        id: "photo-001",
        url: IMAGE_PATH,
        thumbUrl: IMAGE_PATH
      }
    ],

    quoteDeadline: new Date(
      Date.now() + 36 * 60 * 60 * 1000
    ).toISOString(),

    myQuote: null,

    createdAt: new Date().toISOString()
  };

  let currentRequest = null;
  let accessToken = getAccessToken();
  let lastFocusedElement = null;

  // 4. GET ACCESS TOKEN
  function getAccessToken() {
    if (window.REPAIRHUB_ACCESS_TOKEN) {
      return window.REPAIRHUB_ACCESS_TOKEN;
    }

    const tokenKeys = [
      "accessToken",
      "access_token",
      "repairhubAccessToken",
      "repairhub_access_token",
      "repairhub_token",
      "authToken",
      "token"
    ];

    for (const key of tokenKeys) {
      try {
        const token =
          localStorage.getItem(key) ||
          sessionStorage.getItem(key);

        if (token) return token;
      } catch (error) {
        console.warn("Could not read access token:", error);
        return null;
      }
    }

    return null;
  }

  // 5. API REQUEST FUNCTION
  async function apiRequest(endpoint, options = {}) {
    if (!accessToken) {
      throw new Error("No access token found.");
    }

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`
    };

    if (options.body) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        ...options,
        headers: {
          ...headers,
          ...options.headers
        }
      }
    );

    const responseText = await response.text();

    let result = {};

    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error("The server returned an unreadable response.");
      }
    }

    if (!response.ok) {
      const error = new Error(
        result?.error?.message ||
        result?.message ||
        `Request failed (${response.status}).`
      );

      error.status = response.status;
      error.code = result?.error?.code;

      throw error;
    }

    // Supports either a direct response or a data-wrapped response.
    return Object.prototype.hasOwnProperty.call(result, "data")
      ? result.data
      : result;
  }

  // 6. MESSAGE DISPLAY
  function showPageMessage(message, type = "info") {
    elements.message.textContent = message;

    elements.message.className =
      `request-message${type === "error" ? " error" : ""}`;

    elements.message.hidden = false;
  }

  function showFormMessage(message, type = "info") {
    elements.formMessage.textContent = message;

    elements.formMessage.className =
      `form-message${type === "error" ? " error" : ""}`;

    elements.formMessage.hidden = false;
  }

  // 7. FORMAT REQUEST DETAILS
  function shortIssue(description) {
    const text = String(description || "").toLowerCase();

    if (text.includes("crack") || text.includes("broken screen")) {
      return "Cracked screen";
    }

    if (text.includes("drain")) return "Not draining";
    if (text.includes("charg")) return "Charging problem";
    if (text.includes("not cooling")) return "Not cooling";
    if (text.includes("screen")) return "Screen problem";

    return "Repair request";
  }

  function serviceModeLabel(mode) {
    if (mode === "DROP_OFF") {
      return "Workshop drop-off";
    }

    if (mode === "HOME_VISIT") {
      return "Home visit";
    }

    return "Service mode not specified";
  }

  function requestLocation(request) {
    const area = request.serviceArea?.name || "Area not specified";
    const city = request.serviceArea?.city;

    const location = city
      ? `${area}, ${city}`
      : area;

    return `${location} · ${serviceModeLabel(request.serviceMode)}`;
  }

  // 8. DISPLAY REQUEST INFORMATION
  function renderRequest(request) {
    currentRequest = request;

    const device = [
      request.deviceBrand,
      request.deviceModel
    ].filter(Boolean).join(" ") || "Repair request";

    elements.title.textContent =
      `${device} · ${shortIssue(request.description)}`;

    elements.location.textContent =
      requestLocation(request);

    elements.description.textContent =
      request.description ||
      "The customer did not add a problem description.";

    // Keep the New Customer badge visible.
    const customerBadge = document.querySelector(".customer-badge");

    if (customerBadge) {
      customerBadge.hidden = false;
    }

    // Display fault evidence.
    const photo = Array.isArray(request.photos)
      ? request.photos[0]
      : null;

    if (photo?.url || photo?.thumbUrl) {
      elements.photo.src = photo.url || photo.thumbUrl;
      elements.photo.alt = `Fault evidence for ${device}`;
      elements.photo.hidden = false;

      elements.photoCaption.textContent =
        request.id === "request-001"
          ? "Photo shared by Daniel"
          : "Photo shared by customer";

      elements.photoCaption.hidden = false;
      elements.noPhoto.hidden = true;
    } else {
      elements.photo.hidden = true;
      elements.photoCaption.hidden = true;
      elements.noPhoto.hidden = false;
    }

    // Check quote status.
    const deadlinePassed =
      request.quoteDeadline &&
      new Date(request.quoteDeadline).getTime() <= Date.now();

    const hasQuote = Boolean(request.myQuote);

    elements.prepareButton.disabled =
      hasQuote || deadlinePassed;

    if (hasQuote) {
      elements.prepareButton.textContent =
        "Quote Already Submitted";
    } else if (deadlinePassed) {
      elements.prepareButton.textContent =
        "Quote Window Closed";
    } else {
      elements.prepareButton.textContent =
        "Prepare Quote";
    }
  }

  // 9. LOAD REQUEST FROM API OR MOCK DATA
  async function loadRequest() {

    // Display an error if the URL has no request ID.
    function showUnavailable(message) {
      currentRequest = null;

      showPageMessage(message, "error");

      elements.title.textContent = "Request unavailable";
      elements.location.textContent =
        "Request details could not be loaded.";

      elements.description.textContent =
        "Return to your dashboard and try opening this request again.";

      elements.photo.hidden = true;
      elements.photoCaption.hidden = true;
      elements.noPhoto.hidden = true;

      elements.prepareButton.disabled = true;
      elements.prepareButton.textContent = "Request Unavailable";
    }

    if (!requestId) {
      showUnavailable(
        "No request ID was provided in the page URL."
      );

      return;
    }

    // Only show the iPhone demo data for its own demo ID.
    if (!accessToken) {
      if (requestId === mockRequest.id) {
        renderRequest(mockRequest);

        showPageMessage(
          "Demo mode: displaying temporary iPhone request data."
        );
      } else {
        showUnavailable(
          "This request has not been loaded. Connect to the backend to view its actual details."
        );
      }

      return;
    }

    try {
      const query = new URLSearchParams({
        page: "1",
        limit: "50"
      });

      // Fetch the technician's matching requests.
      const result = await apiRequest(
        `/technicians/requests?${query}`
      );

      const requests = Array.isArray(result.items)
        ? result.items
        : [];

      // Find the exact request ID supplied in the URL.
      const request = requests.find(
        item => String(item.id) === String(requestId)
      );

      if (!request) {
        showUnavailable(
          "No matching repair request was found."
        );

        return;
      }

      console.log("Repair request loaded:", request.id);

      renderRequest(request);

    } catch (error) {
      console.error(
        "Could not load repair request:",
        error
      );

      showUnavailable(
        "The backend could not load this request. No demo details have been substituted."
      );
    }
  }

  // 10. OPEN AND CLOSE QUOTE FORM
  function openQuoteModal() {
    if (!currentRequest) return;

    lastFocusedElement = document.activeElement;

    elements.formMessage.hidden = true;
    elements.modal.hidden = false;

    document.body.classList.add("modal-open");

    elements.closeModal.focus();
  }

  function closeQuoteModal() {
    elements.modal.hidden = true;

    document.body.classList.remove("modal-open");

    if (lastFocusedElement) {
      lastFocusedElement.focus();
    }
  }

  // 11. ADD PARTS TO QUOTE
  function addPartRow() {
    const row = document.createElement("div");
    row.className = "part-row";

    const nameLabel = document.createElement("label");
    nameLabel.className = "part-name";
    nameLabel.append("Part name");

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "part-input-name";
    nameInput.placeholder = "e.g. iPhone 13 screen";
    nameInput.maxLength = 100;

    nameLabel.appendChild(nameInput);

    const gradeLabel = document.createElement("label");
    gradeLabel.append("Part grade");

    const gradeSelect = document.createElement("select");
    gradeSelect.className = "part-input-grade";

    const grades = [
      ["ORIGINAL", "Original"],
      ["COMPATIBLE", "Compatible"],
      ["USED", "Used"]
    ];

    grades.forEach(([value, label]) => {
      const option = document.createElement("option");

      option.value = value;
      option.textContent = label;

      gradeSelect.appendChild(option);
    });

    gradeLabel.appendChild(gradeSelect);

    const costLabel = document.createElement("label");
    costLabel.append("Cost (₦)");

    const costInput = document.createElement("input");
    costInput.type = "number";
    costInput.className = "part-input-cost";
    costInput.min = "0";
    costInput.step = "1";
    costInput.placeholder = "e.g. 45000";

    costLabel.appendChild(costInput);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-part-button";
    removeButton.textContent = "Remove part";

    removeButton.addEventListener("click", () => {
      row.remove();
      updateQuoteTotal();
    });

    row.append(
      nameLabel,
      gradeLabel,
      costLabel,
      removeButton
    );

    elements.quoteParts.appendChild(row);
  }

  // 12. CALCULATE ESTIMATED TOTAL
  function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(amount);
  }

  function readNumber(selector) {
    const input = document.querySelector(selector);
    const value = Number(input.value);

    return Number.isFinite(value) ? value : 0;
  }

  function updateQuoteTotal() {
    const diagnosisFee = readNumber("#diagnosis-fee");
    const labour = readNumber("#labour-cost");

    const partCosts = Array.from(
      document.querySelectorAll(".part-input-cost")
    ).reduce((sum, input) => {
      return sum + (Number(input.value) || 0);
    }, 0);

    const total = diagnosisFee + labour + partCosts;

    elements.total.textContent =
      `Estimated total: ${formatNaira(total)}`;
  }

  // 13. COLLECT QUOTE INFORMATION
  function collectQuote() {
    const diagnosisFee = readNumber("#diagnosis-fee");
    const labour = readNumber("#labour-cost");
    const estimatedHours = readNumber("#estimated-hours");
    const warrantyDays = readNumber("#warranty-days");

    const lines = [];

    document.querySelectorAll(".part-row").forEach(row => {
      const name = row.querySelector(".part-input-name").value.trim();

      const grade = row.querySelector(".part-input-grade").value;

      const costValue = row.querySelector(".part-input-cost").value.trim();

      // Ignore completely empty part rows.
      if (!name && !costValue) return;

      if (!name || !costValue) {
        throw new Error(
          "Complete the part name and cost, or remove the empty part row."
        );
      }

      const cost = Number(costValue);

      if (!Number.isFinite(cost) || cost < 0) {
        throw new Error("Part cost must be zero or greater.");
      }

      lines.push({
        name,
        grade,
        cost
      });
    });

    if (diagnosisFee < 0 || labour < 0) {
      throw new Error(
        "Diagnosis fee and labour must be zero or greater."
      );
    }

    if (labour <= 0) {
      throw new Error("Enter the labour cost.");
    }

    if (estimatedHours <= 0) {
      throw new Error("Estimated hours must be greater than zero.");
    }

    if (warrantyDays < 7) {
      throw new Error("Warranty must be at least 7 days.");
    }

    // Matches the quote body in the API PDF.
    return {
      diagnosisFee,
      labour,
      estimatedHours,
      warrantyDays,
      lines
    };
  }

  // 14. SUBMIT QUOTE
  async function submitQuote(event) {
    event.preventDefault();

    elements.formMessage.hidden = true;

    let quote;

    try {
      quote = collectQuote();
    } catch (error) {
      showFormMessage(error.message, "error");
      return;
    }

    // No real API submission in mock mode.
    if (!accessToken) {
      showFormMessage(
        "Demo mode: your quote details are valid, but no quote has been sent to the backend."
      );

      console.log("Temporary demo quote:", quote);

      return;
    }

    elements.submitButton.disabled = true;
    elements.submitButton.textContent = "Submitting...";

    try {
      await apiRequest(
        `/requests/${encodeURIComponent(currentRequest.id)}/quotes`,
        {
          method: "POST",
          body: JSON.stringify(quote)
        }
      );

      showFormMessage("Your quote was submitted successfully.");

      elements.prepareButton.disabled = true;
      elements.prepareButton.textContent = "Quote Submitted";

      elements.submitButton.textContent = "Submitted";

      console.log("Quote submitted successfully.");

    } catch (error) {
      let message = error.message;

      if (error.code === "NOT_VERIFIED" || error.status === 403) {
        message =
          "Your technician account must be verified before submitting a quote.";
      } else if (error.code === "QUOTE_EXISTS" || error.status === 409) {
        message =
          "You already have an active quote for this request.";
      } else if (error.code === "WINDOW_CLOSED" || error.status === 422) {
        message =
          "The quote window has closed or this request is no longer available.";
      }

      showFormMessage(message, "error");

      elements.submitButton.disabled = false;
      elements.submitButton.textContent = "Submit Quote";
    }
  }

  // 15. NAVIGATION PLACEHOLDERS
  document.querySelectorAll("[data-placeholder-nav]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();

      showPageMessage(
        `${link.dataset.placeholderNav} navigation will be connected when that screen is ready.`
      );
    });
  });

  // 16. CONNECT BUTTONS AND FORM EVENTS
  elements.prepareButton.addEventListener(
    "click",
    openQuoteModal
  );

  elements.closeModal.addEventListener(
    "click",
    closeQuoteModal
  );

  elements.modal.addEventListener("click", event => {
    if (event.target === elements.modal) {
      closeQuoteModal();
    }
  });

  elements.addPart.addEventListener(
    "click",
    addPartRow
  );

  elements.quoteForm.addEventListener(
    "input",
    updateQuoteTotal
  );

  elements.quoteForm.addEventListener(
    "submit",
    submitQuote
  );

  document.addEventListener("keydown", event => {
    if (
      event.key === "Escape" &&
      !elements.modal.hidden
    ) {
      closeQuoteModal();
    }
  });

  // 17. INITIALISE SCREEN
  updateQuoteTotal();
  loadRequest();
});
