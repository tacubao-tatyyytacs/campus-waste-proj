const registerForm = document.getElementById("registerForm");
const button = document.getElementById("registerButton");
const message = document.getElementById("registerMessage");

registerForm.addEventListener("submit", async function(event) {
    // Stop the browser from reloading the page.
    event.preventDefault();

    // 1. Read what the user typed.
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // 2. Check it in the browser (the server checks again).
    if (name === "" || email === "" || password.trim() === "") {
        message.textContent = "Please fill in all fields.";
        return;
    }
    if (password.length < 8) {
        message.textContent = "Password must be at least 8 characters.";
        return;
    }
    if (password !== confirmPassword) {
        message.textContent = "The passwords do not match.";
        return;
    }

    // Disable the button so the form cannot be sent twice.
    button.disabled = true;
    message.textContent = "Creating your account...";

    try {
        // 3. Send the details to the backend.
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name, email: email, password: password })
        });
        const data = await response.json();

        // 4. Show the result.
        if (!response.ok) {
            message.textContent = data.error || "Registration failed.";
            button.disabled = false;
            return;
        }

        message.textContent = "Account created! Taking you to the login page...";
        setTimeout(function() {
            window.location.href = "login.html";
        }, 2000);
    } catch (error) {
        message.textContent = "Cannot reach the server. Is it running?";
        button.disabled = false;
    }
});
