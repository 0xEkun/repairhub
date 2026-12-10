
document.addEventListener("DOMContentLoaded", () => {
  console.log("RepairHub Quote is connected!");

  // API URL: set this when the backend confirms the Railway URL.
  const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";

  // Get request ID from the page URL.
  const params = new URLSearchParams(window.location.search);
  const requestId = params.get("id");

  // Get access token.
  function getAccessToken() {
    const keys = ["accessToken", "token"];

    for (const key of keys) {
      const token =
        localStorage.getItem(key) ||
        sessionStorage.getItem(key);

      if (token) return token;
    }

    return null;
  }

  const accessToken = getAccessToken();

  // Form elements.
  const form = document.querySelector("#quoteForm");
  const diagnosisFeeInput = document.querySelector("#diagnosisFee");
  const labourInput = document.querySelector("#labourAmount");
  const partsInput = document.querySelector("#partsAmount");
  const partsQuality = document.querySelector("#partsQuality");
  const readyIn = document.querySelector("#readyIn");
  const warranty = document.querySelector("#warranty");
  const sendQuoteBtn = document.querySelector("#sendQuoteBtn");

  const previewDiagnosisFee = document.querySelector("#previewDiagnosisFee");
  const previewLabour = document.querySelector("#previewLabour");
  const previewParts = document.querySelector("#previewParts");
  const quoteTotal = document.querySelector("#quoteTotal");
  const previewWarranty = document.querySelector("#previewWarranty");

  const requestTitle = document.querySelector(".request-top h2");
  const requestLocation = document.querySelector(".request-summary p");
  const statusBadge = document.querySelector(".status-badge");

  if (
    !form ||
    !diagnosisFeeInput ||
    !labourInput ||
    !partsInput ||
    !partsQuality ||
    !readyIn ||
    !warranty ||
    !sendQuoteBtn
  ) {
    console.error("Quote form elements could not be found.");
    return;
  }

  // Status message.
  const message = document.createElement("p");
  message.id = "quoteMessage";
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");
  message.style.fontSize = "13px";
  message.style.marginTop = "10px";
  message.style.lineHeight = "1.5";

  sendQuoteBtn.insertAdjacentElement("beforebegin", message);

  function showMessage(text, type = "info") {
    message.textContent = text;
    message.style.color =
      type === "error" ? "#D93025" : "#246BFD";
  }

  // Format Naira.
  function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(amount);
  }

  function getAmount(input) {
    const amount = Number(input.value);

    if (!Number.isFinite(amount) || amount < 0) {
      return 0;
    }

    return Math.floor(amount);
  }

  // Update customer preview.
  function updatePreview() {
    const diagnosisFee = getAmount(diagnosisFeeInput);
    const labour = getAmount(labourInput);
    const parts = getAmount(partsInput);

    const total = diagnosisFee + labour + parts;

    if (previewDiagnosisFee) {
      previewDiagnosisFee.textContent = formatNaira(diagnosisFee);
    }

    previewLabour.textContent = formatNaira(labour);
    previewParts.textContent = formatNaira(parts);
    quoteTotal.textContent = formatNaira(total);
    previewWarranty.textContent = warranty.value;
  }

  // Amount increase and decrease buttons.
  document.querySelectorAll(".amount-control").forEach(button => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.target);
      const step = Number(button.dataset.step);

      if (!input || !Number.isFinite(step)) return;

      input.value = Math.max(
        0,
        getAmount(input) + step
      );

      updatePreview();
    });
  });

  [diagnosisFeeInput, labourInput, partsInput, warranty].forEach(input => {
    input.addEventListener("input", updatePreview);
    input.addEventListener("change", updatePreview);
  });

  // API request helper.
  async function apiRequest(endpoint, options = {}) {
    if (!API_BASE_URL) {
      throw new Error("The backend API URL has not been configured yet.");
    }

    if (!accessToken) {
      throw new Error("Please log in to your technician account.");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...options.headers
      }
    });

    const responseText = await response.text();
    let result = {};

    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error("The server returned an unreadable response.");
      }
    }

    if (!response.ok || result.success === false) {
      const error = new Error(
        result?.error?.message ||
        result?.message ||
        `Request failed (${response.status}).`
      );

      error.status = response.status;
      error.code = result?.error?.code;

      throw error;
    }

    return result.data ?? result;
  }

  // Load the technician's matching requests.
  async function loadRequest() {
    if (!requestId) {
      showMessage(
        "Request ID is missing. Open this page from a repair request.",
        "error"
      );
      sendQuoteBtn.disabled = true;
      return;
    }

    try {
      const result = await apiRequest(
        "/technicians/requests?page=1&limit=100"
      );

      const requests = result.items || [];

      const request = requests.find(
        item => String(item.id) === String(requestId)
      );

      if (!request) {
        throw new Error(
          "This request was not found in your technician request list."
        );
      }

      // Display real request information.
      const device = [
        request.deviceBrand,
        request.deviceModel
      ].filter(Boolean).join(" ");

      if (requestTitle) {
        requestTitle.textContent =
          `${device || "Repair request"} · ${request.description || "Repair request"}`;
      }

      if (requestLocation) {
        const area = request.serviceArea?.name || "";
        const city = request.serviceArea?.city || "";

        const serviceMode =
          request.serviceMode === "HOME_VISIT"
            ? "Home visit"
            : "Workshop drop-off";

        requestLocation.textContent =
          [area, city, serviceMode].filter(Boolean).join(" · ");
      }

      if (statusBadge) {
        statusBadge.textContent = request.myQuote
          ? "Quote already submitted"
          : "Open for quotes";
      }

      // Stop duplicate submissions if a quote already exists.
      if (request.myQuote) {
        sendQuoteBtn.disabled = true;
        sendQuoteBtn.textContent = "Quote Already Sent";
        showMessage("You already have a quote for this request.", "error");
      } else {
        sendQuoteBtn.disabled = false;
        showMessage("Request loaded successfully.");
      }

    } catch (error) {
      console.error("Could not load request:", error);
      showMessage(error.message, "error");
      sendQuoteBtn.disabled = true;
    }
  }

  // Build quote data using only documented API fields.
  function collectQuote() {
    const diagnosisFee = getAmount(diagnosisFeeInput);
    const labour = getAmount(labourInput);
    const parts = getAmount(partsInput);

    const warrantyDays = parseInt(warranty.value, 10);
    const readyDays = parseInt(readyIn.value, 10);

    if (labour < 0 || parts < 0 || diagnosisFee < 0) {
      throw new Error("Please enter valid amounts.");
    }

    if (!Number.isFinite(warrantyDays) || warrantyDays < 7) {
      throw new Error("Warranty must be at least 7 days.");
    }

    if (!Number.isFinite(readyDays) || readyDays <= 0) {
      throw new Error("Please select a valid turnaround time.");
    }

    const lines = [];

    if (parts > 0) {
      lines.push({
        name: "Repair parts",
        grade: partsQuality.value,
        cost: parts
      });
    }

    return {
      diagnosisFee: diagnosisFee,
      labour: labour,
      estimatedHours: readyDays * 24,
      warrantyDays: warrantyDays,
      lines: lines
    };
  }

  // Submit quote.
  form.addEventListener("submit", async event => {
    event.preventDefault();
    updatePreview();

    if (!requestId) {
      showMessage("Request ID is missing.", "error");
      return;
    }

    let quoteData;

    try {
      quoteData = collectQuote();
    } catch (error) {
      showMessage(error.message, "error");
      return;
    }

    sendQuoteBtn.disabled = true;
    sendQuoteBtn.textContent = "Sending...";

    try {
      const result = await apiRequest(
        `/requests/${encodeURIComponent(requestId)}/quotes`,
        {
          method: "POST",
          body: JSON.stringify(quoteData)
        }
      );

      console.log("Quote submitted:", result);

      showMessage("Your quote was submitted successfully.");

      sendQuoteBtn.textContent = "Quote Sent";

    } catch (error) {
      console.error("Quote submission failed:", error);

      let errorMessage = error.message;

      if (error.code === "NOT_VERIFIED") {
        errorMessage = "Your technician account must be verified before sending quotes.";
      } else if (error.code === "QUOTE_EXISTS") {
        errorMessage = "You already have an active quote for this request.";
      } else if (error.code === "WINDOW_CLOSED") {
        errorMessage = "The 48-hour quote window has closed.";
      } else if (error.code === "NOT_MATCHING") {
        errorMessage = "This request does not match your service category or area.";
      } else if (error.status === 401) {
        errorMessage = "Your session has expired. Please log in again.";
      }

      showMessage(errorMessage, "error");

      sendQuoteBtn.disabled = false;
      sendQuoteBtn.textContent = "Send Quote";
    }
  });

  // Initial setup.
  updatePreview();

  if (!API_BASE_URL || !accessToken) {
    sendQuoteBtn.disabled = true;

    showMessage(
      !API_BASE_URL
        ? "Waiting for the confirmed backend API URL."
        : "Please log in to your technician account.",
      "error"
    );
  } else {
    loadRequest();
  }
});
