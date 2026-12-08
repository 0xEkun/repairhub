document.addEventListener("DOMContentLoaded", async () => {
  // === 1. LIVE BACKEND API CONFIGURATION ===
  const API_BASE_URL = 'https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1';

  // Automatically read login token regardless of key name used on Login page
  const accessToken =
    localStorage.getItem("accessToken") || localStorage.getItem("token") || "";

  // Read request ID from URL (?id=...) or fallback storage
  const urlParams = new URLSearchParams(window.location.search);
  const requestId = urlParams.get("id") || localStorage.getItem("currentRequestId");

  // === 2. DOM ELEMENTS ===
  const backBtn = document.getElementById("backBtn");
  const continueQuotesBtn = document.getElementById("continueQuotesBtn");
  const photosGrid = document.getElementById("photosGrid");
  const photoInput = document.getElementById("photoInput");
  const photoCount = document.getElementById("photoCount");
  const photoModal = document.getElementById("photoModal");
  const modalImage = document.getElementById("modalImage");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const navItems = document.querySelectorAll(".nav-item");

  let attachedPhotos = [];

  // === 3. FETCH SAVED REQUEST FROM API (GET /requests/:id) ===
  async function loadRequestFromAPI() {
    if (!requestId) {
      renderPhotos();
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/requests/${encodeURIComponent(requestId)}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken && { Authorization: `Bearer ${accessToken}` })
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load repair request.");
      }

      const req = data.request || data.data || data;

      // Populate UI from backend Request object
      const deviceTitle = [req.deviceBrand, req.deviceModel].filter(Boolean).join(" ").trim();
      if (deviceTitle) {
        document.getElementById("deviceName").textContent = deviceTitle;
      }
      if (req.category?.name || req.categoryName) {
        document.getElementById("deviceCategory").textContent = req.category?.name || req.categoryName;
      }
      if (req.description) {
        document.getElementById("problemDescription").textContent = req.description;
      }
      if (req.serviceArea?.name || req.areaName) {
        document.getElementById("serviceArea").textContent = req.serviceArea?.name || req.areaName;
      }

      const modeLabels = {
        DROP_OFF: "Workshop drop off",
        HOME_VISIT: "Home visit"
      };
      if (req.serviceMode) {
        document.getElementById("serviceMode").textContent =
          modeLabels[req.serviceMode] || req.serviceMode;
      }

      // Populate photos returned by backend
      const mediaList = req.media || req.photos || [];
      attachedPhotos = mediaList.map((item) => ({
        id: item.id || null,
        preview: typeof item === "string" ? item : item.url || item.thumbUrl,
        file: null
      }));
    } catch (error) {
      console.error("Error loading request:", error);
    } finally {
      renderPhotos();
    }
  }

  // === 4. RENDER PHOTOS & "ATTACH PHOTO" CARD ===
  function renderPhotos() {
    photoCount.textContent = `${attachedPhotos.length}/5 attached`;

    const photoCards = attachedPhotos
      .map(
        (item, idx) => `
        <div class="photo-thumb group relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-200">
          <img
            src="${item.preview}"
            alt="Attached photo ${idx + 1}"
            class="h-full w-full object-cover cursor-pointer transition duration-200 group-hover:scale-105"
            data-preview="${item.preview}"
          />
          <button
            type="button"
            data-remove="${idx}"
            aria-label="Remove photo"
            class="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/65 text-white text-xs flex items-center justify-center hover:bg-red-600 transition"
          >
            ✕
          </button>
        </div>`
      )
      .join("");

    const attachCard =
      attachedPhotos.length < 5
        ? `
      <button
        id="attachPhotoBtn"
        type="button"
        class="aspect-square w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white/70 hover:bg-blue-50/40 flex flex-col items-center justify-center gap-2 text-slate-600 hover:text-blue-600 transition p-3"
      >
        <div class="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </div>
        <span class="text-xs font-semibold">Attach photo</span>
      </button>`
        : "";

    photosGrid.innerHTML = photoCards + attachCard;
  }

  // Handle Attach, Remove, and Fullscreen Preview
  photosGrid.addEventListener("click", (e) => {
    if (e.target.closest("#attachPhotoBtn")) {
      photoInput.click();
      return;
    }

    const removeBtn = e.target.closest("[data-remove]");
    if (removeBtn) {
      attachedPhotos.splice(Number(removeBtn.dataset.remove), 1);
      renderPhotos();
      return;
    }

    const previewImg = e.target.closest("[data-preview]");
    if (previewImg) {
      modalImage.src = previewImg.dataset.preview;
      photoModal.style.display = "flex";
    }
  });

  // Upload newly selected photos via POST /media (JPEG, PNG, WebP, max 5MB, max 5)
  photoInput.addEventListener("change", async (e) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxBytes = 5 * 1024 * 1024;
    const files = Array.from(e.target.files);

    for (const file of files) {
      if (attachedPhotos.length >= 5) {
        alert("Maximum of 5 photos allowed.");
        break;
      }
      if (!allowedTypes.includes(file.type)) {
        alert(`${file.name} must be JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > maxBytes) {
        alert(`${file.name} exceeds the 5MB limit.`);
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      const photoEntry = { id: null, preview: previewUrl, file };
      attachedPhotos.push(photoEntry);
      renderPhotos();

      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(`${API_BASE_URL}/media`, {
          method: "POST",
          headers: {
            ...(accessToken && { Authorization: `Bearer ${accessToken}` })
          },
          body: formData
        });

        if (res.ok) {
          const uploaded = await res.json();
          const mediaObj = uploaded.media || uploaded.data || uploaded;
          photoEntry.id = mediaObj.id;
        }
      } catch (err) {
        console.error("Photo upload failed:", err);
      }
    }

    photoInput.value = "";
  });

  // Modal Close
  const closeModal = () => {
    photoModal.style.display = "none";
    modalImage.removeAttribute("src");
  };
  closeModalBtn.addEventListener("click", closeModal);
  photoModal.addEventListener("click", (e) => {
    if (e.target === photoModal) closeModal();
  });

  // === 5. CONTINUE TO QUOTES ===
  continueQuotesBtn.addEventListener("click", () => {
    const nextUrl = requestId
      ? `compare-quotes.html?id=${encodeURIComponent(requestId)}`
      : "compare-quotes.html";
    window.location.href = nextUrl;
  });

  // === 6. NAVIGATION ===
  backBtn.addEventListener("click", () => {
    window.history.back();
  });

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.nav;
      if (target === "home") window.location.href = "dashboard.html";
      if (target === "repairs") window.location.href = "repairs.html";
      if (target === "profile") window.location.href = "profile.html";
    });
  });

  // Initialize page
  loadRequestFromAPI();
});

