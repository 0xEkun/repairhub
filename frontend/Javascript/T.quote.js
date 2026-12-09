
document.addEventListener("DOMContentLoaded", () => {
  console.log("RepairHub Quote is connected!");

  // API SETTINGS
  const API_BASE_URL = (
    window.REPAIRHUB_API_BASE_URL || "http://localhost:5000/api/v1"
  ).replace(/\/$/, "");

  const tokenKeys = [
    "accessToken",
    "access_token",
    "repairhubAccessToken",
    "repairhub_access_token",
    "repairhub_token",
    "authToken",
    "token"
  ];

  // GET REQUEST ID FROM URL
  const params = new URLSearchParams(window.location.search);
  const requestId = params.get("id");

  // GET ACCESS TOKEN
  function getAccessToken() {
    if (window.REPAIRHUB_ACCESS_TOKEN) {
      return window.REPAIRHUB_ACCESS_TOKEN;
    }

    for (const key of tokenKeys) {
      try {
        const token =
          localStorage.getItem(key) || sessionStorage.getItem(key);

        if (token) return token;
      } catch (error) {
        console.warn("Could not read access token:", error);
      }
    }

    return null;
  }

  const accessToken = getAccessToken();

  // HTML ELEMENTS
  const form = document.querySelector("#quoteForm");
  const diagnosis = document.querySelector("#diagnosis");
  const labourInput = document.querySelector("#labourAmount");
  const partsInput = document.querySelector("#partsAmount");
  const partsQuality = document.querySelector("#partsQuality");
  const readyIn = document.querySelector("#readyIn");
  const warranty = document.querySelector("#warranty");

  const previewLabour = document.querySelector("#previewLabour");
  const previewParts = document.querySelector("#previewParts");
  const quoteTotal = document.querySelector("#quoteTotal");
  const previewWarranty = document.querySelector("#previewWarranty");

  const sendQuoteBtn = document.querySelector("#sendQuoteBtn");

  if (
    !form ||
    !diagnosis ||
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

  // STATUS MESSAGE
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

  // FORMAT NAIRA
  function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(amount);
  }

  // GET VALID AMOUNT
  function getAmount(input) {
    const amount = Number(input.value);

    if (!Number.isFinite(amount) || amount < 0) {
      return 0;
    }

    return Math.floor(amount);
  }

  // UPDATE CUSTOMER PREVIEW
  function updatePreview() {
    const labour = getAmount(labourInput);
    const parts = getAmount(partsInput);
    const total = labour + parts;

    previewLabour.textContent = formatNaira(labour);
    previewParts.textContent = formatNaira(parts);
    quoteTotal.textContent = formatNaira(total);
    previewWarranty.textContent = warranty.value;
  }

  // PLUS AND MINUS BUTTONS
  const amountButtons = document.querySelectorAll(".amount-control");

  amountButtons.forEach(button => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.target;
      const step = Number(button.dataset.step);
      const input = document.getElementById(targetId);

      if (!input || !Number.isFinite(step)) return;

      const currentAmount = getAmount(input);
      const nextAmount = Math.max(0, currentAmount + step);

      input.value = nextAmount;
      updatePreview();
    });
  });

  // UPDATE PREVIEW WHEN VALUES CHANGE
  [labourInput, partsInput, warranty].forEach(input => {
    input.addEventListener("input", updatePreview);
    input.addEventListener("change", updatePreview);
  });

  // API REQUEST FUNCTION
  async function apiRequest(endpoint, options = {}) {
    if (!accessToken) {
      throw new Error("You are not logged in. Please sign in again.");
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

    return Object.prototype.hasOwnProperty.call(result, "data")
      ? result.data
      : result;
  }

  // BUILD QUOTE DATA
  function collectQuote() {
    const labour = getAmount(labourInput);
    const parts = getAmount(partsInput);

    if (!diagnosis.value.trim()) {
      throw new Error("Please enter the diagnosis.");
    }

    if (labour <= 0) {
      throw new Error("Please enter a valid labour amount.");
    }

    if (parts < 0) {
      throw new Error("Parts amount cannot be negative.");
    }

    const warrantyDays = parseInt(warranty.value, 10);

    if (!Number.isFinite(warrantyDays) || warrantyDays < 7) {
      throw new Error("Warranty must be at least 7 days.");
    }

    // Convert selected days into API-required hours.
    const readyDays = parseInt(readyIn.value, 10);
    const estimatedHours = readyDays * 24;

    // Convert parts quality to API enum values.
    const gradeMap = {
      Original: "ORIGINAL",
      OEM: "COMPATIBLE",
      Compatible: "COMPATIBLE"
    };

    const grade = gradeMap[partsQuality.value];

    // Use the device name shown in the request summary.
    const requestTitle =
      document.querySelector(".request-top h2")?.textContent || "Repair request";

    const deviceName = requestTitle.split("·")[0].trim();

    const lines = [];

    if (parts > 0) {
      lines.push({
        name: `${deviceName} screen`,
        grade: grade,
        cost: parts
      });
    }

    return {
      diagnosisFee: 0,
      labour: labour,
      estimatedHours: estimatedHours,
      warrantyDays: warrantyDays,
      lines: lines
    };
  }

  // SUBMIT QUOTE
  form.addEventListener("submit", async event => {
    event.preventDefault();

    updatePreview();

    if (!requestId) {
      showMessage(
        "Request ID is missing. Open this page from a repair request before sending a quote.",
        "error"
      );
      return;
    }

    if (!accessToken) {
      showMessage(
        "Demo mode: no access token found. Your quote has not been sent to the backend.",
        "error"
      );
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
      sendQuoteBtn.disabled = true;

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

  // INITIAL PREVIEW
  updatePreview();

});
