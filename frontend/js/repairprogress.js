console.log("RepairHub Repair Progress JavaScript is connected!");

// ======================================================
// TASK 1: SELECT PAGE ELEMENTS & READ URL PARAMETERS
// ======================================================

const backBtn = document.querySelector("#back");
const deviceIssueEl = document.querySelector("#device-issue");
const serviceModeEl = document.querySelector("#service-mode");
const bookedForEl = document.querySelector("#booked-for");
const technicianNameEl = document.querySelector("#technician-name");
const timelineListEl = document.querySelector("#timeline-list");

const urlParams = new URLSearchParams(window.location.search);
const quoteId = urlParams.get("quote") || "q1";
const modeParam = urlParams.get("mode") || "";
const dateParam = urlParams.get("date") || "";
const stageParam = (urlParams.get("stage") || "").trim().toLowerCase();
const viewParam = (urlParams.get("view") || "").trim().toLowerCase();

const LOCAL_REPAIRS = {
  q1: {
    id: "q1",
    device: "iPhone 13",
    issue: "Cracked screen",
    verified: true,
    serviceMode: "Workshop drop-off",
    bookedFor: "Wed, 25 Nov 2026",
    bookedIsoDate: "2026-11-25",
    technicianName: "Emeka Okafor",
    currentStageIndex: 2, // 0: Booked, 1: Diagnosed, 2: Repairing (Next), 3: Ready, 4: Completed
    stages: [
      { label: "Booked", statusText: "Complete", state: "complete" },
      { label: "Diagnosed", statusText: "Complete", state: "complete" },
      { label: "Repairing", statusText: "Next", state: "next" },
      { label: "Ready", statusText: "", state: "upcoming" },
      { label: "Completed", statusText: "", state: "upcoming" },
    ],
  },
};

// ======================================================
// TASK 2: BUILD & LOAD REPAIR PROGRESS DATA
// ======================================================

function getRepairProgressData() {
  const baseRepair = LOCAL_REPAIRS[quoteId] || LOCAL_REPAIRS.q1;
  const formattedMode = formatServiceMode(modeParam) || baseRepair.serviceMode;
  const formattedDate = formatBookingDate(dateParam) || baseRepair.bookedFor;
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
    ? dateParam
    : baseRepair.bookedIsoDate;

  return {
    ...baseRepair,
    serviceMode: formattedMode,
    bookedFor: formattedDate,
    bookedIsoDate: isoDate,
  };
}

function loadRepairProgress() {
  const repairData = getRepairProgressData();
  renderRepairSummary(repairData);
  renderJobTimeline(repairData.stages);
  maybeRedirectToSecondProgress(repairData);
}

// ======================================================
// TASK 3: RENDER REPAIR SUMMARY & JOB TIMELINE
// ======================================================

function renderRepairSummary(repair) {
  if (deviceIssueEl) {
    deviceIssueEl.innerHTML = `${escapeHtml(repair.device)} · <span class="block font-semibold sm:inline">${escapeHtml(repair.issue)}</span>`;
  }

  if (serviceModeEl) {
    serviceModeEl.textContent = repair.serviceMode;
  }

  if (bookedForEl) {
    bookedForEl.textContent = repair.bookedFor;
    if (bookedForEl.tagName === "TIME" && repair.bookedIsoDate) {
      bookedForEl.setAttribute("datetime", repair.bookedIsoDate);
    }
  }

  if (technicianNameEl) {
    technicianNameEl.textContent = repair.technicianName;
    if (technicianNameEl.tagName === "A") {
      technicianNameEl.setAttribute(
        "href",
        `../quote.html?quote=${encodeURIComponent(repair.id)}`
      );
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
      const isNext = stage.state === "next";
      const lineColor = isComplete ? "bg-brand" : "bg-slate-200";

      const badgeHtml = isComplete
        ? `<span aria-label="Completed" class="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">${checkIcon}</span>`
        : `<span aria-hidden="true" class="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${isNext ? "border-brand bg-white" : "border-slate-300 bg-slate-100"}"></span>`;

      const connectorHtml = isLast
        ? ""
        : `<span class="absolute top-6 left-[11px] h-[calc(100%-24px)] w-0.5 ${lineColor}" aria-hidden="true"></span>`;

      const statusColor = isComplete || isNext ? "text-brand" : "text-slate-500";
      const statusHtml = stage.statusText
        ? `<p class="mt-0.5 text-xs font-medium ${statusColor}">${escapeHtml(stage.statusText)}</p>`
        : "";

      return `
        <li class="relative flex items-start gap-3.5 ${isLast ? "" : "pb-6


