// ===== Find the parts of the page we need =====
const subtitle = document.getElementById("subtitle");
const trackButton = document.getElementById("track-button");

const requestId = sessionStorage.getItem("requestId");
const savedCount = sessionStorage.getItem("matchedTechnicians");
const matchedTechnicians = savedCount === null ? null : Number(savedCount);


if (matchedTechnicians === 0) {
  subtitle.textContent =
    "No technicians cover this area yet. Try a nearby area.";
} else if (matchedTechnicians === 1) {
  subtitle.textContent =
    "Your request was sent to 1 technician. You'll get a quote within 48 hours.";
} else if (matchedTechnicians > 1) {
  subtitle.textContent =
    `Your request was sent to ${matchedTechnicians} technicians. You'll get quotes within 48 hours.`;
}


sessionStorage.removeItem("matchedTechnicians");

trackButton.addEventListener("click", () => {
  if (requestId) {
    window.location.href = `track-progress.html?id=${encodeURIComponent(requestId)}`;
  } else {
    window.location.href = "track-progress.html";
  }
});