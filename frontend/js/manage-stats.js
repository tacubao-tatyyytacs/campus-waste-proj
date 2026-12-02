const byId = (id) => document.getElementById(id);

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

function barCell(count, total) {
    const percent = total === 0 ? 0 : Math.round((count / total) * 100);
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = percent + "%";
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.appendChild(fill);

    const item = document.createElement("td");
    const label = document.createElement("span");
    label.textContent = percent + "%";
    item.append(bar, label);
    return item;
}

function emptyRow(columns) {
    const item = cell("No reports yet.");
    item.colSpan = columns;
    const row = document.createElement("tr");
    row.appendChild(item);
    return row;
}

function show(stats) {
    byId("statTotal").textContent = stats.total;
    ["Reported", "Verified", "Collected", "Resolved"].forEach(function(status) {
        byId("stat" + status).textContent = stats.byStatus[status];
    });
    byId("statUnassigned").textContent = stats.unassignedOpen;
    byId("statRecent").textContent = stats.last30Days;

    if (stats.total === 0) {
        byId("locationRows").replaceChildren(emptyRow(4));
        byId("categoryRows").replaceChildren(emptyRow(3));
        return;
    }

    byId("locationRows").replaceChildren(...stats.byLocation.map(function(item) {
        const row = document.createElement("tr");
        row.append(cell(item.name), cell(item.total), cell(item.open), barCell(item.total, stats.total));
        return row;
    }));

    byId("categoryRows").replaceChildren(...stats.byCategory.map(function(item) {
        const row = document.createElement("tr");
        const name = item.name.charAt(0).toUpperCase() + item.name.slice(1);
        row.append(cell(name), cell(item.count), barCell(item.count, stats.total));
        return row;
    }));
}

async function loadStats() {
    if (!sessionStorage.getItem("token")) return;
    byId("statsMessage").textContent = "Loading...";
    try {
        show(await api("/api/stats"));
        byId("statsMessage").textContent = "Updated " + new Date().toLocaleTimeString();
    } catch (error) {
        byId("statsMessage").textContent = errorText(error);
    }
}

byId("refreshButton").addEventListener("click", loadStats);
loadStats();
