const rows = document.getElementById("reportRows");
const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
let currentPage = 1;

function showTableMessage(text) {
    const cell = document.createElement("td");
    cell.colSpan = Number(rows.dataset.columns || 5);
    cell.textContent = text;
    const row = document.createElement("tr");
    row.appendChild(cell);
    rows.replaceChildren(row);
}

function createRow(report) {
    const row = document.createElement("tr");
    const category = report.category.charAt(0).toUpperCase() + report.category.slice(1);
    const values = [
        new Date(report.createdAt).toLocaleDateString(),
        report.location.name,
        category,
        report.description
    ];

    values.forEach(function(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    const badge = document.createElement("span");
    badge.className = "status " + report.status.toLowerCase();
    badge.textContent = report.status;
    const statusCell = document.createElement("td");
    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    if (typeof openOwnReport === "function") {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = report.status === "Reported" ? "Edit" : "View";
        button.className = "primary-button small-button";
        button.addEventListener("click", function() { openOwnReport(report._id); });
        const actionCell = document.createElement("td");
        actionCell.appendChild(button);
        row.appendChild(actionCell);
    }

    return row;
}

async function loadReports(page) {
    const token = sessionStorage.getItem("token");
    if (!token) {
        return;
    }

    try {
        let url = "/api/reports/mine?page=" + page + "&limit=" + rows.dataset.limit;
        const searchInput = document.getElementById("searchInput");
        const words = searchInput ? searchInput.value.trim() : "";
        if (words) url += "&search=" + encodeURIComponent(words);
        const response = await fetch(url, {
            headers: { "Authorization": "Bearer " + token }
        });

        if (response.status === 401) {
            goToLogin();
            return;
        }
        if (!response.ok) {
            throw new Error("Could not load reports");
        }

        const result = await response.json();
        const total = result.pagination.total;
        currentPage = result.pagination.page;

        if (result.data.length === 0) {
            showTableMessage(words ? "No reports match your search." : "You have no reports yet.");
        } else {
            rows.replaceChildren(...result.data.map(createRow));
        }

        if (document.getElementById("countTotal")) {
            document.getElementById("countTotal").textContent = total;
            ["Reported", "Verified", "Collected", "Resolved"].forEach(function(status) {
                document.getElementById("count" + status).textContent = result.counts[status];
            });
        }

        if (previousButton) {
            const pages = Math.max(1, Math.ceil(total / result.pagination.limit));
            document.getElementById("pageInfo").textContent =
                "Page " + currentPage + " of " + pages + " (" + total + " reports)";
            previousButton.disabled = currentPage <= 1;
            nextButton.disabled = currentPage >= pages;
        }
    } catch (error) {
        showTableMessage("Could not load your reports. Refresh to retry.");
    }
}

if (document.getElementById("searchButton")) {
    document.getElementById("searchButton").addEventListener("click", function() { loadReports(1); });
    document.getElementById("searchInput").addEventListener("keydown", function(event) {
        if (event.key === "Enter") loadReports(1);
    });
}

if (previousButton) {
    previousButton.addEventListener("click", function() { loadReports(currentPage - 1); });
    nextButton.addEventListener("click", function() { loadReports(currentPage + 1); });
}

loadReports(1);
