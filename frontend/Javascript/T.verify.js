
const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
const form = document.getElementById("verificationForm");
const inputs = document.querySelectorAll(".code-input");
const resendButton = document.getElementById("resendCode");
const backButton = document.querySelector(".back-button");

inputs.forEach((input, index) => {
    input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "").slice(0, 1);

        if (input.value && index < inputs.length - 1) {
            inputs[index + 1].focus();
        }
    });

    input.addEventListener("keydown", (event) => {
        if (event.key === "Backspace" && !input.value && index > 0) {
            inputs[index - 1].focus();
        }
    });
});

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const code = Array.from(inputs).map(input => input.value).join("");

    if (code.length !== 4) {
        alert("Please enter all four digits.");
        return;
    }

    alert("Verification code entered. Backend verification is not connected yet.");
});

resendButton.addEventListener("click", () => {
    alert("Resend functionality will be connected to the backend.");
});

backButton.addEventListener("click", () => {
    window.history.back();
});
