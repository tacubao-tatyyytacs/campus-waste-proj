const reportForm = document.getElementById("reportForm");
const locationSelect = document.getElementById("location");
const submitButton = document.getElementById("submitButton");
const reportMessage = document.getElementById("reportMessage");

function authHeader() {
    return "Bearer " + sessionStorage.getItem("token");
}

async function loadLocations() {
    if (!sessionStorage.getItem("token")) {
        return;
    }

    try {
        const response = await fetch("/api/reports/locations", {
            headers: { "Authorization": authHeader() }
        });
        if (!response.ok) {
            throw new Error("Could not load locations");
        }
        const locations = await response.json();

        locationSelect.replaceChildren(new Option("Choose a location", ""));
        locations.forEach(function(item) {
            const label = item.name + " (" + item.landmark + ")";
            locationSelect.add(new Option(label, item.name));
        });
    } catch (error) {
        reportMessage.textContent = "Could not load the locations. Refresh the page.";
    }
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function uploadPhoto(reportId, photo) {
    try {
        const response = await fetch("/api/reports/" + reportId + "/photo", {
            method: "POST",
            headers: {
                "Content-Type": photo.type,
                "Authorization": authHeader()
            },
            body: photo
        });
        if (response.ok) return "Photo saved.";
        const data = await response.json();
        return "The photo was not saved: " + (data.error || "upload failed.");
    } catch (error) {
        return "The photo was not saved because the upload failed.";
    }
}

async function loadCategories() {
    if (!sessionStorage.getItem("token")) {
        return;
    }

    const select = document.getElementById("category");
    try {
        const response = await fetch("/api/categories", {
            headers: { "Authorization": authHeader() }
        });
        if (!response.ok) {
            throw new Error("Could not load categories");
        }
        const categories = await response.json();

        select.replaceChildren(new Option("Choose a category", ""));
        categories.forEach(function(item) {
            select.add(new Option(item.name.charAt(0).toUpperCase() + item.name.slice(1), item.name));
        });
    } catch (error) {
        reportMessage.textContent = "Could not load the categories. Refresh the page.";
    }
}

reportForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const locationName = locationSelect.value;
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();

    if (locationName === "" || category === "" || description === "") {
        reportMessage.textContent = "Please fill in all fields.";
        return;
    }

    const photo = document.getElementById("photo").files[0];
    if (photo && !PHOTO_TYPES.includes(photo.type)) {
        reportMessage.textContent = "The photo must be a JPG, PNG, or WebP image.";
        return;
    }
    if (photo && photo.size > MAX_PHOTO_BYTES) {
        reportMessage.textContent = "The photo is larger than 5 MB. Choose a smaller one.";
        return;
    }

    submitButton.disabled = true;
    reportMessage.textContent = "Submitting...";

    try {
        const response = await fetch("/api/reports", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": authHeader()
            },
            body: JSON.stringify({
                location: { name: locationName },
                category: category,
                description: description
            })
        });

        if (response.status === 401) {
            goToLogin();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            reportMessage.textContent = data.error || "Could not submit the report.";
        } else {
            reportForm.reset();
            let result = "Report submitted. Status: " + data.status;
            if (photo) {
                reportMessage.textContent = "Uploading photo...";
                result += ". " + await uploadPhoto(data._id, photo);
            }
            reportMessage.textContent = result;
        }
    } catch (error) {
        reportMessage.textContent = "Cannot reach the server. Is it running?";
    }

    submitButton.disabled = false;
});

loadLocations();
loadCategories();
