console.log("RepairHub Repair Record JavaScript is connected!");

// ======================================================
// TASK 1: SELECT PAGE ELEMENTS & READ URL PARAMETERS
// ======================================================

const backBtn = document.querySelector("#back");
const repairTitleEl = document.querySelector("#repair-title");
const repairStatusEl = document.querySelector("#repair-status");
const completedDateEl = document.querySelector("#completed-date");

const fittedPartsListEl = document.querySelector("#fitted-parts-list");
const paidAmountEl = document.querySelector("#paid-amount");
const paymentMethodEl = document.querySelector("#payment-method");

const warrantySummaryEl = document.querySelector("#warranty-summary");
const warrantyEndDateEl = document.querySelector("#warranty-end-date");
const repairPhotoEl = document.querySelector("#repair-photo");
const repairPhotoFigureEl = document.querySelector("#repair-photo-figure");
const warrantyClaimDeadlineEl = document.querySelector("#warranty-claim-deadline");

const urlParams = new URLSearchParams(window.location.search);
const recordId = urlParams.get("record") || urlParams.get("quote") || "r1";

const LOCAL_REPAIR_RECORDS = {
  r1: {
    id: "r1",
    quoteId: "q1",
    title: "iPhone 13 screen replacement",
    status: "Completed",
    completedDate: "25 Nov 26",
    completedIsoDate: "2026-11-25",
    partsFitted: [
      {
        name: "Original Screen",
        grade: "Compatible",
        cost: 62000,
      },
      {
        name: "Adhesive strip set",
        grade: "Original",
        cost: 1500,
      },
    ],
    amountPaid: 78500,
    paymentMethod: "Cash",
    warrantyDays: 30,
    warrantyEndText: "25 Dec 2025",
    warrantyEndIsoDate: "2025-12-25",
    claimDeadlineText: "25 Dec 2026",
    claimDeadlineIsoDate: "2026-12-25",
    photoUrl: "../assets/repair-completed.jpg",
    photoAlt: "Technician working on a phone during screen replacement",
    photoCaption: "Repair Completed",
  },
};

// ======================================================
// TASK 2: BUILD & LOAD COMPLETED REPAIR RECORD DATA
// ======================================================

function getRepairRecordData() {
  // Later, your separate api/recordsApi.js module can supply data here instead of LOCAL_REPAIR_RECORDS
  const baseRecord = LOCAL_REPAIR_RECORDS[recordId] || LOCAL_REPAIR_RECORDS.r1;
  const normalizedParts = Array.isArray(baseRecord.partsFitted)
    ? baseRecord.partsFitted.map((part) => ({
        ...part,
        grade: formatPartGrade(part.grade),
      }))
    : [];

  return {
    ...baseRecord,
    partsFitted: normalizedParts,
  };
}

function loadRepairRecord() {
  const recordData = getRepairRecordData();
  renderRepairSummary(recordData);
  renderFittedParts(recordData.partsFitted);
  renderPaymentInfo(recordData);
  renderWarrantyInfo(recordData);
  renderRepairPhoto(recordData);
  syncBackLink(recordData);
}

// ======================================================
// TASK 3: RENDER SUMMARY, PARTS, PAYMENT & WARRANTY
// ======================================================

function renderRepairSummary(record) {
  if (repairTitleEl) {
    repairTitleEl.textContent = record.title;
  }

  if (repairStatusEl) {
    repairStatusEl.textContent = record.status || "Completed";
  }

  if (completedDateEl) {
    completedDateEl.textContent = record.completedDate;
    if (completedDateEl.tagName === "TIME" && record.completedIsoDate) {
      completedDateEl.setAttribute("datetime", record.completedIsoDate);
    }
  }
}

function renderFittedParts(parts) {
  if (!fittedPartsListEl || !Array.isArray(parts)) return;

  if (parts.length === 0) {
    fittedPartsListEl.innerHTML = `
      <li class="px-5 py-3.5 text-sm text-slate-500">
        No parts recorded for this repair.
      </li>
    `;
    return;
  }

  fittedPartsListEl.innerHTML = parts
    .map(
      (part) => `
        <li class="flex items-center justify-between gap-4 px-5 py-3.5">
          <div>
            <h3 class="text-sm font-medium text-slate-900">${escapeHtml(part.name)}</h3>
            <p class="mt-0.5 text-xs font-medium text-slate-500">${escapeHtml(part.grade)}</p>
          </div>

          <data value="${escapeHtml(String(part.cost ?? 0))}" class="text-sm font-semibold text-slate-900">
            ${escapeHtml(formatNairaAmount(part.cost))}
          </data>
        </li>
      `
    )
    .join("");
}

function renderPaymentInfo(record) {
  if (paidAmountEl) {
    paidAmountEl.textContent = formatNairaAmount(record.amountPaid);
    if (paidAmountEl.tagName === "DATA") {
      paidAmountEl.setAttribute("value", String(record.amountPaid ?? 0));
    }
  }

  if (paymentMethodEl) {
    const methodLabel = record.paymentMethod || "Cash";
    paymentMethodEl.textContent = `Recorded · ${methodLabel}`;
  }
}

function renderWarrantyInfo(record) {
  const days = Number(record.warrantyDays ?? 7);
  const endDisplay = record.warrantyEndText || record.claimDeadlineText || "";
  const endIso = record.warrantyEndIsoDate || record.claimDeadlineIsoDate || "";

  if (warrantySummaryEl) {
    warrantySummaryEl.innerHTML = `${escapeHtml(String(days))} days · Ends <time id="warranty-end-date"${endIso ? ` datetime="${escapeHtml(endIso)}"` : ""}>${escapeHtml(endDisplay)}</time>`;
  } else if (warrantyEndDateEl) {
    warrantyEndDateEl.textContent = endDisplay;
    if (warrantyEndDateEl.tagName === "TIME" && endIso) {
      warrantyEndDateEl.setAttribute("datetime", endIso);
    }
  }

  if (warrantyClaimDeadlineEl) {
    const claimDisplay = record.claimDeadlineText || endDisplay;
    const claimIso = record.claimDeadlineIsoDate || endIso;
    warrantyClaimDeadlineEl.textContent = claimDisplay;
    if (warrantyClaimDeadlineEl.tagName === "TIME" && claimIso) {
      warrantyClaimDeadlineEl.setAttribute("datetime", claimIso);
    }
  }
}

function renderRepairPhoto(record) {
  if (!repairPhotoEl) return;

  if (record.photoUrl) {
    repairphotoEl.oneerror = () => {
        repairPhotoEl.oneerror = null;
        repairPhotoEl.classList.add("hidden");
    };
    repairphotoEl.classList.remove("hidden");
    repairphotoEl.setAttribute("src", record.photoUrl);
    if (record.photoAlt) {
      repairPhotoEl.setAttribute("alt", record.photoAlt);
    }
    if (record.photoCaption && repairPhotoFigureEl) {
      const captionEl = repairPhotoFigureEl.querySelector("figcaption");
      if (captionEl) captionEl.textContent = record.photoCaption;
    }
  } else if (repairPhotoFigureEl) {
    repairPhotoFigureEl.classList.add("hidden");
  }
}

// ======================================================
// TASK 4: INITIALIZE BACK NAVIGATION & PAGE LOAD
// ======================================================

function syncBackLink(record) {
  if (!backBtn) return;

  const targetQuote = record?.quoteId || quoteIdFromUrl();
  if (backBtn.tagName === "A" && targetQuote) {
    backBtn.setAttribute(
      "href",
      `secondrepairprogress.html?quote=${encodeURIComponent(targetQuote)}`
    );
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (backBtn && backBtn.tagName !== "A") {
    backBtn.addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "secondrepairprogress.html";
      }
    });
  }

  loadRepairRecord();
});

// ======================================================
// HELPER 1: FORMAT PART GRADE, NAIRA & URL PARAMS
// ======================================================

function quoteIdFromUrl() {
  return urlParams.get("quote") || "q1";
}

function formatPartGrade(rawGrade) {
  const normalized = (rawGrade || "").trim().toLowerCase();
  if (normalized === "original") return "Original";
  if (normalized === "compatible") return "Compatible";
  if (normalized === "used") return "Used";
  return rawGrade || "Original";
}

function formatNairaAmount(amount) {
  return `₦${Number(amount ?? 0).toLocaleString("en-NG")}`;
}

// ======================================================
// HELPER 2: ESCAPE HTML TO PREVENT XSS
// ======================================================

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

