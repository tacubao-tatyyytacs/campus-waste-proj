const byId = (id) => document.getElementById(id);
let openId = null;
let photoAddress = null;
let locationsLoaded = false;

async function api(url, method, body) {
    const options = {
        method: method || "GET",
        headers: { "Authorization": "Bearer " + sessionStorage.getItem("token") }
    };
    if (body) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    if (response.status === 401) {
        goToLogin();
    }
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || "The request failed.");
    }
    return data;
}

function errorText(error) {
    return error instanceof TypeError ? "Cannot reach the server. Is it running?" : error.message;
}

function element(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

async function loadLocations() {
    if (locationsLoaded) return;
    const locations = await api("/api/reports/locations");
    const select = byId("editLocation");
    select.replaceChildren();
    locations.forEach(function(item) {
        select.add(new Option(item.name + " (" + item.landmark + ")", item.name));
    });
    const categories = await api("/api/categories");
    const categorySelect = byId("editCategory");
    categorySelect.replaceChildren(new Option("Choose a category", ""));
    categories.forEach(function(item) {
        categorySelect.add(new Option(capitalize(item.name), item.name));
    });
    locationsLoaded = true;
}

async function showPhoto(report) {
    const area = byId("photoArea");
    if (photoAddress) URL.revokeObjectURL(photoAddress);
    photoAddress = null;
    if (!report.photoUrl) {
        area.textContent = "No photo attached.";
        return;
    }
    area.textContent = "Loading photo...";

    try {
        const response = await fetch("/api/reports/" + report._id + "/photo", {
            headers: { "Authorization": "Bearer " + sessionStorage.getItem("token") }
        });
        if (openId !== report._id) return;
        if (!response.ok) throw new Error("Photo unavailable");
        const file = await response.blob();
        if (openId !== report._id) return;

        photoAddress = URL.createObjectURL(file);
        const image = element("img");
        image.src = photoAddress;
        image.alt = "Photo submitted with this report";
        image.className = "report-photo";
        area.replaceChildren(image);
    } catch (error) {
        if (openId === report._id) area.textContent = "Could not load the photo.";
    }
}

function showReport(report) {
    const info = byId("detailInfo");
    info.replaceChildren();
    [
        ["Location", report.location.name],
        ["Category", capitalize(report.category)],
        ["Description", report.description],
        ["Assigned to", report.assignedTo ? report.assignedTo.name : "Not assigned"],
        ["Submitted", new Date(report.createdAt).toLocaleString()],
        ["Status", report.status]
    ].forEach(function(pair) {
        info.append(element("dt", pair[0]), element("dd", pair[1]));
    });

    const editable = report.status === "Reported";
    byId("editForm").hidden = !editable;
    if (editable) {
        byId("editLocation").value = report.location.name;
        byId("editCategory").value = report.category;
        byId("editDescription").value = report.description;
    }

    const history = byId("historyList");
    history.replaceChildren();
    (report.statusHistory || []).forEach(function(entry) {
        let text = (entry.fromStatus || "New") + " to " + entry.toStatus + " by " +
            (entry.changedBy ? entry.changedBy.name : "Unknown") + " on " + new Date(entry.changedAt).toLocaleString();
        if (entry.note) text += ". Note: " + entry.note;
        history.appendChild(element("li", text));
    });

    byId("detailPanel").hidden = false;
    showPhoto(report);
}

async function openOwnReport(id, message) {
    openId = id;
    byId("detailPanel").hidden = true;
    try {
        await loadLocations();
        const report = await api("/api/reports/" + id);
        if (openId !== id) return;
        showReport(report);
        byId("detailMessage").textContent = message || "";
        byId("detailPanel").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        if (openId === id) byId("pageInfo").textContent = errorText(error);
    }
}

function closePanel() {
    openId = null;
    byId("detailPanel").hidden = true;
}

byId("closeButton").addEventListener("click", closePanel);

byId("editForm").addEventListener("submit", async function(event) {
    event.preventDefault();
    const id = openId;
    const description = byId("editDescription").value.trim();
    if (!id) return;
    if (description === "") {
        byId("detailMessage").textContent = "Please write a description.";
        return;
    }

    byId("saveButton").disabled = true;
    byId("detailMessage").textContent = "Saving...";
    try {
        await api("/api/reports/" + id, "PATCH", {
            location: { name: byId("editLocation").value },
            category: byId("editCategory").value,
            description: description
        });
        await loadReports(currentPage);
        if (openId === id) await openOwnReport(id, "Changes saved.");
    } catch (error) {
        if (openId === id) byId("detailMessage").textContent = errorText(error);
    }
    byId("saveButton").disabled = false;
});

byId("deleteButton").addEventListener("click", async function() {
    const id = openId;
    if (!id) return;
    if (!window.confirm("Delete this report? This cannot be undone.")) return;

    byId("deleteButton").disabled = true;
    byId("detailMessage").textContent = "Deleting...";
    try {
        await api("/api/reports/" + id, "DELETE");
        closePanel();
        await loadReports(1);
    } catch (error) {
        if (openId === id) byId("detailMessage").textContent = errorText(error);
    }
    byId("deleteButton").disabled = false;
});
