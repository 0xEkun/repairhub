
document.addEventListener("DOMContentLoaded", () => {
  // =====================================
  // REPAIRHUB ADMIN API CONFIGURATION
  // =====================================

  const API_BASE_URL =
    window.REPAIRHUB_API_BASE_URL || "http://localhost:5000/api/v1";

  // Temporary token lookup.
  // Confirm the exact storage key with the backend team.
  function getAccessToken() {
    return (
      window.REPAIRHUB_ACCESS_TOKEN ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("access_token") ||
      sessionStorage.getItem("accessToken") ||
      sessionStorage.getItem("access_token")
    );
  }

  // =====================================
  // API REQUEST HELPER
  // =====================================

  async function apiRequest(endpoint, options = {}) {
    const token = getAccessToken();

    if (!token) {
      throw new Error(
        "No access token found. Please sign in or configure the admin token."
      );
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
      throw new Error(
        result.error?.message ||
        result.message ||
        `Request failed (${response.status})`
      );
    }

    return result.data ?? result;
  }

  function showError(message) {
    alert(message);
  }

  function formatDate(dateValue) {
    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short"
    });
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };

      return entities[character];
    });
  }

  // =====================================
  // VERIFICATION QUEUE
  // =====================================

  const verificationTable =
    document.getElementById("verificationTable");

  const verificationTabs =
    document.querySelectorAll("[data-tab]");

  let currentVerificationStatus = "PENDING";

  async function loadVerifications(status = "PENDING") {
    if (!verificationTable) return;

    currentVerificationStatus = status;

    verificationTable.innerHTML = `
      <tr>
        <td colspan="6">Loading verification records...</td>
      </tr>
    `;

    try {
      const data = await apiRequest(
        `/admin/verifications?status=${status}&page=1&limit=10`
      );

      const technicians = data.items || [];

      if (technicians.length === 0) {
        verificationTable.innerHTML = `
          <tr>
            <td colspan="6">No verification records found.</td>
          </tr>
        `;
        return;
      }

      verificationTable.innerHTML = technicians.map(technician => {
        const technicianId = escapeHTML(technician.technicianId);

        const documentCount = Array.isArray(technician.documents)
          ? technician.documents.length
          : 0;

        return `
          <tr>
            <td>${escapeHTML(technician.name)}</td>
            <td>-</td>
            <td>${escapeHTML(technician.workshopAddress || "-")}</td>
            <td>${formatDate(technician.submittedAt)}</td>
            <td>${escapeHTML(status)}</td>
            <td>
              <button
                class="action-button"
                type="button"
                data-review-technician="${technicianId}"
              >
                Open Review
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (error) {
      verificationTable.innerHTML = `
        <tr>
          <td colspan="6">${escapeHTML(error.message)}</td>
        </tr>
      `;
    }
  }

  verificationTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      verificationTabs.forEach(item =>
        item.classList.remove("active")
      );

      tab.classList.add("active");

      const status =
        tab.dataset.tab === "reviewed" ? "APPROVED" : "PENDING";

      loadVerifications(status);
    });
  });

  // =====================================
  // REVIEW INDIVIDUAL TECHNICIAN
  // =====================================

  async function reviewTechnician(technicianId) {
    try {
      const data = await apiRequest(
        `/admin/verifications/${encodeURIComponent(technicianId)}`
      );

      const technician = data.technician || {};
      const documents = data.documents || [];

      const documentDetails = documents.map(document => {
        return `${document.type}: ${document.url}`;
      }).join("\n");

      const details = [
        `Name: ${technician.name || "-"}`,
        `Email: ${technician.email || "-"}`,
        `Phone: ${technician.phone || "-"}`,
        `Workshop: ${technician.workshopAddress || "-"}`,
        `Categories: ${(technician.categories || []).join(", ") || "-"}`,
        `Service areas: ${(technician.serviceAreas || []).join(", ") || "-"}`,
        "",
        "Verification documents:",
        documentDetails || "No documents returned."
      ].join("\n");

      alert(details);

      const action = prompt(
        "Enter APPROVE, REJECT, or CANCEL:"
      );

      if (!action || action.toUpperCase() === "CANCEL") {
        return;
      }

      if (action.toUpperCase() === "APPROVE") {
        const note = prompt("Optional approval note:") || "";

        await apiRequest(
          `/admin/verifications/${encodeURIComponent(technicianId)}/approve`,
          {
            method: "POST",
            body: JSON.stringify({ note })
          }
        );

        alert("Technician approved successfully.");
        loadVerifications(currentVerificationStatus);
        return;
      }

      if (action.toUpperCase() === "REJECT") {
        const reason = prompt("Enter the rejection reason:");

        if (!reason || !reason.trim()) {
          alert("A rejection reason is required.");
          return;
        }

        await apiRequest(
          `/admin/verifications/${encodeURIComponent(technicianId)}/reject`,
          {
            method: "POST",
            body: JSON.stringify({ reason: reason.trim() })
          }
        );

        alert("Technician rejected successfully.");
        loadVerifications(currentVerificationStatus);
        return;
      }

      alert("Invalid action. Enter APPROVE, REJECT, or CANCEL.");

    } catch (error) {
      showError(error.message);
    }
  }

  if (verificationTable) {
    verificationTable.addEventListener("click", event => {
      const button = event.target.closest("[data-review-technician]");

      if (!button) return;

      reviewTechnician(button.dataset.reviewTechnician);
    });
  }

  // =====================================
  // WARRANTY CLAIMS QUEUE
  // =====================================

  const claimsTable = document.querySelector(
    ".content-card:not(.verification-card) .table-wrapper tbody"
  );

  // The selector above may match the first non-verification card.
  // Find the claims table specifically by its heading.
  function getClaimsTable() {
    const cards = document.querySelectorAll(".content-card");

    for (const card of cards) {
      const heading = card.querySelector("h2");

      if (heading?.textContent.trim() === "Warranty Claims") {
        return card.querySelector("tbody");
      }
    }

    return null;
  }

  const warrantyClaimsTable = getClaimsTable();

  async function loadWarrantyClaims() {
    if (!warrantyClaimsTable) return;

    warrantyClaimsTable.innerHTML = `
      <tr>
        <td colspan="3">Loading warranty claims...</td>
      </tr>
    `;

    try {
      const data = await apiRequest(
        "/admin/claims?queue=escalated&page=1&limit=10"
      );

      const claims = data.items || [];

      if (claims.length === 0) {
        warrantyClaimsTable.innerHTML = `
          <tr>
            <td colspan="3">No escalated claims found.</td>
          </tr>
        `;
        return;
      }

      warrantyClaimsTable.innerHTML = claims.map(claim => {
        const reason = claim.escalatedBecause === "DECLINED"
          ? "Technician declined"
          : claim.escalatedBecause === "NO_RESPONSE_24H"
            ? "Technician has not replied"
            : "Claim awaiting review";

        return `
          <tr>
            <td>Claim #${escapeHTML(claim.claimId)}</td>
            <td>${escapeHTML(reason)}</td>
            <td>
              <button
                class="action-button"
                type="button"
                data-review-claim="${escapeHTML(claim.claimId)}"
              >
                Review Claim
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (error) {
      warrantyClaimsTable.innerHTML = `
        <tr>
          <td colspan="3">${escapeHTML(error.message)}</td>
        </tr>
      `;
    }
  }

  // =====================================
  // REVIEW INDIVIDUAL CLAIM
  // =====================================

  async function reviewClaim(claimId) {
    try {
      const data = await apiRequest(
        `/admin/claims/${encodeURIComponent(claimId)}`
      );

      const claim = data.claim || {};
      const job = data.job || {};
      const customer = data.customer || {};
      const technician = data.technician || {};

      const details = [
        `Claim ID: ${claim.id || claimId}`,
        `Claim status: ${claim.status || "-"}`,
        `Job ID: ${job.id || "-"}`,
        `Customer: ${customer.name || "-"}`,
        `Customer phone: ${customer.phone || "-"}`,
        `Technician: ${technician.name || "-"}`,
        `Technician phone: ${technician.phone || "-"}`,
        "",
        "Claim details:",
        JSON.stringify(claim, null, 2),
        "",
        "Job details:",
        JSON.stringify(job, null, 2)
      ].join("\n");

      alert(details);

      alert(
        "Claim details loaded. The resolution form will be connected once the backend team confirms the accepted outcome values."
      );

    } catch (error) {
      showError(error.message);
    }
  }

  if (warrantyClaimsTable) {
    warrantyClaimsTable.addEventListener("click", event => {
      const button = event.target.closest("[data-review-claim]");

      if (!button) return;

      reviewClaim(button.dataset.reviewClaim);
    });
  }

  // =====================================
  // RECENT ACTIVITY - TEMPORARY DEMO DATA
  // =====================================

  // No recent activity endpoint has been confirmed.
  // Keep the HTML sample records until the backend team
  // provides the correct endpoint and response structure.

  // =====================================
  // INITIAL PAGE LOAD
  // =====================================

  loadVerifications("PENDING");
  loadWarrantyClaims();

});
