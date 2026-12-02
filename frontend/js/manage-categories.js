const categoryRows = document.getElementById("categoryRows");
const categoriesMessage = document.getElementById("categoriesMessage");
const categoryForm = document.getElementById("categoryForm");
const nameInput = document.getElementById("categoryName");
const addButton = document.getElementById("addButton");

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

function cell(text) {
    const item = document.createElement("td");
    item.textContent = text;
    return item;
}

function createRow(category) {
    const row = document.createElement("tr");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category.active ? "Turn off" : "Turn on";
    button.className = "primary-button small-button";
    button.addEventListener("click", async function() {
        button.disabled = true;
        categoriesMessage.textContent = "Saving...";
        try {
            await api("/api/categories/" + category._id, "PATCH", { active: !category.active });
            await loadCategories();
            categoriesMessage.textContent = "Saved.";
        } catch (error) {
            categoriesMessage.textContent = errorText(error);
            button.disabled = false;
        }
    });

    const actionCell = document.createElement("td");
    actionCell.appendChild(button);
    row.append(
        cell(category.name.charAt(0).toUpperCase() + category.name.slice(1)),
        cell(category.active ? "Available" : "Turned off"),
        actionCell
    );
    return row;
}

async function loadCategories() {
    if (!sessionStorage.getItem("token")) return;
    try {
        const categories = await api("/api/categories?all=true");
        categoryRows.replaceChildren(...categories.map(createRow));
    } catch (error) {
        categoryRows.replaceChildren();
        categoriesMessage.textContent = errorText(error);
    }
}

categoryForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (name === "") {
        categoriesMessage.textContent = "Please enter a category name.";
        return;
    }

    addButton.disabled = true;
    categoriesMessage.textContent = "Saving...";
    try {
        await api("/api/categories", "POST", { name: name });
        nameInput.value = "";
        await loadCategories();
        categoriesMessage.textContent = "Category added.";
    } catch (error) {
        categoriesMessage.textContent = errorText(error);
    }
    addButton.disabled = false;
});

loadCategories();
