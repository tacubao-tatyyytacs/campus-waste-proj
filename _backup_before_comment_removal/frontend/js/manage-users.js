// Admin only: list accounts and change their roles.
const userRows = document.getElementById("userRows");
const usersMessage = document.getElementById("usersMessage");
const ROLE_NAMES = { user: "User", maintenance: "Maintenance staff", admin: "Administrator" };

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
        goToLogin(); // defined in dashboard.js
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

// textContent shows user text safely, never as HTML.
function cell(text) {
    const item = document.createElement("td");
    item.textContent = text;
    return item;
}

function createRow(user, myId) {
    const row = document.createElement("tr");

    const select = document.createElement("select");
    select.setAttribute("aria-label", "Role for " + user.name);
    Object.keys(ROLE_NAMES).forEach(function(role) {
        select.add(new Option(ROLE_NAMES[role], role));
    });
    select.value = user.role;
    const selectCell = document.createElement("td");
    selectCell.appendChild(select);

    const actionCell = document.createElement("td");
    if (user._id === myId) {
        // Admins cannot change their own role.
        select.disabled = true;
        actionCell.textContent = "This is you";
    } else {
        let savedRole = user.role;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Save";
        button.className = "primary-button small-button";
        button.addEventListener("click", async function() {
            const role = select.value;
            if (role === savedRole) {
                usersMessage.textContent = "Choose a different role first.";
                return;
            }
            if (!window.confirm("Change " + user.name + " to " + ROLE_NAMES[role] + "?")) {
                select.value = savedRole;
                return;
            }

            button.disabled = true;
            usersMessage.textContent = "Saving...";
            try {
                await api("/api/users/" + user._id + "/role", "PATCH", { role: role });
                savedRole = role;
                usersMessage.textContent = user.name + " is now " + ROLE_NAMES[role] + ".";
            } catch (error) {
                select.value = savedRole;
                usersMessage.textContent = errorText(error);
            }
            button.disabled = false;
        });
        actionCell.appendChild(button);
    }

    row.append(cell(user.name), cell(user.email), selectCell, actionCell);
    return row;
}

async function loadUsers() {
    if (!sessionStorage.getItem("token")) return; // dashboard.js sends you to login
    try {
        const me = await api("/api/users/me");
        const users = await api("/api/users");
        userRows.replaceChildren(...users.map((user) => createRow(user, me._id)));
    } catch (error) {
        userRows.replaceChildren();
        usersMessage.textContent = errorText(error);
    }
}

loadUsers();
