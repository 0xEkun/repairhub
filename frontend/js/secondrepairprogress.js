console.log("RepairHub Second Repair Progress JavaScript is connected!");

// ======================================================
// TASK 1: SELECT PAGE ELEMENTS & READ URL PARAMETERS
// ======================================================

const backBtn = document.querySelector("#back");
const deviceIssueEl = document.querySelector("#device-issue");
const serviceModeEl = document.querySelector("#service-mode");
const bookedForEl = document.querySelector("#booked-for");
const technicianNameEl = document.querySelector("#technician-name");

const newTotalEl = document.querySelector("#new-total");
const originalTotalEl = document.querySelector("#original-total");
const changeReasonEl = document.querySelector("#change-reason");
const addonItemEl = document.querySelector("#addon-item");
const addonTierEl = document.querySelector("#addon-tier");
const addonAmountEl = document.querySelector("#addon-amount");

const approveBtn = document.querySelector("#btn-approve-change");
const rejectBtn = document.querySelector("#btn-reject-change");
const timelineListEl = document.querySelector("#timeline-list");

const urlParams = new URLSearchParams(window.location.search);
const quoteId = urlParams.get("quote") || "q1";
const modeParam = urlParams.get("mode") || "";
const dateParam = urlParams.get("date") || "";

let currentJob = null;
let isDecisionSubmitting = false;

const LOCAL_REPAIR_APPROVALS = {
  q1: {
    id: "q1",
    jobStatus: "Awaiting approval",
    previousState: "Diagnosed", // Track state before Awaiting approval so approval returns to it
    reachedDiagnosed: true, // Per PRD: diagnosis fee applies if rejected after Diagnosed
    diagnosisFee: 0,
    device: "iPhone 13",
    issue: "Cracked screen",
    verified: true,
    serviceMode: "Workshop drop-off",
    bookedFor: "Tue, 12 Aug",
    bookedIsoDate: "2026-08-12",
    technicianName: "Emeka Okafor",
    changeRequest: {
      newTotal: 86500,
      originalTotal: 78500,
      reason: "The display connector is damaged and needs replacement",
      lineItem: {
        name: "Display connector",
        grade: "Compatible",
        amount: 8000,
      },
      decision: null, // "approved" | "rejected" | null
    },
    stages: [
      { label: "Booked", statusText: "Complete", state: "complete" },
      { label: "Diagnosed", statusText: "Complete", state: "complete" },
      { label: "Awaiting approval", statusText: "Current", state: "current" },
      { label: "Repairing", statusText: "Next", state: "next" },
      { label: "Ready", statusText: "", state: "upcoming" },
      { label: "Completed", statusText: "", state: "upcoming" },
    ],
  },
};

// ======================================================
// TASK 2: BUILD & LOAD APPROVAL PROGRESS DATA
// ======================================================

function getApprovalProgressData() {
  const baseJob = LOCAL_REPAIR_APPROVALS[quoteId] || LOCAL_REPAIR_APPROVALS.q1;
  const formattedMode = formatServiceMode(modeParam) || baseJob.serviceMode;
  const formattedDate = formatBookingDate(dateParam) || baseJob.bookedFor;
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
    ? dateParam
    : baseJob.bookedIsoDate;

  return {
    ...baseJob,
    serviceMode: formattedMode,
    bookedFor: formattedDate,
    bookedIsoDate: isoDate,
    changeRequest: {
      ...baseJob.changeRequest,
      lineItem: { ...baseJob.changeRequest.lineItem },
    },
    stages: baseJob.stages.map((stage) => ({ ...stage })),
  };
}

function loadSecondRepairProgress() {
  currentJob = getApprovalProgressData();
  renderRepairSummary(currentJob);
  renderRequestedChange(currentJob.changeRequest);
  renderJobTimeline(currentJob.stages);
  syncActionButtons(currentJob);
}

// ======================================================
// TASK 3: RENDER SUMMARY, REQUESTED CHANGE & TIMELINE
// ======================================================

function renderRepairSummary(job) {
  if (deviceIssueEl) {
    deviceIssueEl.innerHTML = `${escapeHtml(job.device)} · <span class="block font-semibold sm:inline">${escapeHtml(job.issue)}</span>`;
  }

  if (serviceModeEl) {
    serviceModeEl.textContent = job.serviceMode;
  }

  if (bookedForEl) {
    bookedForEl.textContent = job.bookedFor;
    if (bookedForEl.tagName === "TIME" && job.bookedIsoDate) {
      bookedForEl.setAttribute("datetime", job.bookedIsoDate);
    }
  }

  if (technicianNameEl) {
    technicianNameEl.textContent = job.technicianName;
    if (technicianNameEl.tagName === "A") {
      technicianNameEl.setAttribute(
        "href",
        `quote.html?quote=${encodeURIComponent(job.id)}`
      );
    }
  }
}

function renderRequestedChange(change) {
  if (!change) return;

  if (newTotalEl) {
    newTotalEl.textContent = formatNairaAmount(change.newTotal);
    if (newTotalEl.tagName === "DATA") {
      newTotalEl.setAttribute("value", String(change.newTotal));
    }
  }

  if (originalTotalEl) {
    originalTotalEl.textContent = formatNairaAmount(change.originalTotal);
    if (originalTotalEl.tagName === "DATA") {
      originalTotalEl.setAttribute("value", String(change.originalTotal));
    }
  }

  if (changeReasonEl) {
    changeReasonEl.textContent = change.reason;
  }

  if (change.lineItem) {
    if (addonItemEl) addonItemEl.textContent = change.lineItem.name;
    if (addonTierEl) addonTierEl.textContent = change.lineItem.grade;
    if (addonAmountEl) {
      addonAmountEl.textContent = formatNairaAmount(change.lineItem.amount);
      if (addonAmountEl.tagName === "DATA") {
        addonAmountEl.setAttribute("value", String(change.lineItem.amount));
      }
    }
  }
}

function renderJobTimeline(stages) {
  if (!timelineListEl || !Array.isArray(stages)) return;

  const checkIcon = `<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>`;

  timelineListEl.innerHTML = stages
    .map((stage, index) => {
      const isLast = index === stages.length - 1;
      const isComplete = stage.state === "complete";
      const isCurrent = stage.state === "current";
      const isNext = stage.state === "next";
      const lineColor = isComplete ? "bg-brand" : "bg-slate-200";

      const badgeHtml = isComplete
        ? `<span aria-label="Completed" class="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">${checkIcon}</span>`
        : `<span aria-hidden="true" class="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${isCurrent || isNext ? "border-brand bg-white" : "border-slate-300 bg-slate-100"}"></span>`;

      const connectorHtml = isLast
        ? ""
        : `<span class="absolute top-6 left-[11px] h-[calc(100%-24px)] w-0.5 ${lineColor}" aria-hidden="true"></span>`;

      const statusColor = isComplete ? "text-brand" : "text-slate-500";
      const statusHtml = stage.statusText
        ? `<p class="mt-0.5 text-xs font-medium ${statusColor}">${escapeHtml(stage.statusText)}</p>`
        : "";

      const currentAttr = isCurrent ? ' aria-current="step"' : "";

      return `
        <li${currentAttr} class="relative flex items-start gap-3.5 ${isLast ? "" : "pb-6"}">
          ${connectorHtml}
          <div class="flex items-start gap-3.5">
            ${badgeHtml}
            <div class="leading-tight">
              <h3 class="text-sm font-medium text-slate-900">${escapeHtml(stage.label)}</h3>
              ${statusHtml}
            </div>
          </div>
        </li>
      `;
    })
    .join("");
}

function syncActionButtons(job) {
  const alreadyDecided = Boolean(job?.changeRequest?.decision);
  if (approveBtn) approveBtn.disabled = alreadyDecided || isDecisionSubmitting;
  if (rejectBtn) rejectBtn.disabled = alreadyDecided || isDecisionSubmitting;
}

// ======================================================
// TASK 4: HANDLE APPROVE OR REJECT PRICE CHANGE
// ======================================================

async function handleChangeDecision(decision) {
  if (!currentJob || isDecisionSubmitting) return;
  if (currentJob.changeRequest.decision) return;

  isDecisionSubmitting = true;
  syncActionButtons(currentJob);

  try {
    // Swap this block for changesApi.decide(currentJob.id, decision) when backend API is connected
    currentJob.changeRequest.decision = decision;

    if (decision === "approved") {
      currentJob.jobStatus = "Repairing";
      currentJob.stages = currentJob.stages.map((stage) => {
        if (stage.label === "Awaiting approval") {
          return { ...stage, label: "Repairing", statusText: "Current", state: "current" };
        }
        if (stage.label === "Repairing") {
          return { ...stage, label: "Ready", statusText: "Next", state: "next" };
        }
        if (stage.label === "Ready") {
          return { ...stage, label: "Completed", statusText: "", state: "upcoming" };
        }
        return stage;
      });
      renderJobTimeline(currentJob.stages);
      showFeedbackMessage("Price change approved. Job continues.");
    } else {
      currentJob.jobStatus = "Cancelled";
      const feeMessage = currentJob.reachedDiagnosed
        ? `Change rejected. Diagnosis fee (${formatNairaAmount(currentJob.diagnosisFee)}) applies.`
        : "Change rejected. Job cancelled with no fee owed.";
      showFeedbackMessage(feeMessage);
    }
  } catch (error) {
    showFeedbackMessage("Could not record your decision. Please try again.");
  } finally {
    isDecisionSubmitting = false;
    syncActionButtons(currentJob);
  }
}

// ======================================================
// TASK 5: INITIALIZE NAVIGATION & EVENT LISTENERS
// ======================================================

document.addEventListener("DOMContentLoaded", () => {
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "repairprogress.html";
      }
    });
  }

  if (approveBtn) {
    approveBtn.addEventListener("click", () => handleChangeDecision("approved"));
  }

  if (rejectBtn) {
    rejectBtn.addEventListener("click", () => handleChangeDecision("rejected"));
  }

  loadSecondRepairProgress();
});

// ======================================================
// HELPER 1: FORMAT SERVICE MODE, DATE & NAIRA
// ======================================================

function formatServiceMode(rawMode) {
  if (!rawMode) return "";
  const normalized = rawMode.trim().toLowerCase();

  if (normalized === "dropoff" || normalized === "drop-off" || normalized === "workshop") {
    return "Workshop drop-off";
  }
  if (normalized === "visit" || normalized === "technician-visit" || normalized === "home") {
    return "Technician visit";
  }

  return rawMode;
}

function formatBookingDate(rawDate) {
  if (!rawDate) return "";

  const parsed = new Date(`${rawDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return rawDate;
  }

  return parsed.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatNairaAmount(amount) {
  return `₦${Number(amount ?? 0).toLocaleString("en-NG")}`;
}

// ======================================================
// HELPER 2: ESCAPE HTML & SHOW FEEDBACK TOAST
// ======================================================

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function showFeedbackMessage(message) {
  let toast = document.querySelector("#approval-toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "approval-toast";
    toast.className =
      "fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-center text-sm text-white shadow-lg";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  clearTimeout(toast.hideTimer);
  toast.hideTimer = setTimeout(() => {
    toast.remove();
  }, 3500);
}




