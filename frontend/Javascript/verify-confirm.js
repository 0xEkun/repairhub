const code = sessionStorage.getItem("verificationCode");
const digits = document.querySelectorAll(".otp-digit");
const form = document.getElementById("confirm-form");
const verifyButton = document.getElementById("verify-button");
const resendButton = document.getElementById("resend-button");

// No code entered yet, so send the customer back to page 1
if (!code || code.length !== digits.length) {
  window.location.href = "verify.html";
} else {
  digits.forEach((digit, i) => {
    digit.textContent = code[i];
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  verifyButton.disabled = true;
  verifyButton.textContent = "Verifying...";
  showMessage("", "");

  try {
    await apiRequest(ENDPOINTS.verify, { code });
    sessionStorage.removeItem("verificationCode");
    verifyButton.textContent = "Verified";
    showMessage("Verified successfully!", "success");
    // Send the customer to the next page once it exists, e.g.:
    // window.location.href = "dashboard.html";
  } catch (error) {
    // Wrong code: go back to page 1 and show why
    sessionStorage.removeItem("verificationCode");
    saveMessageForNextPage(getErrorMessage(error), "error");
    window.location.href = "verify.html";
  }
});

resendButton.addEventListener("click", async () => {
  resendButton.disabled = true;
  resendButton.textContent = "Sending...";

  try {
    await apiRequest(ENDPOINTS.resend);
    sessionStorage.removeItem("verificationCode");
    saveMessageForNextPage("A new code has been sent to your phone.", "success");
    window.location.href = "verify.html";
  } catch (error) {
    showMessage(getErrorMessage(error), "error");
    resendButton.disabled = false;
    resendButton.textContent = "Resend";
  }
});