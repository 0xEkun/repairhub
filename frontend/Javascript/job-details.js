
(function () {
  "use strict";

  // ==========================================
  // REPAIRHUB - TECHNICIAN JOB DETAILS
  // ==========================================

  const API_BASE_URL = "https://repairhub-backend-production-f8d0ba67.up.railway.app/api/v1";
  const params = new URLSearchParams(window.location.search);
  const jobId = params.get("id");

  let currentJob = null;
  let partsSaved = false;

  const $ = (id) => document.getElementById(id);

  const elements = {
    jobTitle: $("job-title"),
    jobLocation: $("job-location"),
    jobServiceMode: $("job-service-mode"),
    jobCustomer: $("job-customer"),
    currentState: $("current-state"),
    jobStepper: $("job-stepper"),
    startRepairBtn: $("start-repair-btn"),

    faultDescription: $("fault-description"),
    faultPhoto: $("fault-photo"),
    diagnosisEvidenceLink: $("diagnosis-evidence-link"),

    diagnosisSection: $("diagnosis-section"),
    diagnosisForm: $("diagnosis-form"),
    diagnosisNote: $("diagnosis-note"),
    diagnosisPhoto: $("diagnosis-photo"),

    partsSection: $("parts-section"),
    partsForm: $("parts-form"),
    partName: $("part-name"),
    partGrade: $("part-grade"),
    partCost: $("part-cost"),
    warrantyDays: $("warranty-days"),

    priceChangeSection: $("price-change-section"),
    priceChangeForm: $("price-change-form"),
    editPriceBtn: $("edit-price-btn"),
    changeReason: $("change-reason"),
    changePartName: $("change-part-name"),
    changePartGrade: $("change-part-grade"),
    changePartCost: $("change-part-cost"),
    originalScopePossible: $("original-scope-possible"),

    timelineItems: $("timeline-items"),

    quoteLines: $("quote-lines"),
    quoteTotal: $("quote-total"),
    quoteWarranty: $("quote-warranty"),
    warrantyText: $("warranty-text"),

    backBtn: $("back-btn")
  };

  // ==========================================
  // BASIC HELPERS
  // ==========================================

  function getToken() {
    return (
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("accessToken") ||
      sessionStorage.getItem("token")
    );
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(Number(amount) || 0);
  }

  function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  function showMessage(message) {
    let messageBox = $("job-message");

    if (!messageBox) {
      messageBox = document.createElement("p");
      messageBox.id = "job-message";
      messageBox.className =
        "mb-4 rounded-lg bg-white p-3 text-sm text-ink";

      const main = document.querySelector("main");
      main.prepend(messageBox);
    }

    messageBox.textContent = message;
    messageBox.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }

  function setButton(button, text, disabled) {
    if (!button) return;

    button.textContent = text;
    button.disabled = disabled;
    button.classList.toggle("opacity-50", disabled);
    button.classList.toggle("cursor-not-allowed", disabled);
  }

  function hide(element) {
    if (element) element.hidden = true;
  }

  function show(element) {
    if (element) element.hidden = false;
  }

  function unwrapResponse(result) {
    if (result && result.data !== undefined) {
      return result.data;
    }

    return result;
  }

  // ==========================================
  // API REQUEST HELPER
  // ==========================================

  async function apiRequest(endpoint, options = {}) {
    if (!API_BASE_URL) {
      throw new Error(
        "API base URL has not been configured yet."
      );
    }

    const token = getToken();

    if (!token) {
      throw new Error(
        "Please log in first. Your access token was not found."
      );
    }

    const headers = {
      Authorization: "Bearer " + token,
      ...(options.headers || {})
    };

    if (
      options.body &&
      !(options.body instanceof FormData)
    ) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(
      API_BASE_URL + endpoint,
      {
        ...options,
        headers
      }
    );

    let result = {};

    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }

    if (!response.ok) {
      const message =
        result?.error?.message ||
        result?.message ||
        "The request could not be completed.";

      throw new Error(message);
    }

    return unwrapResponse(result);
  }

  function jobEndpoint(path = "") {
    return "/jobs/" + encodeURIComponent(jobId) + path;
  }

  // ==========================================
  // LOAD JOB DETAILS
  // ==========================================

  async function loadJob() {
    try {
      if (!jobId) {
        throw new Error(
          "No job ID was provided in the page URL."
        );
      }

      const result = await apiRequest(
        jobEndpoint()
      );

      currentJob = result.job || result;

      renderJob(currentJob);

      await loadTimeline();

    } catch (error) {
      showMessage(error.message);
      console.error("Job loading error:", error);
    }
  }

  // ==========================================
  // DISPLAY JOB DETAILS
  // ==========================================

  function renderJob(job) {
    if (!job) return;

    const brand = job.deviceBrand || "";
    const model = job.deviceModel || "";

    const deviceName = [brand, model]
      .filter(Boolean)
      .join(" ");

    if (elements.jobTitle) {
      elements.jobTitle.textContent =
        deviceName || "Job details";
    }

    if (elements.jobLocation) {
      const address = job.customer?.address || "";
      const phone = job.customer?.phone || "";

      elements.jobLocation.textContent =
        [address, phone].filter(Boolean).join(" - ") ||
        "Location unavailable";
    }

    if (elements.jobCustomer) {
      elements.jobCustomer.textContent =
        job.customer?.name || "Customer details unavailable";
    }

    if (elements.jobServiceMode) {
      const modes = {
        DROP_OFF: "Workshop drop-off",
        HOME_VISIT: "Home visit"
      };

      elements.jobServiceMode.textContent =
        modes[job.serviceMode] ||
        job.serviceMode ||
        "Service mode unavailable";
    }

    if (elements.currentState) {
      elements.currentState.textContent =
        job.status || "Status unavailable";
    }

    renderStepper(job.status);
    renderQuote(job);
    renderWarranty(job);
    renderActions(job);

    // Do not display sample fault information as real data.
    if (elements.faultDescription) {
      elements.faultDescription.textContent =
        job.prompt || "No additional job description available.";
    }

    // The API job schema does not guarantee a customer fault-photo URL.
    // Hide the sample image instead of presenting it as real evidence.
    if (elements.faultPhoto) {
      hide(elements.faultPhoto);
    }

    if (elements.diagnosisEvidenceLink) {
      elements.diagnosisEvidenceLink.onclick = function (event) {
        event.preventDefault();

        if (elements.timelineItems) {
          elements.timelineItems.scrollIntoView({
            behavior: "smooth"
          });
        }
      };
    }
  }

  // ==========================================
  // JOB STATUS STEPPER
  // ==========================================

  function renderStepper(status) {
    if (!elements.jobStepper) return;

    const step = {
      BOOKED: 1,
      DIAGNOSED: 2,
      PARTS_ORDERED: 2,
      REPAIRING: 3,
      AWAITING_APPROVAL: 3,
      READY: 3,
      COMPLETED: 3
    }[status] || 0;

    elements.jobStepper
      .querySelectorAll("[data-step]")
      .forEach(function (item) {
        const number = Number(item.dataset.step);
        const circle = item.querySelector(".step-circle");

        if (!circle) return;

        if (number <= step) {
          circle.className =
            "step-circle flex h-8 w-8 items-center justify-center rounded-full border-2 border-brand bg-brand text-sm font-semibold text-white";
        } else {
          circle.className =
            "step-circle flex h-8 w-8 items-center justify-center rounded-full border border-gray-400 bg-white text-sm font-semibold text-ink";
        }
      });
  }

  // ==========================================
  // QUOTE DETAILS
  // ==========================================

  function renderQuote(job) {
    const quote = job.quote || {};
    const lines = [];

    if (quote.diagnosisFee !== undefined) {
      lines.push({
        name: "Diagnosis",
        cost: quote.diagnosisFee
      });
    }

    if (quote.labour !== undefined) {
      lines.push({
        name: "Labour",
        cost: quote.labour
      });
    }

    const parts = job.parts || quote.lines || [];

    parts.forEach(function (part) {
      lines.push({
        name: part.name || "Part",
        cost: part.cost
      });
    });

    if (elements.quoteLines) {
      elements.quoteLines.replaceChildren();

      if (lines.length === 0) {
        const item = document.createElement("li");
        item.textContent = "No itemised quote available.";
        elements.quoteLines.appendChild(item);
      }

      lines.forEach(function (line) {
        const item = document.createElement("li");
        item.className =
          "flex items-center justify-between gap-4";

        const name = document.createElement("span");
        name.textContent = line.name;

        const cost = document.createElement("span");
        cost.textContent = formatMoney(line.cost);

        item.append(name, cost);
        elements.quoteLines.appendChild(item);
      });
    }

    if (elements.quoteTotal) {
      const total =
        job.total !== undefined
          ? job.total
          : quote.total;

      elements.quoteTotal.textContent =
        total !== undefined
          ? formatMoney(total)
          : "Unavailable";
    }

    const warrantyDays =
      job.warrantyDays || quote.warrantyDays;

    if (elements.quoteWarranty) {
      elements.quoteWarranty.textContent =
        warrantyDays
          ? warrantyDays + " days"
          : "Unavailable";
    }
  }

  function renderWarranty(job) {
    const days =
      job.warrantyDays ||
      job.quote?.warrantyDays;

    if (elements.warrantyText) {
      elements.warrantyText.textContent = days
        ? days + " days from the date the job is marked ready."
        : "Warranty information unavailable.";
    }
  }

  // ==========================================
  // SHOW ACTIONS BASED ON JOB STATUS
  // ==========================================

  function renderActions(job) {
    const status = job.status;

    hide(elements.diagnosisSection);
    hide(elements.partsSection);
    hide(elements.priceChangeSection);

    if (elements.editPriceBtn) {
      elements.editPriceBtn.disabled = false;
    }

    if (status === "BOOKED") {
      show(elements.diagnosisSection);

      setButton(
        elements.startRepairBtn,
        "Complete Diagnosis First",
        true
      );

      return;
    }

    if (status === "DIAGNOSED") {
      show(elements.partsSection);

      setButton(
        elements.startRepairBtn,
        "Start Repair",
        false
      );

      return;
    }

    if (status === "PARTS_ORDERED") {
      setButton(
        elements.startRepairBtn,
        "Start Repair",
        false
      );

      return;
    }

    if (status === "REPAIRING") {
      createReadyForm();

      setButton(
        elements.startRepairBtn,
        "Mark Job as Ready",
        false
      );

      return;
    }

    if (status === "AWAITING_APPROVAL") {
      setButton(
        elements.startRepairBtn,
        "Waiting for Customer Approval",
        true
      );

      if (elements.editPriceBtn) {
        elements.editPriceBtn.disabled = true;
      }

      return;
    }

    if (status === "READY") {
      setButton(
        elements.startRepairBtn,
        "Job Ready - Awaiting Customer",
        true
      );

      return;
    }

    if (status === "COMPLETED") {
      setButton(
        elements.startRepairBtn,
        "Job Completed",
        true
      );

      return;
    }

    if (status === "CANCELLED") {
      setButton(
        elements.startRepairBtn,
        "Job Cancelled",
        true
      );

      if (elements.editPriceBtn) {
        elements.editPriceBtn.disabled = true;
      }

      return;
    }

    setButton(
      elements.startRepairBtn,
      "Action unavailable",
      true
    );
  }

  // ==========================================
  // UPLOAD PHOTO
  // ==========================================

  async function uploadPhoto(file) {
    if (!file) {
      throw new Error("Please select a photo.");
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        "Only JPEG, PNG and WebP images are allowed."
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error(
        "The photo must not be larger than 5MB."
      );
    }

    const formData = new FormData();
    formData.append("file", file);

    const result = await apiRequest("/media", {
      method: "POST",
      body: formData
    });

    const media = result.media || result;

    if (!media.id) {
      throw new Error(
        "The uploaded photo ID was not returned by the server."
      );
    }

    return media.id;
  }

  // ==========================================
  // SUBMIT TECHNICIAN DIAGNOSIS
  // ==========================================

  if (elements.diagnosisForm) {
    elements.diagnosisForm.addEventListener(
      "submit",
      async function (event) {
        event.preventDefault();

        try {
          const note = elements.diagnosisNote.value.trim();
          const file = elements.diagnosisPhoto.files[0];

          if (!note) {
            throw new Error(
              "Please enter your diagnosis."
            );
          }

          if (!file) {
            throw new Error(
              "Please upload a diagnosis photo."
            );
          }

          const button =
            elements.diagnosisForm.querySelector(
              'button[type="submit"]'
            );

          setButton(button, "Submitting...", true);

          const mediaId = await uploadPhoto(file);

          await apiRequest(
            jobEndpoint("/advance"),
            {
              method: "POST",
              body: JSON.stringify({
                to: "DIAGNOSED",
                note: note,
                mediaIds: [mediaId]
              })
            }
          );

          alert("Diagnosis submitted successfully.");

          elements.diagnosisForm.reset();

          await loadJob();

        } catch (error) {
          alert(error.message);
          console.error("Diagnosis error:", error);

        } finally {
          const button =
            elements.diagnosisForm.querySelector(
              'button[type="submit"]'
            );

          setButton(button, "Submit Diagnosis", false);
        }
      }
    );
  }

  // ==========================================
  // SAVE PARTS AND WARRANTY
  // ==========================================

  if (elements.partsForm) {
    elements.partsForm.addEventListener(
      "submit",
      async function (event) {
        event.preventDefault();

        try {
          const name = elements.partName.value.trim();
          const grade = elements.partGrade.value;
          const cost = Number(elements.partCost.value);
          const warrantyDays = Number(
            elements.warrantyDays.value
          );

          if (!name || !Number.isFinite(cost) || cost < 0) {
            throw new Error(
              "Please enter valid part details and cost."
            );
          }

          if (
            !Number.isInteger(warrantyDays) ||
            warrantyDays < 7
          ) {
            throw new Error(
              "Warranty must be at least 7 days."
            );
          }

          const button =
            elements.partsForm.querySelector(
              'button[type="submit"]'
            );

          setButton(button, "Saving...", true);

          await apiRequest(
            jobEndpoint("/parts-and-warranty"),
            {
              method: "PUT",
              body: JSON.stringify({
                parts: [
                  {
                    name: name,
                    grade: grade,
                    cost: cost
                  }
                ],
                warrantyDays: warrantyDays
              })
            }
          );

          partsSaved = true;

          alert(
            "Parts and warranty saved. You can now start the repair."
          );

          await loadJob();

        } catch (error) {
          alert(error.message);
          console.error("Parts and warranty error:", error);

        } finally {
          const button =
            elements.partsForm.querySelector(
              'button[type="submit"]'
            );

          setButton(
            button,
            "Save Parts and Warranty",
            false
          );
        }
      }
    );
  }

  // ==========================================
  // START REPAIR / MARK READY
  // ==========================================

  if (elements.startRepairBtn) {
    elements.startRepairBtn.addEventListener(
      "click",
      async function () {
        if (!currentJob) return;

        try {
          if (currentJob.status === "DIAGNOSED") {
            if (!partsSaved && !(currentJob.parts || []).length) {
              show(elements.partsSection);

              showMessage(
                "Save the parts and warranty before starting the repair."
              );

              elements.partsSection.scrollIntoView({
                behavior: "smooth"
              });

              return;
            }

            await advanceJob("REPAIRING");
            return;
          }

          if (currentJob.status === "PARTS_ORDERED") {
            await advanceJob("REPAIRING");
            return;
          }

          if (currentJob.status === "REPAIRING") {
            const readyForm = $("ready-form");

            if (readyForm) {
              readyForm.requestSubmit();
            }

            return;
          }

        } catch (error) {
          alert(error.message);
          console.error("Job action error:", error);
        }
      }
    );
  }

  async function advanceJob(nextStatus) {
    setButton(
      elements.startRepairBtn,
      "Updating...",
      true
    );

    try {
      await apiRequest(
        jobEndpoint("/advance"),
        {
          method: "POST",
          body: JSON.stringify({
            to: nextStatus
          })
        }
      );

      alert("Job status updated successfully.");

      await loadJob();

    } finally {
      if (currentJob) {
        renderActions(currentJob);
      }
    }
  }

  // ==========================================
  // READY FORM
  // ==========================================

  function createReadyForm() {
    if ($("ready-form")) return;

    const form = document.createElement("form");
    form.id = "ready-form";
    form.className =
      "mt-4 space-y-3 rounded-xl border border-gray-200 bg-white p-4";

    const heading = document.createElement("h3");
    heading.className = "font-semibold";
    heading.textContent = "Repair completion evidence";

    const note = document.createElement("textarea");
    note.id = "ready-note";
    note.rows = 3;
    note.placeholder = "Add a completion note (optional)";
    note.className =
      "w-full rounded-lg border border-gray-300 p-3 text-sm";

    const label = document.createElement("label");
    label.htmlFor = "ready-photo";
    label.className = "block text-sm font-medium";
    label.textContent = "Completion photo (required)";

    const photo = document.createElement("input");
    photo.id = "ready-photo";
    photo.type = "file";
    photo.accept = "image/jpeg,image/png,image/webp";
    photo.required = true;
    photo.className = "w-full text-sm";

    const button = document.createElement("button");
    button.type = "submit";
    button.className =
      "w-full rounded-md bg-brand py-2.5 text-sm font-medium text-white";
    button.textContent = "Submit Completion Evidence";

    form.append(heading, note, label, photo, button);

    elements.startRepairBtn.insertAdjacentElement(
      "afterend",
      form
    );

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      try {
        const file = photo.files[0];

        if (!file) {
          throw new Error(
            "Please upload a completion photo."
          );
        }

        setButton(button, "Submitting...", true);

        const mediaId = await uploadPhoto(file);

        await apiRequest(
          jobEndpoint("/ready"),
          {
            method: "POST",
            body: JSON.stringify({
              note: note.value.trim(),
              mediaIds: [mediaId]
            })
          }
        );

        alert("Job successfully marked as ready.");

        await loadJob();

      } catch (error) {
        alert(error.message);
        console.error("Ready job error:", error);

      } finally {
        setButton(
          button,
          "Submit Completion Evidence",
          false
        );
      }
    });
  }

  // ==========================================
  // PRICE CHANGE REQUEST
  // ==========================================

  if (elements.editPriceBtn) {
    elements.editPriceBtn.addEventListener(
      "click",
      function () {
        if (!currentJob) return;

        if (
          !["DIAGNOSED", "PARTS_ORDERED", "REPAIRING"].includes(
            currentJob.status
          )
        ) {
          showMessage(
            "A price change cannot be requested in the current job status."
          );

          return;
        }

        elements.priceChangeSection.hidden =
          !elements.priceChangeSection.hidden;

        if (!elements.priceChangeSection.hidden) {
          elements.priceChangeSection.scrollIntoView({
            behavior: "smooth"
          });
        }
      }
    );
  }

  if (elements.priceChangeForm) {
    elements.priceChangeForm.addEventListener(
      "submit",
      async function (event) {
        event.preventDefault();

        try {
          const reason =
            elements.changeReason.value.trim();

          const name =
            elements.changePartName.value.trim();

          const grade =
            elements.changePartGrade.value;

          const cost =
            Number(elements.changePartCost.value);

          if (!reason || !name || !Number.isFinite(cost) || cost < 0) {
            throw new Error(
              "Please enter a reason, item name and valid cost."
            );
          }

          const button =
            elements.priceChangeForm.querySelector(
              'button[type="submit"]'
            );

          setButton(button, "Submitting...", true);

          await apiRequest(
            jobEndpoint("/changes"),
            {
              method: "POST",
              body: JSON.stringify({
                reason: reason,
                lines: [
                  {
                    name: name,
                    grade: grade,
                    cost: cost
                  }
                ],
                originalScopePossible:
                  elements.originalScopePossible.checked
              })
            }
          );

          alert(
            "Price change request submitted. The job is now awaiting customer approval."
          );

          elements.priceChangeForm.reset();
          hide(elements.priceChangeSection);

          await loadJob();

        } catch (error) {
          alert(error.message);
          console.error("Price change error:", error);

        } finally {
          const button =
            elements.priceChangeForm.querySelector(
              'button[type="submit"]'
            );

          setButton(button, "Submit Price Change", false);
        }
      }
    );
  }

  // ==========================================
  // JOB ACTIVITY TIMELINE
  // ==========================================

  async function loadTimeline() {
    if (!elements.timelineItems) return;

    try {
      const result = await apiRequest(
        jobEndpoint("/events?page=1&limit=20")
      );

      const events = result.items || [];

      elements.timelineItems.replaceChildren();

      if (events.length === 0) {
        elements.timelineItems.textContent =
          "No job activity has been recorded yet.";

        return;
      }

      events.forEach(function (event) {
        const item = document.createElement("div");

        item.className =
          "border-b border-gray-100 pb-3 last:border-0";

        const title = document.createElement("p");
        title.className = "font-medium";

        title.textContent =
          event.toStatus ||
          event.type ||
          "Job update";

        const note = document.createElement("p");
        note.className = "mt-1 text-gray-600";

        note.textContent =
          event.note || "No additional note.";

        const actor = document.createElement("p");
        actor.className = "mt-1 text-xs text-gray-500";

        actor.textContent =
          (event.actor?.name || "System") +
          " · " +
          formatDate(event.createdAt);

        item.append(title, note, actor);

        if (Array.isArray(event.photos)) {
          event.photos.forEach(function (photo) {
            if (!photo.url) return;

            const link = document.createElement("a");
            link.href = photo.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className =
              "mt-2 inline-block text-xs text-brand";
            link.textContent = "View evidence photo";

            item.appendChild(link);
          });
        }

        elements.timelineItems.appendChild(item);
      });

    } catch (error) {
      elements.timelineItems.textContent =
        "Unable to load job activity.";

      console.error("Timeline loading error:", error);
    }
  }

  // ==========================================
  // BACK BUTTON
  // ==========================================

  if (elements.backBtn) {
    elements.backBtn.addEventListener("click", function (event) {
      event.preventDefault();

      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "T.dashboard.html";
      }
    });
  }

  // ==========================================
  // INITIALISE PAGE
  // ==========================================

  async function init() {
    if (!API_BASE_URL) {
      showMessage(
        "The API base URL has not been configured. Job details cannot load yet."
      );
      return;
    }

    if (!getToken()) {
      showMessage(
        "Please log in to view this job. No access token was found."
      );
      return;
    }

    if (!jobId) {
      showMessage(
        "No job ID was provided in the page URL."
      );
      return;
    }

    await loadJob();
  }

  init();

})();
