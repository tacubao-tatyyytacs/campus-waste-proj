const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    if (email.trim() === "" || password.trim() === "") {
        message.textContent = "Please enter your email and password.";
        return;
    }

    message.textContent = "Logging in...";

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        });
        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.error || "Login failed.";
            return;
        }

        sessionStorage.setItem("token", data.token);
        const homePages = { admin: "admin.html", maintenance: "staff.html" };
        window.location.href = homePages[data.user.role] || "user-dashboard.html";
    } catch (error) {
        message.textContent = "Cannot reach the server. Is it running?";
    }
});
