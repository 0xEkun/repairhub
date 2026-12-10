
document.addEventListener("DOMContentLoaded", () => {
    const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
    const form = document.getElementById("profileForm");
    const backButton = document.getElementById("backButton");
    const uploadInput = document.getElementById("kycUpload");
    const uploadText = document.getElementById("uploadText");
    const uploadFeedback = document.getElementById("uploadFeedback");
    const formFeedback = document.getElementById("formFeedback");

    const fullNameInput = document.getElementById("fullName");
    const phoneInput = document.getElementById("phoneNumber");
    const emailInput = document.getElementById("emailAddress");
    const categorySelect = document.getElementById("primaryCategory");
    const serviceAreaSelect = document.getElementById("serviceArea");
    const submitButton = form.querySelector('[type="submit"]');

    // Read the login token saved by the login screen.
    function getToken() {
        const possibleKeys = [
            "accessToken",
            "access_token",
            "token",
            "authToken"
        ];

        for (const key of possibleKeys) {
            const value = localStorage.getItem(key);
            if (value) return value;
        }

        return null;
    }

    const token = getToken();

    async function apiRequest(endpoint, options = {}) {
        const headers = {
            ...options.headers
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        if (!(options.body instanceof FormData) && options.body) {
            headers["Content-Type"] = "application/json";
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                result.error?.message ||
                result.message ||
                `Request failed (${response.status})`
            );
        }

        return result.data || result;
    }

    // Load the signed-in technician's details.
    async function loadTechnicianDetails() {
        if (!token) {
            formFeedback.textContent = "Please sign in again to continue.";
            return;
        }

        try {
            const result = await apiRequest("/auth/me");

            const user = result.user || {};

            fullNameInput.value = user.fullName || "";
            phoneInput.value = user.phone || "";
            emailInput.value = user.email || "";
        } catch (error) {
            formFeedback.textContent =
                `Could not load your account details: ${error.message}`;
        }
    }

    // Load categories from the backend.
    async function loadCategories() {
        try {
            const result = await apiRequest("/categories");
            const categories = result.items || [];

            categorySelect.innerHTML =
                '<option value="">Select a category</option>';

            categories.forEach(category => {
                const option = document.createElement("option");
                option.value = category.id;
                option.textContent =
                    category.name || category.label || category.title;
                categorySelect.appendChild(option);
            });
        } catch (error) {
            formFeedback.textContent =
                `Could not load categories: ${error.message}`;
        }
    }

    // Load service areas from the backend.
    async function loadServiceAreas() {
        try {
            const result = await apiRequest("/service-areas");
            const areas = result.items || [];

            serviceAreaSelect.innerHTML =
                '<option value="">Select a service area</option>';

            areas.forEach(area => {
                const option = document.createElement("option");
                option.value = area.id;
                option.textContent =
                    area.name || area.label || area.title;
                serviceAreaSelect.appendChild(option);
            });
        } catch (error) {
            formFeedback.textContent =
                `Could not load service areas: ${error.message}`;
        }
    }

    // Back button.
    backButton.addEventListener("click", () => {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = "T.verify.html";
        }
    });

    // Show selected document names.
    uploadInput.addEventListener("change", () => {
        const files = Array.from(uploadInput.files);

        if (files.length === 0) {
            uploadText.textContent = "Upload photos";
            uploadFeedback.textContent = "";
            return;
        }

        uploadText.textContent =
            files.length === 1
                ? "1 file selected"
                : `${files.length} files selected`;

        uploadFeedback.textContent =
            files.map(file => file.name).join(", ");
    });

    // Upload each ID document using the documented endpoint.
    async function uploadIdentificationDocument(file) {
        const formData = new FormData();

        formData.append("type", "ID");
        formData.append("file", file);

        return await apiRequest("/technicians/verification-documents", {
            method: "POST",
            body: formData
        });
    }

    // Submit the form.
    form.addEventListener("submit", async event => {
        event.preventDefault();

        formFeedback.textContent = "";

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (!token) {
            formFeedback.textContent =
                "Your session has expired. Please sign in again.";
            return;
        }

        const files = Array.from(uploadInput.files);

        if (files.length === 0) {
            formFeedback.textContent =
                "Please upload your identification document.";
            return;
        }

        if (files.some(file => file.size > 5 * 1024 * 1024)) {
            formFeedback.textContent =
                "Each document must not exceed 5 MB.";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Uploading...";

        try {
            for (const file of files) {
                await uploadIdentificationDocument(file);
            }

            formFeedback.textContent =
                "Your identification document has been uploaded successfully. Profile creation is pending clarification of the workshop address required by the backend.";

        } catch (error) {
            formFeedback.textContent =
                `Upload failed: ${error.message}`;
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Sign In";
        }
    });

    // Initialise the screen.
    loadTechnicianDetails();
    loadCategories();
    loadServiceAreas();
});
