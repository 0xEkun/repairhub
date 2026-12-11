const QUOTE_API_BASE = "/api/v1";
const QUOTE_MOCK_STORAGE_KEY = "repairhub_active_quote_mock_v1";

const quoteState = {
  requestId: new URLSearchParams(window.location.search).get("requestId") || "req-sample-01",
  quoteId: new URLSearchParams(window.location.search).get("quoteId") || "",
  diagnosisFee: 0,
  labour: 18500,
  partName: "iPhone 13 screen",
  partGrade: "ORIGINAL",
  partCost: 60000,
  warrantyDays: 30,
  estimatedHours: 3,
  isDrawerOpen: false,
  isSubmitting: false,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * HELPER: Read Bearer token from localStorage if signed in.
 */
function HELPER_getToken() {
  return localStorage.getItem("repairhub_access_token") || "";
}

/**
 * HELPER: Format integer naira amount (e.g. 78500 -> "₦78,500").
 */
function HELPER_formatNaira(amount) {
  const safe = Number.isFinite(Number(amount)) ? Math.max(0, Math.round(Number(amount))) : 0;
  return `₦${safe.toLocaleString("en-NG")}`;
}

/**
 * HELPER: Compute total quote cost in whole naira from diagnosis, labour, and part cost.
 */
function HELPER_calculateTotal(diagnosisFee, labour, partCost) {
  return (
    Math.max(0, Math.round(Number(diagnosisFee) || 0)) +
    Math.max(0, Math.round(Number(labour) || 0)) +
    Math.max(0, Math.round(Number(partCost) || 0))
  );
}

/**
 * HELPER: Persist quote mockup state locally.
 */
function HELPER_saveQuoteMock() {
  localStorage.setItem(
    QUOTE_MOCK_STORAGE_KEY,
    JSON.stringify({
      requestId: quoteState.requestId,
      quoteId: quoteState.quoteId,
      diagnosisFee: quoteState.diagnosisFee,
      labour: quoteState.labour,
      partName: quoteState.partName,
      partGrade: quoteState.partGrade,
      partCost: quoteState.partCost,
      warrantyDays: quoteState.warrantyDays,
      estimatedHours: quoteState.estimatedHours,
    })
  );
}

/**
 * HELPER: Load saved quote mockup state if present.
 */
function HELPER_loadQuoteMock() {
  try {
    const raw = localStorage.getItem(QUOTE_MOCK_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    Object.assign(quoteState, {
      diagnosisFee: Number(saved.diagnosisFee ?? quoteState.diagnosisFee),
      labour: Number(saved.labour ?? quoteState.labour),
      partName: saved.partName || quoteState.partName,
      partGrade: saved.partGrade || quoteState.partGrade,
      partCost: Number(saved.partCost ?? quoteState.partCost),
      warrantyDays: Number(saved.warrantyDays ?? quoteState.warrantyDays),
      estimatedHours: Number(saved.estimatedHours ?? quoteState.estimatedHours),
      quoteId: saved.quoteId || quoteState.quoteId,
    });
  } catch {
    // Ignore malformed mockup storage
  }
}

/**
 * HELPER: Display status/validation/sync banner at `#quote-feedback`.
 */
function HELPER_setFeedback(message = "", tone = "info") {
  const banner = document.getElementById("quote-feedback");
  if (!banner) return;

  if (!message) {
    banner.textContent = "";
    banner.classList.add("hidden");
    return;
  }

  banner.textContent = message;
  banner.classList.remove(
    "hidden",
    "border-red-200",
    "bg-red-50",
    "text-red-700",
    "border-emerald-200",
    "bg-emerald-50",
    "text-emerald-800",
    "border-slate-200",
    "bg-white",
    "text-slate-700"
  );

  if (tone === "error") {
    banner.classList.add("border-red-200", "bg-red-50", "text-red-700");
  } else if (tone === "success") {
    banner.classList.add("border-emerald-200", "bg-emerald-50", "text-emerald-800");
  } else {
    banner.classList.add("border-slate-200", "bg-white", "text-slate-700");
  }
}

// ============================================================================
// EXPLICIT TASKS
// ============================================================================

/**
 * TASK: Render read-only quote table, total, and warranty from quoteState.
 */
function TASK_renderQuoteSummary() {
  const tbody = document.getElementById("quote-lines-body");
  const totalEl = document.getElementById("quote-total");
  const warrantyEl = document.getElementById("quote-warranty-days");

  const total = HELPER_calculateTotal(
    quoteState.diagnosisFee,
    quoteState.labour,
    quoteState.partCost
  );

  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <th scope="row" class="py-2.5 text-left font-medium text-slate-600">Diagnosis</th>
        <td class="py-2.5 text-right font-medium text-slate-800"><data value="${quoteState.diagnosisFee}">${HELPER_formatNaira(quoteState.diagnosisFee)}</data></td>
      </tr>
      <tr>
        <th scope="row" class="py-2.5 text-left font-medium text-slate-600">Labour</th>
        <td class="py-2.5 text-right font-medium text-slate-800"><data value="${quoteState.labour}">${HELPER_formatNaira(quoteState.labour)}</data></td>
      </tr>
      <tr>
        <th scope="row" class="py-2.5 text-left font-medium text-slate-600">${quoteState.partName}</th>
        <td class="py-2.5 text-right font-medium text-slate-800"><data value="${quoteState.partCost}">${HELPER_formatNaira(quoteState.partCost)}</data></td>
      </tr>
    `;
  }

  if (totalEl) {
    totalEl.value = String(total);
    totalEl.textContent = HELPER_formatNaira(total);
  }

  if (warrantyEl) {
    warrantyEl.value = String(quoteState.warrantyDays);
    warrantyEl.textContent = `${quoteState.warrantyDays} days`;
  }
}

/**
 * TASK: Populate editable drop-down inputs and live total preview from quoteState.
 */
function TASK_syncEditDrawerInputs() {
  const diagInput = document.getElementById("edit-diagnosis-input");
  const labourInput = document.getElementById("edit-labour-input");
  const partNameInput = document.getElementById("edit-part-name-input");
  const partGradeInput = document.getElementById("edit-part-grade-input");
  const partCostInput = document.getElementById("edit-part-cost-input");
  const warrantyInput = document.getElementById("edit-warranty-input");
  const hoursInput = document.getElementById("edit-hours-input");
  const previewTotal = document.getElementById("edit-quote-preview-total");

  if (diagInput) diagInput.value = String(quoteState.diagnosisFee);
  if (labourInput) labourInput.value = String(quoteState.labour);
  if (partNameInput) partNameInput.value = quoteState.partName;
  if (partGradeInput) partGradeInput.value = quoteState.partGrade;
  if (partCostInput) partCostInput.value = String(quoteState.partCost);
  if (warrantyInput) warrantyInput.value = String(quoteState.warrantyDays);
  if (hoursInput) hoursInput.value = String(quoteState.estimatedHours);

  if (previewTotal) {
    previewTotal.textContent = HELPER_formatNaira(
      HELPER_calculateTotal(
        quoteState.diagnosisFee,
        quoteState.labour,
        quoteState.partCost
      )
    );
  }
}

/**
 * TASK: Open or close the collapsible Edit Quote drop-down panel.
 */
function TASK_toggleEditDrawer(forceOpen = null) {
  const nextOpen = typeof forceOpen === "boolean" ? forceOpen : !quoteState.isDrawerOpen;
  quoteState.isDrawerOpen = nextOpen;

  const drawer = document.getElementById("edit-quote-drawer");
  const button = document.getElementById("edit-quote");
  const chevron = document.getElementById("edit-quote-chevron");

  if (nextOpen) {
    TASK_syncEditDrawerInputs();
  }

  if (drawer) drawer.hidden = !nextOpen;
  if (button) button.setAttribute("aria-expanded", String(nextOpen));
  if (chevron) chevron.classList.toggle("rotate-180", nextOpen);
}

/**
 * TASK: Recalculate the preview total inside the drop-down as numbers change.
 */
function TASK_handleDrawerInputChange() {
  const diagVal = document.getElementById("edit-diagnosis-input")?.value;
  const labourVal = document.getElementById("edit-labour-input")?.value;
  const partCostVal = document.getElementById("edit-part-cost-input")?.value;
  const previewTotal = document.getElementById("edit-quote-preview-total");

  if (previewTotal) {
    previewTotal.textContent = HELPER_formatNaira(
      HELPER_calculateTotal(diagVal, labourVal, partCostVal)
    );
  }
}

/**
 * TASK: Validate and send updated quote payload to backend (with mockup fallback).
 */
async function TASK_submitUpdatedQuote(event) {
  event.preventDefault();
  if (quoteState.isSubmitting) return;

  const diagnosisFee = Math.max(
    0,
    Math.round(Number(document.getElementById("edit-diagnosis-input")?.value) || 0)
  );
  const labour = Math.max(
    0,
    Math.round(Number(document.getElementById("edit-labour-input")?.value) || 0)
  );
  const partName =
    document.getElementById("edit-part-name-input")?.value.trim() || "";
  const partGrade =
    document.getElementById("edit-part-grade-input")?.value || "ORIGINAL";
  const partCost = Math.max(
    0,
    Math.round(Number(document.getElementById("edit-part-cost-input")?.value) || 0)
  );
  const warrantyDays = Math.round(
    Number(document.getElementById("edit-warranty-input")?.value) || 0
  );
  const estimatedHours = Math.max(
    1,
    Math.round(Number(document.getElementById("edit-hours-input")?.value) || 1)
  );

  if (!partName) {
    HELPER_setFeedback("Enter a part item name before sending your quote.", "error");
    return;
  }

  if (warrantyDays < 7) {
    HELPER_setFeedback("Warranty period must be at least 7 days.", "error");
    return;
  }

  quoteState.isSubmitting = true;
  const submitBtn = document.getElementById("send-updated-quote");
  if (submitBtn) submitBtn.disabled = true;

  Object.assign(quoteState, {
    diagnosisFee,
    labour,
    partName,
    partGrade,
    partCost,
    warrantyDays,
    estimatedHours,
  });

  TASK_renderQuoteSummary();
  HELPER_saveQuoteMock();

  const quotePayload = {
    diagnosisFee,
    labour,
    estimatedHours,
    warrantyDays,
    lines: [
      {
        name: partName,
        grade: partGrade,
        cost: partCost,
      },
    ],
  };

  const token = HELPER_getToken();
  if (!token) {
    quoteState.isSubmitting = false;
    if (submitBtn) submitBtn.disabled = false;
    TASK_toggleEditDrawer(false);
    HELPER_setFeedback("Quote updated in mockup mode. Ready to ship when connected.", "success");
    return;
  }

  try {
    const endpoint = quoteState.quoteId
      ? `${QUOTE_API_BASE}/quotes/${encodeURIComponent(quoteState.quoteId)}/withdraw`
      : `${QUOTE_API_BASE}/requests/${encodeURIComponent(quoteState.requestId)}/quotes`;

    if (quoteState.quoteId) {
      await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
    }

    const createRes = await fetch(
      `${QUOTE_API_BASE}/requests/${encodeURIComponent(quoteState.requestId)}/quotes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(quotePayload),
      }
    );

    const data = await createRes.json().catch(() => null);
    if (!createRes.ok || data?.success === false) {
      throw new Error(data?.error?.message || "Could not send updated quote.");
    }

    if (data?.data?.quote?.id) {
      quoteState.quoteId = data.data.quote.id;
      HELPER_saveQuoteMock();
    }

    TASK_toggleEditDrawer(false);
    HELPER_setFeedback("Updated quote sent to RepairHub.", "success");
  } catch (err) {
    TASK_toggleEditDrawer(false);
    HELPER_setFeedback(
      `${err.message || "Backend quote endpoint pending"} — saved in local mockup state.`,
      "info"
    );
  } finally {
    quoteState.isSubmitting = false;
    if (submitBtn) submitBtn.disabled = false;
  }
}

/**
 * TASK: Bind event listeners for the Edit Quote drop-down and form.
 */
function TASK_bindQuoteSentEvents() {
  const editBtn = document.getElementById("edit-quote");
  const closeBtn = document.getElementById("cancel-edit-quote");
  const form = document.getElementById("edit-quote-form");

  if (editBtn) editBtn.addEventListener("click", () => TASK_toggleEditDrawer());
  if (closeBtn) {
    closeBtn.addEventListener("click", () => TASK_toggleEditDrawer(false));
  }

  if (form) {
    form.addEventListener("input", TASK_handleDrawerInputChange);
    form.addEventListener("submit", TASK_submitUpdatedQuote);
  }
}

// ============================================================================
// ENTRY POINT
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  HELPER_loadQuoteMock();
  TASK_renderQuoteSummary();
  TASK_syncEditDrawerInputs();
  TASK_bindQuoteSentEvents();
});
