
const form = document.getElementById("profileForm");
const backButton = document.getElementById("backButton");
const uploadInput = document.getElementById("kycUpload");
const uploadText = document.getElementById("uploadText");
const uploadFeedback = document.getElementById("uploadFeedback");
const formFeedback = document.getElementById("formFeedback");

backButton.addEventListener("click", () => {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "T.verify.html";
    }
});

uploadInput.addEventListener("change", () => {
    const files = uploadInput.files;

    if (files.length === 0) {
        uploadText.textContent = "Upload photos";
        uploadFeedback.textContent = "";
        return;
    }

    uploadText.textContent = files.length === 1
        ? "1 file selected"
        : `${files.length} files selected`;

    uploadFeedback.textContent = Array.from(files)
        .map(file => file.name)
        .join(", ");
});

form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    if (uploadInput.files.length === 0) {
        formFeedback.textContent = "Please upload your identification document.";
        return;
    }

    formFeedback.textContent = "Your profile details are ready for submission.";
});
