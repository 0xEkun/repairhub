// ===== API settings =====
// Change this to your backend's live URL
const API_BASE_URL = "https://YOUR-BACKEND-URL/api/v1";

// Set to false once the backend endpoints are ready
const USE_DEMO = true;
const DEMO_CODE = "2580";

// NOT IN THE API DOC YET. Confirm the real paths with the backend team.
const ENDPOINTS = {
  verify: "/auth/phone/verify", // expected body: { code }
  resend: "/auth/phone/resend", // expected body: none
};

// Messages for the error codes in the API doc
const ERROR_MESSAGES = {
  VALIDATION_ERROR: "Please enter the full 4-digit code.",
  TOKEN_INVALID: "That code is wrong or has expired.",
  NO_TOKEN: "Your session has expired. Please log in again.",
  INVALID_TOKEN: "Your session has expired. Please log in again.",
  TOO_MANY_REQUESTS: "Too many attempts. Please wait a moment and try again.",
  UPSTREAM_ERROR: "We couldn't send the code. Please try again.",
  NETWORK_ERROR: "Can't reach the server. Check your connection.",
};

async function apiRequest(path, body) {
  // Demo mode: pretends to be the backend so you can test without it
  if (USE_DEMO) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (path === ENDPOINTS.verify && body.code !== DEMO_CODE) {
      throw { code: "TOKEN_INVALID" };
    }
    return {};
  }

  const accessToken = localStorage.getItem("accessToken");

  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw { code: "NETWORK_ERROR" };
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || !json || !json.success) {
    throw {
      code: json?.error?.code,
      message: json?.error?.message,
    };
  }

  return json.data;
}

function getErrorMessage(error) {
  return (
    ERROR_MESSAGES[error.code] ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

function showMessage(text, type) {
  const message = document.getElementById("message");
  message.textContent = text;
  message.className = "message " + type;
}

// Passes a message to the next page
function saveMessageForNextPage(text, type) {
  sessionStorage.setItem("verifyMessage", JSON.stringify({ text, type }));
}

// Shows a message passed from the previous page
function showSavedMessage() {
  const saved = sessionStorage.getItem("verifyMessage");
  if (saved) {
    const { text, type } = JSON.parse(saved);
    showMessage(text, type);
    sessionStorage.removeItem("verifyMessage");
  }
}

function startResendCountdown(button, seconds) {
  let secondsLeft = seconds;
  button.disabled = true;
  button.textContent = `Resend in ${secondsLeft}s`;

  const timer = setInterval(() => {
    secondsLeft--;
    button.textContent = `Resend in ${secondsLeft}s`;

    if (secondsLeft === 0) {
      clearInterval(timer);
      button.disabled = false;
      button.textContent = "Resend";
    }
  }, 1000);
}