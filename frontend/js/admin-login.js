
const LOGIN_URL = "http://localhost:5000/api/admin/login";

const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const loginButton = document.getElementById("login-button");

// Check whether an admin is already logged in
const existingToken = sessionStorage.getItem("adminToken");

if (existingToken) {
    window.location.replace("admin.html");
}

// Handle admin login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {
        const response = await fetch(LOGIN_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        // Store admin token for this browser session
        sessionStorage.setItem("adminToken", data.token);
        sessionStorage.setItem("adminUsername", data.username);

        loginMessage.style.color = "green";
        loginMessage.textContent = "Login successful! Opening dashboard...";

        window.location.replace("admin.html");

    } catch (error) {
        loginMessage.style.color = "red";
        loginMessage.textContent = error.message;

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});
