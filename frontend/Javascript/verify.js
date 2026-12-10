const inputs = document.querySelectorAll(".otp-input");
const form = document.getElementById("otp-form");
const verifyButton = document.getElementById("verify-button");
const resendButton = document.getElementById("resend-button");

function getCode() {
  return Array.from(inputs).map((input) => input.value).join("");
}

function goToConfirmPage() {
  sessionStorage.setItem("verificationCode", getCode());
  window.location.href = "verify-confirm.html";
}

function updateState() {
  inputs.forEach((input) => {
    input.classList.toggle("filled", input.value !== "");
  });

  const isComplete = getCode().length === inputs.length;
  verifyButton.disabled = !isComplete;

  // Move to page 2 as soon as all four digits are in
  if (isComplete) {
    goToConfirmPage();
  }
}

inputs.forEach((input, index) => {
  input.addEventListener("focus", () => input.select());

  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "");
    if (input.value && index < inputs.length - 1) {
      inputs[index + 1].focus();
    }
    showMessage("", "");
    updateState();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && input.value === "" && index > 0) {
      event.preventDefault();
      inputs[index - 1].value = "";
      inputs[index - 1].focus();
      updateState();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      inputs[index - 1].focus();
    }
    if (event.key === "ArrowRight" && index < inputs.length - 1) {
      inputs[index + 1].focus();
    }
  });

  input.addEventListener("paste", (event) => {
    event.preventDefault();
    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, inputs.length);

    digits.split("").forEach((digit, i) => {
      inputs[i].value = digit;
    });
    inputs[Math.min(digits.length, inputs.length - 1)].focus();
    updateState();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  goToConfirmPage();
});

resendButton.addEventListener("click", async () => {
  resendButton.disabled = true;
  resendButton.textContent = "Sending...";

  try {
    await apiRequest(ENDPOINTS.resend);
    inputs.forEach((input) => (input.value = ""));
    inputs.forEach((input) => input.classList.remove("filled"));
    inputs[0].focus();
    showMessage("A new code has been sent to your phone.", "success");
    startResendCountdown(resendButton, 30);
  } catch (error) {
    showMessage(getErrorMessage(error), "error");
    resendButton.disabled = false;
    resendButton.textContent = "Resend";
  }
});

showSavedMessage();
inputs[0].focus();