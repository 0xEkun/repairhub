document.addEventListener("DOMContentLoaded", () => {
  const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";

  const screens = document.querySelectorAll(".screen");
  const navTriggers = document.querySelectorAll("[data-target]");
  const signupForm = document.getElementById("customer-signup-form");
  const techSignupForm = document.getElementById("tech-signup-form");
  const loginForm = document.getElementById("customer-login-form");

  function showScreen(targetId) {
    screens.forEach((screen) => {
      screen.classList.remove("active");
    });

    const targetScreen = document.getElementById(targetId);
    if (targetScreen) {
      targetScreen.classList.add("active");
    }
  }

  navTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      const targetScreenId = trigger.getAttribute("data-target");
      showScreen(targetScreenId);
    });
  });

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

  function setButtonLoading(form, isLoading, loadingText, defaultText) {
    const btn = form?.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = isLoading;
    btn.textContent = isLoading ? loadingText : defaultText;
  }

  function saveAuthSession(payload) {
    const dataBlock = payload?.data && typeof payload.data === "object" ? payload.data : payload;
    const token = dataBlock?.accessToken || dataBlock?.token || "";
    const user = dataBlock?.user || null;

    if (token) {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("repairhub_access_token", token);
    }
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    }

    return { token, user };
  }

  // === 1. CUSTOMER SIGN-UP (POST /auth/register) ===
  if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const fullName =
        (
          document.getElementById("fullname")?.value ??
          document.getElementById("fullName")?.value ??
          ""
        ).trim();
      const email = (document.getElementById("email")?.value ?? "").trim();
      const password = document.getElementById("password")?.value ?? "";
      const phone = (document.getElementById("phone")?.value ?? "").trim();
      const agreedToTerms = Boolean(document.getElementById("terms")?.checked);

      if (!fullName) {
        alert("Please enter your full name.");
        return;
      } else if (!email) {
        alert("Please enter your email address.");
        return;
      } else if (password.length < 8) {
        alert("Password must be at least 8 characters.");
        return;
      } else if (!phone) {
        alert("Please enter your phone number.");
        return;
      } else if (!agreedToTerms) {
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
            role: "CUSTOMER",
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload?.success === false) {
          throw new Error(
            payload?.error?.message ||
              payload?.message ||
              "Registration failed. Please check your details."
          );
        }

        saveAuthSession(payload);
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

      const fullName = (document.getElementById("tech-fullname")?.value ?? "").trim();
      const email = (document.getElementById("tech-email")?.value ?? "").trim();
      const password = document.getElementById("tech-password")?.value ?? "";
      const phone = (document.getElementById("tech-phone")?.value ?? "").trim();
      const specialtySelect = document.getElementById("tech-specialty");
      const specialtyValue = specialtySelect ? specialtySelect.value : "";
      const agreedToTerms = Boolean(document.getElementById("tech-terms")?.checked);

      if (!fullName) {
        alert("Please enter your full name.");
        return;
      } else if (!email) {
        alert("Please enter your email address.");
        return;
      } else if (password.length < 8) {
        alert("Password must be at least 8 characters.");
        return;
      } else if (!phone) {
        alert("Please enter your phone number.");
        return;
      } else if (!agreedToTerms) {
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
            role: "TECHNICIAN",
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload?.success === false) {
          throw new Error(
            payload?.error?.message ||
              payload?.message ||
              "Technician registration failed."
          );
        }

        saveAuthSession(payload);
        if (specialtyValue) {
          localStorage.setItem("techSpecialtyDraft", specialtyValue);
        }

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

      const email = (document.getElementById("login-email")?.value ?? "").trim();
      const password = document.getElementById("login-password")?.value ?? "";

      if (!email) {
        alert("Please enter your email address.");
        return;
      } else if (!password) {
        alert("Please enter your password.");
        return;
      }

      setButtonLoading(loginForm, true, "Logging in...", "Log In");

      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload?.success === false) {
          throw new Error(
            payload?.error?.message ||
              payload?.message ||
              "Invalid email or password."
          );
        }

        const { user } = saveAuthSession(payload);
        const role = String(user?.role || "").toUpperCase();

        if (role === "TECHNICIAN") {
          window.location.href = user?.profileCompleted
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
