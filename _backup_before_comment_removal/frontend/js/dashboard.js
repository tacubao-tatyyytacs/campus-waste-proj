// Go to the login page. replace() keeps the dashboard out of the Back history.
function goToLogin() {
    sessionStorage.removeItem("token");
    window.location.replace("login.html");
}

// The first page each role sees.
const HOME_PAGES = { admin: "admin.html", maintenance: "staff.html", user: "user-dashboard.html" };

async function loadUser() {
    const token = sessionStorage.getItem("token");

    // 1. No token means nobody is logged in.
    if (!token) {
        goToLogin();
        return;
    }

    try {
        // 2. Ask the server who this token belongs to.
        const response = await fetch("/api/users/me", {
            headers: { "Authorization": "Bearer " + token }
        });

        // 3. 401 means the token is wrong or expired.
        if (response.status === 401) {
            goToLogin();
            return;
        }
        if (!response.ok) {
            throw new Error("Server error");
        }

        const user = await response.json();

        // Admin and staff pages name the role they are for. Send others to their own page.
        const neededRole = document.body.dataset.role;
        if (neededRole && user.role !== neededRole) {
            window.location.replace(HOME_PAGES[user.role] || "login.html");
            return;
        }

        // 4. Show the real name. textContent treats it as plain text, never as HTML.
        document.getElementById("userName").textContent = user.name;
        document.getElementById("profileIcon").textContent = user.name.charAt(0).toUpperCase();
    } catch (error) {
        document.getElementById("userName").textContent = "Could not load your account. Refresh to retry.";
        document.getElementById("profileIcon").textContent = "!";
    }

    // 5. Reveal the page.
    document.body.hidden = false;
}

document.getElementById("logoutLink").addEventListener("click", function(event) {
    event.preventDefault();
    goToLogin();
});

// "pageshow" also runs when someone returns with the Back button.
window.addEventListener("pageshow", loadUser);
