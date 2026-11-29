function goToLogin() {
    sessionStorage.removeItem("token");
    window.location.replace("login.html");
}

const HOME_PAGES = { admin: "admin.html", maintenance: "staff.html", user: "user-dashboard.html" };

async function loadUser() {
    const token = sessionStorage.getItem("token");

    if (!token) {
        goToLogin();
        return;
    }

    try {
        const response = await fetch("/api/users/me", {
            headers: { "Authorization": "Bearer " + token }
        });

        if (response.status === 401) {
            goToLogin();
            return;
        }
        if (!response.ok) {
            throw new Error("Server error");
        }

        const user = await response.json();

        const neededRole = document.body.dataset.role;
        if (neededRole && user.role !== neededRole) {
            window.location.replace(HOME_PAGES[user.role] || "login.html");
            return;
        }

        document.getElementById("userName").textContent = user.name;
        document.getElementById("profileIcon").textContent = user.name.charAt(0).toUpperCase();
    } catch (error) {
        document.getElementById("userName").textContent = "Could not load your account. Refresh to retry.";
        document.getElementById("profileIcon").textContent = "!";
    }

    document.body.hidden = false;
}

document.getElementById("logoutLink").addEventListener("click", function(event) {
    event.preventDefault();
    goToLogin();
});

window.addEventListener("pageshow", loadUser);
