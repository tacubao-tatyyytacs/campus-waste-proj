const PAGE_SIZE = 20;
const ACTION_NAMES = {
    login_success: "Login",
    login_failed: "Failed login",
    login_blocked: "Login blocked",
    register: "New account",
    register_blocked: "Registration blocked",
    role_changed: "Role changed",
    category_added: "Category added",
    category_toggled: "Category turned on or off",
    report_created: "Report submitted",
    report_edited: "Report edited",
    report_deleted: "Report deleted",
    report_assigned: "Report assigned",
    status_changed: "Status changed",
    photo_uploaded: "Photo uploaded"
};

const byId = (id) => document.getElementById(id);
const rows = byId("logRows");
let currentPage = 1;
let request = 0;

async function api(url) {
    const response = await fetch(url, {
        headers: { "Authorization": "Bearer " + sessionStorage.getItem("token") }
    });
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

function cell(text) {
    const item = document.createElement("td");
    item.textContent = text;
    return item;
}

function showMessage(text) {
    const item = cell(text);
    item.colSpan = 5;
    const row = document.createElement("tr");
    row.appendChild(item);
    rows.replaceChildren(row);
}

function createRow(entry) {
    const who = entry.actor ? entry.actor.name + " (" + entry.actor.email + ")" : "Not logged in";
    const row = document.createElement("tr");
    row.append(
        cell(new Date(entry.createdAt).toLocaleString()),
        cell(ACTION_NAMES[entry.action] || entry.action),
        cell(who),
        cell(entry.details),
        cell(entry.ip)
    );
    return row;
}

async function loadLogs(page) {
    if (!sessionStorage.getItem("token")) return;
    const mine = ++request;
    let url = "/api/logs?page=" + page + "&limit=" + PAGE_SIZE;
    if (byId("actionFilter").value) url += "&action=" + byId("actionFilter").value;

    try {
        const result = await api(url);
        if (mine !== request) return;

        const total = result.pagination.total;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (page > pages) return loadLogs(pages);
        currentPage = page;

        if (result.data.length === 0) {
            showMessage("No log entries to show.");
        } else {
            rows.replaceChildren(...result.data.map(createRow));
        }
        byId("pageInfo").textContent = "Page " + page + " of " + pages + " (" + total + " entries)";
        byId("previousButton").disabled = page <= 1;
        byId("nextButton").disabled = page >= pages;
    } catch (error) {
        if (mine !== request) return;
        showMessage(errorText(error));
        byId("pageInfo").textContent = "";
        byId("previousButton").disabled = true;
        byId("nextButton").disabled = true;
    }
}

const filter = byId("actionFilter");
filter.add(new Option("All actions", ""));
Object.keys(ACTION_NAMES).forEach(function(action) {
    filter.add(new Option(ACTION_NAMES[action], action));
});

filter.addEventListener("change", function() { loadLogs(1); });
byId("refreshButton").addEventListener("click", function() { loadLogs(1); });
byId("previousButton").addEventListener("click", function() { loadLogs(currentPage - 1); });
byId("nextButton").addEventListener("click", function() { loadLogs(currentPage + 1); });

loadLogs(1);
