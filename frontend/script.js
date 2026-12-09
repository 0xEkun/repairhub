document.addEventListener("DOMContentLoaded", () => {
  // === LIVE BACKEND API CONFIGURATION ===
  const API_BASE_URL = 'https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1';

  const screens = document.querySelectorAll(".screen");
  const navTriggers = document.querySelectorAll("[data-target]");
  const signupForm = document.getElementById("customer-signup-form");
  const techSignupForm = document.getElementById("tech-signup-form");
  const loginForm = document.getElementById("customer-login-form");
const PhoneInput = document.getElementById("phone").value.trim();
 const techPhone = document.getElementById("tech-phone")
 
 
// Switch between screens cleanly
  function showScreen(targetId) {
    screens.forEach((screen) => {
      screen.classList.remove("active");
    });

    const targetScreen = document.getElementById(targetId);
    if (targetScreen) {
      targetScreen.classList.add("active");
    }
  }

  // Attach click handlers to all navigation buttons/links
  navTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      const targetScreenId = trigger.getAttribute("data-target");
      showScreen(targetScreenId);
    });
  });

  // Reusable live password length checker
  function setupPasswordHint(inputId, hintId) {
    const input = document.getElementById(inputId);
    const hint = document.getElementById(hintId);

    if (input && hint) {
      input.addEventListener("input", () => {
        if (input.value.length >= 8) {
          hint.classList.add("valid");
          hint.textContent = "✓ At least 8 characters";
        } else {
          hint.classList.remove("valid");
          hint.textContent = "At least 8 characters";
        }
      });
    }
  }

  setupPasswordHint("password", "password-hint");
  setupPasswordHint("tech-password", "tech-password-hint");

  // Helper to toggle submit button loading state
  function setButtonLoading(form, isLoading, loadingText, defaultText) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
  btn.disabled = isLoading;
    btn.textContent = isLoading ? loadingText : defaultText;
  }





  // === 1. CUSTOMER SIGN-UP (POST /auth/register) ===
  if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = document.getElementById("email")?.value.trim() || "";
      const password = document.getElementById("password")?.value || "";
      const agreedToTerms = document.getElementById("terms")?.checked;
      const phone = PhoneInput.value.trim();   
const fullName = document.getElementById("fullname").value.trim();
      if (!agreedToTerms) {
        alert("Please agree to the Terms of Service and Privacy Policy.");
        return;
      }

      setButtonLoading(signupForm, true, "Creating account...", "Create Customer Account");

      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName,
            email,
            phone,
            password,
            role: "CUSTOMER"
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Registration failed. Please check your details.");
        }

        const token = data.accessToken || data.token;
        if (token) localStorage.setItem("accessToken", token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

        window.location.href = "dashboard.html";
      } catch (error) {
        console.error("Customer sign-up error:", error);
        alert(error.message || "Could not create account. Please try again.");
        setButtonLoading(signupForm, false, "", "Create Customer Account");
      }
    });
  }

  // === 2. TECHNICIAN SIGN-UP (POST /auth/register) ===
  if (techSignupForm) {
    techSignupForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const fullName = document.getElementById("tech-fullname")?.value.trim() || "";
      const email = document.getElementById("tech-email")?.value.trim() || "";
      const password = document.getElementById("tech-password")?.value || "";
      const phone = techphone.value.trim();
      const specialtySelect = document.getElementById("tech-specialty");
      const specialtyValue = specialtySelect ? specialtySelect.value : "";
      const agreedToTerms = document.getElementById("tech-terms")?.checked;

      if (!agreedToTerms) {
        alert("Please agree to the Technician Terms and Privacy Policy.");
        return;
      }

      setButtonLoading(techSignupForm, true, "Creating account...", "Create Technician Account");

      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName,
            email,
            phone,
            password,
            role: "TECHNICIAN"
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Technician registration failed.");
        }

        const token = data.accessToken || data.token;
        if (token) localStorage.setItem("accessToken", token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        if (specialtyValue) localStorage.setItem("techSpecialtyDraft", specialtyValue);

        window.location.href = "T.profile-setup.html";
      } catch (error) {
        console.error("Technician sign-up error:", error);
        alert(error.message || "Could not create technician account. Please try again.");
        setButtonLoading(techSignupForm, false, "", "Create Technician Account");
      }
    });
  }

  // === 3. LOG-IN SUBMISSION (POST /auth/login) ===
  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = document.getElementById("login-email")?.value.trim() || "";
      const password = document.getElementById("login-password")?.value || "";

      setButtonLoading(loginForm, true, "Logging in...", "Log In");

      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Invalid email or password.");
        }

        const token = data.accessToken || data.token;
        if (token) localStorage.setItem("accessToken", token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

        const role = data.user?.role;
        if (role === "TECHNICIAN") {
          window.location.href = data.user?.profileCompleted
            ? "technician-dashboard.html"
            : "T.profile-setup.html";
        } else {
          window.location.href = "dashboard.html";
        }
      } catch (error) {
        console.error("Login error:", error);
        alert(error.message || "Login failed. Please try again.");
        setButtonLoading(loginForm, false, "", "Log In");
      }
    });
  }
});

