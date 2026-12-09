
console.log("RepairHub Compare Quotes JavaScript is connected!");

// ==========================================
// TASK 1: SELECT AND HIGHLIGHT A QUOTE
// ==========================================

const quoteCards = document.querySelectorAll(".quote-card");
const chooseButtons = document.querySelectorAll(".choose-btn");

const continueBtn = document.querySelector("#continue-btn");

let selectedQuote = null;

chooseButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const quoteCard = button.closest(".quote-card");

    const technicianName =
      quoteCard.querySelector("h2").textContent.trim();

    const quotePrice =
      quoteCard.querySelector(".quote-price").textContent.trim();

    selectedQuote = {
      id: quoteCard.dataset.quoteId,
      technician: technicianName,
      price: quotePrice
    };

    // Remove previous selection
    quoteCards.forEach((card) => {
      card.classList.remove("ring-2", "ring-brand");

      const oldButton = card.querySelector(".choose-btn");
      oldButton.textContent = "Choose quote";
    });

    // Highlight selected card
    quoteCard.classList.add("ring-2", "ring-brand");

    button.textContent = "Selected";

    console.log("Selected quote:", selectedQuote);

    showMessage(
      technicianName + "'s quote has been selected."
    );
  });
});


// ==========================================
// TASK 2: DISPLAY FULL COST BREAKDOWN
// ==========================================

const breakdownButtons =
  document.querySelectorAll(".breakdown-btn");

breakdownButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const quoteCard = button.closest(".quote-card");

    const technicianName =
      quoteCard.querySelector("h2").textContent.trim();

    const quotePrice =
      quoteCard.querySelector(".quote-price").textContent.trim();

    const costItems =
      quoteCard.querySelectorAll("div.mt-5 ul:first-of-type li");

    const breakdown = [];

    costItems.forEach((item) => {
      breakdown.push(item.textContent.trim());
    });

    const content = document.createElement("div");
    content.className = "space-y-3";

    const technician = document.createElement("p");
    technician.className = "text-sm text-gray-500";
    technician.textContent = "Technician: " + technicianName;

    const heading = document.createElement("h3");
    heading.className = "font-semibold text-gray-800";
    heading.textContent = "Itemised costs";

    const list = document.createElement("ul");
    list.className = "space-y-2 text-sm text-gray-700";

    breakdown.forEach((item) => {
      const listItem = document.createElement("li");
      listItem.textContent = item;
      list.appendChild(listItem);
    });

    const total = document.createElement("p");
    total.className = "border-t pt-3 font-bold text-gray-900";
    total.textContent = "Total quote: " + quotePrice;

    content.appendChild(technician);
    content.appendChild(heading);
    content.appendChild(list);
    content.appendChild(total);

    showModal("Quote breakdown", content);
  });
});


// ==========================================
// TASK 3: CONTINUE WITH SELECTED QUOTE
// ==========================================

if (continueBtn) {
  continueBtn.addEventListener("click", () => {

    // Check whether a quote has been selected
    if (!selectedQuote) {
      showMessage("Please choose a quote before continuing.");
      return;
    }

    const content = document.createElement("div");
    content.className = "space-y-3";

    const message = document.createElement("p");
    message.className = "text-sm text-gray-600";
    message.textContent =
      "You are about to continue with this technician's quote.";

    const technician = document.createElement("p");
    technician.className = "font-semibold text-gray-900";
    technician.textContent = selectedQuote.technician;

    const price = document.createElement("p");
    price.className = "text-lg font-bold text-brand";
    price.textContent = selectedQuote.price;

    content.appendChild(message);
    content.appendChild(technician);
    content.appendChild(price);

    showModal(
      "Confirm selected quote",
      content,
      [
        {
          label: "Cancel",
          style: "bg-gray-200 text-gray-800",
          action: closeModal
        },
        {
          label: "Confirm selection",
          style: "bg-brand text-white",
          action: () => {
            closeModal();

            showMessage(
              "Quote selected successfully. Backend confirmation is still pending."
            );

            console.log(
              "Confirmed demo quote:",
              selectedQuote
            );
          }
        }
      ]
    );
  });
}


// ==========================================
// TASK 4: BACK BUTTON
// ==========================================

const backBtn = document.querySelector("#back-btn");

if (backBtn) {
  backBtn.addEventListener("click", (event) => {
    // The existing HTML links to dashboard.html.
    // Allow the browser to follow that link.
    console.log("Returning to Dashboard...");
  });
}


// ==========================================
// TASK 5: BOTTOM NAVIGATION
// ==========================================

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {

    const selectedPage = link.dataset.nav;

    if (selectedPage === "dashboard") {
      // Allow the existing dashboard.html link to work.
      return;
    }

    event.preventDefault();

    if (selectedPage === "repairs") {
      showMessage("You're already on the Repairs section.");
    }

    if (selectedPage === "profile") {
      showMessage("Profile page is not connected yet.");
    }
  });
});


// ==========================================
// HELPER 1: SHOW FEEDBACK MESSAGE
// ==========================================

function showMessage(message) {
  let messageBox =
    document.querySelector("#quotes-message");

  if (!messageBox) {
    messageBox = document.createElement("div");

    messageBox.id = "quotes-message";

    messageBox.className =
      "fixed bottom-28 left-1/2 z-[100] -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-3 text-sm text-white shadow-lg";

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


// ==========================================
// HELPER 2: CREATE A MODAL
// ==========================================

let activeModal = null;

function showModal(title, content, actions = []) {

  // Remove an existing modal first
  closeModal();

  const overlay = document.createElement("div");

  overlay.id = "quotes-modal";

  overlay.className =
    "fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4";

  const modal = document.createElement("div");

  modal.className =
    "w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl";

  const heading = document.createElement("h2");

  heading.className =
    "mb-4 text-lg font-semibold text-gray-900";

  heading.textContent = title;

  const body = document.createElement("div");
  body.className = "mb-5";

  body.appendChild(content);

  const actionContainer = document.createElement("div");

  actionContainer.className =
    "flex flex-wrap justify-end gap-2";

  if (actions.length === 0) {
    actions.push({
      label: "Close",
      style: "bg-brand text-white",
      action: closeModal
    });
  }

  actions.forEach((item) => {
    const actionButton = document.createElement("button");

    actionButton.type = "button";

    actionButton.className =
      "rounded-lg px-4 py-2 text-sm font-medium " +
      item.style;

    actionButton.textContent = item.label;

    actionButton.addEventListener("click", item.action);

    actionContainer.appendChild(actionButton);
  });

  modal.appendChild(heading);
  modal.appendChild(body);
  modal.appendChild(actionContainer);

  overlay.appendChild(modal);

  // Close when the user clicks outside the modal
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeModal();
    }
  });

  document.body.appendChild(overlay);

  activeModal = overlay;
}


// ==========================================
// HELPER 3: CLOSE THE MODAL
// ==========================================

function closeModal() {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
  }
}


// ==========================================
// END OF COMPARE QUOTES JAVASCRIPT
// ==========================================

console.log("Compare Quotes interactions are ready!");
