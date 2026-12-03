const NEXT_STATUS = { Reported: "Verified", Verified: "Collected", Collected: "Resolved" };
const PAGE_SIZE = 10;

const byId = (id) => document.getElementById(id);
const rows = byId("reportRows");
const assignForm = byId("assignForm");
let currentPage = 1;
let selectedReport = null;
let wantedId = null;
let listRequest = 0;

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

function badge(status) {
    const item = element("span", status);
    item.className = "status " + status.toLowerCase();
    return item;
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const personName = (person, fallback) => (person && person.name) || fallback;

function showTableMessage(text) {
    const cell = element("td", text);
    cell.colSpan = 7;
    const row = element("tr");
    row.appendChild(cell);
    rows.replaceChildren(row);
}

function createRow(report) {
    const row = element("tr");
    [
        new Date(report.createdAt).toLocaleDateString(),
        report.location.name,
        capitalize(report.category),
        personName(report.reporter, "Unknown"),
        personName(report.assignedTo, "Not assigned")
    ].forEach(function(value) {
        row.appendChild(element("td", value));
    });

    const statusCell = element("td");
    statusCell.appendChild(badge(report.status));

    const button = element("button", "View");
    button.type = "button";
    button.className = "primary-button small-button";
    button.addEventListener("click", function() { openReport(report._id); });
    const actionCell = element("td");
    actionCell.appendChild(button);

    row.append(statusCell, actionCell);
    return row;
}

async function loadList(page) {
    if (!sessionStorage.getItem("token")) return;
    const request = ++listRequest;
    const status = byId("statusFilter").value;
    let url = "/api/reports?page=" + page + "&limit=" + PAGE_SIZE;
    if (status) url += "&status=" + status;
    const words = byId("searchInput").value.trim();
    if (words) url += "&search=" + encodeURIComponent(words);

    try {
        const result = await api(url);
        if (request !== listRequest) return;

        const total = result.pagination.total;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (page > pages) return loadList(pages);
        currentPage = page;

        if (result.data.length === 0) {
            showTableMessage("No reports to show.");
        } else {
            rows.replaceChildren(...result.data.map(createRow));
        }
        byId("pageInfo").textContent = "Page " + page + " of " + pages + " (" + total + " reports)";
        byId("previousButton").disabled = page <= 1;
        byId("nextButton").disabled = page >= pages;
    } catch (error) {
        if (request !== listRequest) return;
        showTableMessage(errorText(error));
        byId("pageInfo").textContent = "";
        byId("previousButton").disabled = true;
        byId("nextButton").disabled = true;
    }
}

let photoAddress = null;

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
        if (selectedReport !== report) return;
        if (!response.ok) throw new Error("Photo unavailable");
        const file = await response.blob();
        if (selectedReport !== report) return;

        photoAddress = URL.createObjectURL(file);
        const image = element("img");
        image.src = photoAddress;
        image.alt = "Photo submitted with this report";
        image.className = "report-photo";
        area.replaceChildren(image);
    } catch (error) {
        if (selectedReport === report) area.textContent = "Could not load the photo.";
    }
}

function showDetails(report) {
    selectedReport = report;

    const info = byId("detailInfo");
    info.replaceChildren();
    [
        ["Location", report.location.name],
        ["Category", capitalize(report.category)],
        ["Description", report.description],
        ["Reporter", personName(report.reporter, "Unknown")],
        ["Assigned to", personName(report.assignedTo, "Not assigned")],
        ["Submitted", new Date(report.createdAt).toLocaleString()],
        ["Status", report.status]
    ].forEach(function(pair) {
        info.append(element("dt", pair[0]), element("dd", pair[1]));
    });

    const next = NEXT_STATUS[report.status];
    byId("statusForm").hidden = !next;
    if (next) {
        byId("statusButton").textContent = "Mark as " + next;
        byId("noteLabel").textContent = next === "Resolved" ? "Note (required)" : "Note (optional)";
    }
    if (assignForm) {
        assignForm.hidden = report.status === "Resolved";
        const staffSelect = byId("staffSelect");
        const assignedId = report.assignedTo ? report.assignedTo._id : "";
        const listed = Array.from(staffSelect.options).some((o) => o.value === assignedId);
        staffSelect.value = listed ? assignedId : "";
    }

    const history = byId("historyList");
    history.replaceChildren();
    const entries = report.statusHistory || [];
    if (entries.length === 0) {
        history.appendChild(element("li", "No status changes yet."));
    }
    entries.forEach(function(entry) {
        let text = entry.fromStatus + " to " + entry.toStatus + " by " +
            personName(entry.changedBy, "Unknown") + " on " + new Date(entry.changedAt).toLocaleString();
        if (entry.note) text += ". Note: " + entry.note;
        history.appendChild(element("li", text));
    });

    byId("detailPanel").hidden = false;
    showPhoto(report);
}

async function openReport(id, message) {
    wantedId = id;
    selectedReport = null;
    byId("detailPanel").hidden = true;
    byId("noteInput").value = "";

    try {
        const report = await api("/api/reports/" + id);
        if (wantedId !== id) return;
        showDetails(report);
        byId("detailMessage").textContent = message || "";
        byId("detailPanel").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        if (wantedId !== id) return;
        byId("pageInfo").textContent = errorText(error);
    }
}

async function saveChange(button, url, body, successText) {
    const id = selectedReport._id;
    button.disabled = true;
    byId("detailMessage").textContent = "Saving...";

    try {
        await api(url, "PATCH", body);
        await loadList(currentPage);
        if (wantedId === id) await openReport(id, successText);
    } catch (error) {
        if (wantedId === id) byId("detailMessage").textContent = errorText(error);
    }
    button.disabled = false;
}

byId("statusForm").addEventListener("submit", function(event) {
    event.preventDefault();
    if (!selectedReport) return;
    const status = NEXT_STATUS[selectedReport.status];
    const note = byId("noteInput").value.trim();
    if (status === "Resolved" && !note) {
        byId("detailMessage").textContent = "Please write a note before resolving.";
        return;
    }
    saveChange(byId("statusButton"), "/api/reports/" + selectedReport._id + "/status",
        { status: status, note: note }, "Status changed to " + status + ".");
});

if (assignForm) {
    assignForm.addEventListener("submit", function(event) {
        event.preventDefault();
        const staffId = byId("staffSelect").value;
        if (!selectedReport) return;
        if (!staffId) {
            byId("detailMessage").textContent = "Choose a staff member first.";
            return;
        }
        saveChange(byId("assignButton"), "/api/reports/" + selectedReport._id + "/assignment",
            { staffId: staffId }, "Report assigned.");
    });
}

async function loadStaff() {
    const staffSelect = byId("staffSelect");
    try {
        const users = await api("/api/users");
        const staff = users.filter((user) => user.role === "maintenance");
        const first = staff.length ? "Choose a staff member" : "No maintenance staff yet (see Users)";
        staffSelect.replaceChildren(new Option(first, ""));
        staff.forEach(function(user) {
            staffSelect.add(new Option(user.name + " (" + user.email + ")", user._id));
        });
    } catch (error) {
        staffSelect.replaceChildren(new Option("Could not load staff. Refresh the page.", ""));
    }
}

byId("statusFilter").addEventListener("change", function() { loadList(1); });
byId("refreshButton").addEventListener("click", function() { loadList(currentPage); });
byId("searchButton").addEventListener("click", function() { loadList(1); });
byId("searchInput").addEventListener("keydown", function(event) {
    if (event.key === "Enter") loadList(1);
});
byId("previousButton").addEventListener("click", function() { loadList(currentPage - 1); });
byId("nextButton").addEventListener("click", function() { loadList(currentPage + 1); });
byId("closeButton").addEventListener("click", function() {
    wantedId = null;
    selectedReport = null;
    byId("detailPanel").hidden = true;
});

async function start() {
    if (!sessionStorage.getItem("token")) return;
    if (assignForm) await loadStaff();
    await loadList(1);
}
start();
