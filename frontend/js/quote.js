<<<<<<< HEAD
// ======================================================
// TASK 1: SELECT PAGE ELEMENTS & SET INITIAL STATE
// ======================================================

const contentBox = document.querySelector("#content");
const skeletonBox = document.querySelector("#skeleton");
const errorBox = document.querySelector("#error");
const errorMessage = document.querySelector("#error-msg");
const backBtn = document.querySelector("#back");
const retryBtn = document.querySelector("#retry");
const bookDateInput = document.querySelector("#book-date");

const urlParams = new URLSearchParams(window.location.search);
const quoteId = urlParams.get("quote") || "q1";

let currentQuote = null;
let isSubmitting = false;

const LOCAL_QUOTES = {
  q1: {
    id: "q1",
    status: "active",
    durationDays: 2,
    warrantyDays: 30,
    warrantyNote: "30 days from collection.",
    technician: {
      name: "Emeka Okafor",
      verified: true,
      completedJobs: 48,
    },
    lines: [
      { label: "Diagnosis", summary: "Diagnosis", amount: 0 },
      { label: "Labour", summary: "Labour", amount: 18500 },
      { label: "iPhone 13 screen", summary: "Original Screen", amount: 60000 },
    ],
  },
};

// ======================================================
// TASK 2: LOAD QUOTE DATA (LOCAL FOR NOW; API LATER)
// ======================================================

async function loadQuoteDetails() {
  if (errorBox) errorBox.classList.add("hidden");
  if (skeletonBox) skeletonBox.classList.remove("hidden");

  try {
    // Swap this block for quotesApi.getQuote(quoteId) later when the backend is ready
    currentQuote = LOCAL_QUOTES[quoteId] || LOCAL_QUOTES.q1;
    renderQuoteDetails(currentQuote);
  } catch (error) {
    if (errorMessage) {
      errorMessage.textContent =
        "We could not load this quote right now. Please try again.";
    }
    if (errorBox) errorBox.classList.remove("hidden");
  } finally {
    if (skeletonBox) skeletonBox.classList.add("hidden");
  }
}

// ======================================================
// TASK 3: RENDER QUOTE SUMMARY, ITEMISED LIST & ACTIONS
// ======================================================

function renderQuoteDetails(quote) {
  if (!contentBox || !quote) return;

  const totalAmount = calculateQuoteTotal(quote.lines);
  const isOpen = quote.status === "active";

  const icons = {
    clock: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    job: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  };

  const makeIcon = (path) =>
    `<svg class="h-4 w-4 shrink-0 text-brand-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

  contentBox.innerHTML = `
    <div class="lg:grid lg:grid-cols-5 lg:gap-6">
      <div class="space-y-5 lg:col-span-3">
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-semibold">${escapeHtml(quote.technician.name)}</h2>
              ${quote.technician.verified ? '<span class="rounded-full border border-slate-300 px-2.5 py-0.5 text-xs">Verified</span>' : ""}
            </div>
            <p class="text-lg font-semibold">${formatNairaAmount(totalAmount)}</p>
          </div>
          <div class="mt-4 flex justify-between gap-3 text-sm">
            <ul class="space-y-1 text-slate-700">
              ${quote.lines.map((line) => `<li>· ${escapeHtml(line.summary)} ${formatNairaAmount(line.amount)}</li>`).join("")}
            </ul>
            <ul class="space-y-2 text-slate-600">
              <li class="flex items-center gap-2">${makeIcon(icons.clock)}Ready in ${quote.durationDays} days</li>
              <li class="flex items-center gap-2">${makeIcon(icons.shield)}${quote.warrantyDays}-day warranty</li>
              <li class="flex items-center gap-2">${makeIcon(icons.job)}${quote.technician.completedJobs} completed jobs</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 class="mb-3 px-1 font-semibold">Itemised quote</h2>
          <div class="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div class="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
              <dl class="space-y-2.5">
                ${quote.lines
                  .map(
                    (line) =>
                      `<div class="flex justify-between"><dt class="font-medium">${escapeHtml(line.label)}</dt><dd>${formatNairaAmount(line.amount)}</dd></div>`
                  )
                  .join("")}
              </dl>
              <div class="my-4 border-t border-slate-200"></div>
              <div class="flex items-baseline justify-between text-xl font-semibold">
                <span>Total</span>
                <span>${formatNairaAmount(totalAmount)}</span>
              </div>
              <div class="mt-4 flex justify-between">
                <span class="font-medium">Warranty</span>
                <span>${quote.warrantyDays} days</span>
              </div>
            </div>
            <button id="btn-price" type="button" class="mt-3 min-h-[44px] w-full rounded-lg bg-brand font-medium text-white hover:bg-brand-dark disabled:opacity-50" ${isOpen ? "" : "disabled"}>
              Request Price Change
            </button>
          </div>
        </section>
      </div>

      <div class="mt-5 space-y-5 lg:col-span-2 lg:mt-0 lg:self-start lg:sticky lg:top-20">
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 class="font-semibold">Written warranty</h2>
          <p class="mt-2 text-sm text-slate-700">${escapeHtml(quote.warrantyNote)}</p>
        </section>

        ${isOpen ? "" : `<p class="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This quote is no longer available. Go back to compare the other quotes.</p>`}

        <div class="space-y-3">
          <button id="btn-choose" type="button" class="min-h-[44px] w-full rounded-lg bg-brand font-medium text-white hover:bg-brand-dark disabled:opacity-50" ${isOpen ? "" : "disabled"}>
            Choose this quote
          </button>
          <button id="btn-ask" type="button" class="min-h-[44px] w-full rounded-lg border border-brand bg-white font-medium hover:bg-slate-50">
            Ask a question
          </button>
        </div>

        <p class="text-center text-xs text-slate-500">Contact details are shared once you book.</p>
      </div>
    </div>
  `;

  const priceBtn = document.querySelector("#btn-price");
  const chooseBtn = document.querySelector("#btn-choose");
  const askBtn = document.querySelector("#btn-ask");

  if (priceBtn) {
    priceBtn.addEventListener("click", () => {
      document.querySelector("#dlg-price")?.showModal();
    });
  }

  if (chooseBtn) {
    chooseBtn.addEventListener("click", () => {
      document.querySelector("#dlg-choose")?.showModal();
    });
  }

  if (askBtn) {
    askBtn.addEventListener("click", () => {
      document.querySelector("#dlg-ask")?.showModal();
    });
  }
}

// ======================================================
// TASK 4: WIRE DIALOG MODALS & FORM SUBMISSIONS
// ======================================================

function setupDialogForm(dialogSelector, submitAction, onSuccess) {
  const dialog = document.querySelector(dialogSelector);
  if (!dialog) return;

  const form = dialog.querySelector("form");
  if (!form) return;

  dialog.querySelectorAll("[data-close]").forEach((closeBtn) => {
    closeBtn.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
  });

  new MutationObserver(() => {
    if (dialog.open) {
      document.body.style.overflow = "hidden";
    }
  }).observe(dialog, { attributes: true, attributeFilter: ["open"] });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    isSubmitting = true;
    const submitBtn = form.querySelector("[type=submit]");
    const originalText = submitBtn ? submitBtn.textContent : "";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Please wait…";
    }

    try {
      const formData = Object.fromEntries(new FormData(form));
      await submitAction(formData);
      dialog.close();
      form.reset();
      onSuccess(formData);
    } catch (error) {
      showFeedbackMessage("Something went wrong. Try again.");
    } finally {
      isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

// ======================================================
// TASK 5: INITIALIZE PAGE CONTROLS ON LOAD
// ======================================================

document.addEventListener("DOMContentLoaded", () => {
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (history.length > 1) {
        history.back();
      } else {
        window.location.href = "compare-quotes.html";
      }
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", loadQuoteDetails);
  }

  if (bookDateInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    bookDateInput.min = tomorrow.toISOString().slice(0, 10);
  }

  // Local submissions for now; swap to quotesApi calls when backend is ready
  setupDialogForm(
    "#dlg-choose",
    async (data) => ({ ok: true, data }),
    (data) => {
      showFeedbackMessage("Quote chosen");
      const params = new URLSearchParams(window.location.search);
      params.set("quote", quoteId);
      if (data.mode) params.set("mode", data.mode);
      if (data.date) params.set("date", data.date);
      setTimeout(() => {
        window.location.href = `secondquote.html?${params.toString()}`;
      }, 900);
    }
  );

  setupDialogForm(
    "#dlg-price",
    async (data) => ({ ok: true, data }),
    () => showFeedbackMessage("Price change request sent")
  );

  setupDialogForm(
    "#dlg-ask",
    async (data) => ({ ok: true, data }),
    () => showFeedbackMessage("Question sent")
  );

  loadQuoteDetails();
});

// ======================================================
// TASK 6: VALIDATE SERVICE MODE & DATE BEFORE CONTINUING
// ======================================================

const chooseLink = document.getElementById("btn-choose-quote");

if (chooseLink) {
  chooseLink.addEventListener("click", (e) => {
    e.preventDefault();

    const mode = document.querySelector('input[name="mode"]:checked');
    const dateInput = document.getElementById("book-date");
    const date = dateInput ? dateInput.value : "";

    if (!mode) {
      alert("Please choose one: Drop off at workshop OR Technician visits me.");
      return;
    }

    if (!date) {
      alert("Please pick a preferred date before you continue.");
      if (dateInput) dateInput.focus();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    params.set("mode", mode.value);
    params.set("date", date);
    window.location.href = `pages/secondquote.html?${params.toString()}`;
  });
}

// ======================================================
// HELPER 1: CALCULATE TOTAL & FORMAT NAIRA
// ======================================================

function calculateQuoteTotal(lines) {
  return lines.reduce((sum, line) => sum + line.amount, 0);
}

function formatNairaAmount(amount) {
  return `₦${Number(amount).toLocaleString("en-NG")}`;
}

// ======================================================
// HELPER 2: ESCAPE HTML TO PREVENT XSS
// ======================================================

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// ======================================================
// HELPER 3: SHOW FEEDBACK MESSAGE TOAST
// ======================================================

function showFeedbackMessage(message) {
  let messageBox = document.querySelector("#quote-toast");

  if (!messageBox) {
    messageBox = document.createElement("div");
    messageBox.id = "quote-toast";
    messageBox.className =
      "fixed bottom-8 left-1/2 z-[100] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg";
    messageBox.setAttribute("role", "status");
    messageBox.setAttribute("aria-live", "polite");
    document.body.appendChild(messageBox);
  }

  messageBox.textContent = message;
  clearTimeout(messageBox.hideTimer);
  messageBox.hideTimer = setTimeout(() => {
    messageBox.remove();
  }, 3500);
}

=======
>>>>>>> 23a3b7efa06082ee9b94d5c66b5663e1670d22dc

(function () {
  'use strict';

  try { start(); } catch (e) { console.warn('[quote-data] skipped:', e); }

  function start() {
    var api = window.RepairHubAPI;
    if (!api || !api.config.USE_BACKEND) return;                 // backend switched off: keep preview
    var id = new URLSearchParams(location.search).get('quote');
    if (!id) return;                                             // no ?quote=ID: keep preview

    api.getQuote(id).then(function (res) {
      if (!res.ok) { console.info('[quote-data] backend unavailable, showing preview:', res.error); return; }
      var quote = normalize(res.data);
      if (!quote) { console.info('[quote-data] unexpected response shape, showing preview'); return; }
      render(quote);
    }).catch(function (e) { console.warn('[quote-data] failed, showing preview:', e); });
  }

  // The ONLY place that knows backend field names. These are guesses until the
  // endpoint document confirms them. Returns null when the data isn't usable.
  function normalize(raw) {
    var r = raw && (raw.quote || raw);
    if (!r) return null;
    var tech = r.technician || r.provider || {};
    var items = r.items || r.lineItems || r.lines || [];
    var lines = [];
    for (var i = 0; i < items.length; i++) {
      var label = items[i].label || items[i].name || items[i].description;
      var amount = Number(items[i].amount != null ? items[i].amount : items[i].price);
      if (label && isFinite(amount)) lines.push({ label: String(label), amount: amount });
    }
    var name = tech.fullName || tech.name || r.technicianName;
    if (!name || !lines.length) return null;

    var sum = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var total = Number(r.total != null ? r.total : r.totalAmount);
    var warranty = r.warranty || {};
    return {
      name: String(name),
      verified: tech.verified != null ? tech.verified : tech.isVerified,
      jobs: tech.completedJobs != null ? tech.completedJobs : tech.jobsCompleted,
      days: r.estimatedDays != null ? r.estimatedDays : (r.durationDays != null ? r.durationDays : r.readyInDays),
      warrantyDays: r.warrantyDays != null ? r.warrantyDays : warranty.days,
      warrantyNote: r.warrantyNote || warranty.terms,
      lines: lines,
      total: isFinite(total) ? total : sum,
    };
  }
var naira = function (n) { return '\u20A6' + Number(n).toLocaleString('en-NG'); };
  var all = function (name) { return document.querySelectorAll('[data-bind="' + name + '"]'); };

  // Replaces only the text, so icons and styling stay in place.
  function setText(name, text) {
    all(name).forEach(function (el) {
      var node = el.lastChild;
      while (node && !(node.nodeType === 3 && node.textContent.trim())) node = node.previousSibling;
      if (node) node.textContent = text; else el.textContent = text;
    });
  }

  function render(q) {
    step(function () { setText('name', q.name); });
    step(function () { if (q.verified === false) all('verified').forEach(function (el) { el.hidden = true; }); });
    step(function () { setText('total', naira(q.total)); });
    step(function () { if (q.jobs != null) setText('jobs', q.jobs + ' completed jobs'); });
    step(function () { if (q.days != null) setText('duration', 'Ready in ' + q.days + ' days'); });
    step(function () {
      if (q.warrantyDays == null) return;
      setText('warranty-short', q.warrantyDays + '-day warranty');
      setText('warranty-days', q.warrantyDays + ' days');
    });
    step(function () { if (q.warrantyNote) setText('warranty-note', q.warrantyNote); });

    step(function () {   // short list on the provider card
      all('summary').forEach(function (ul) {
        ul.replaceChildren.apply(ul, q.lines.map(function (l) {
          var li = document.createElement('li');
          li.textContent = '\u00B7 ' + l.label + ' ' + naira(l.amount);
          return li;
        }));
      });
    });
    step(function () {   // itemised rows
      all('lines').forEach(function (dl) {
        dl.replaceChildren.apply(dl, q.lines.map(function (l) {
          var row = document.createElement('div'); row.className = 'flex justify-between';
          var dt = document.createElement('dt'); dt.className = 'font-medium'; dt.textContent = l.label;
          var dd = document.createElement('dd'); dd.textContent = naira(l.amount);
          row.append(dt, dd);
          return row;
        }));
      });
    });
  }

  function step(fn) { try { fn(); } catch (e) { console.warn('[quote-data] step skipped:', e); } }
})();


// Quote Details (preview): opens and closes the dialogs. N


