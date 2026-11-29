const reportForm = document.getElementById("reportForm");
const locationSelect = document.getElementById("location");
const submitButton = document.getElementById("submitButton");
const reportMessage = document.getElementById("reportMessage");

// The login token, sent with every request so the server knows who you are.
function authHeader() {
    return "Bearer " + sessionStorage.getItem("token");
}

// 1. Fill the dropdown with the locations from the server.
async function loadLocations() {
    if (!sessionStorage.getItem("token")) {
        return; // dashboard.js will send you to the login page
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

// 2. Send the report.
reportForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const locationName = locationSelect.value;
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();

    if (locationName === "" || category === "" || description === "") {
        reportMessage.textContent = "Please fill in all fields.";
        return;
    }

    submitButton.disabled = true; // prevents sending the same report twice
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
            goToLogin(); // defined in dashboard.js
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            reportMessage.textContent = data.error || "Could not submit the report.";
        } else {
            reportForm.reset();
            reportMessage.textContent = "Report submitted. Status: " + data.status;
        }
    } catch (error) {
        reportMessage.textContent = "Cannot reach the server. Is it running?";
    }

    submitButton.disabled = false;
});

loadLocations();
