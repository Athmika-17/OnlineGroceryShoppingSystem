
const API_BASE = "http://localhost:5000";
const LOGIN_URL = `${API_BASE}/api/users/login`;
const REGISTER_URL = `${API_BASE}/api/users/register`;

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const message = document.getElementById("auth-message");

const loginButton = document.getElementById("login-button");
const registerButton = document.getElementById("register-button");

// If a valid customer session already exists, go back to the store.
async function redirectIfLoggedIn() {
    const token = localStorage.getItem("userToken");
    if (!token) return;

    try {
        const response = await fetch(`${API_BASE}/api/users/me`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.ok) {
            window.location.replace("index.html");
            return;
        }

        // Stale or expired session: clear it and let the customer log in.
        localStorage.removeItem("userToken");
        localStorage.removeItem("user");

    } catch (error) {
        // Backend unreachable: keep the token and allow a manual login attempt.
    }
}

redirectIfLoggedIn();

// ======================================
// TABS
// ======================================

function switchTab(tab) {
    const isLogin = tab === "login";

    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;

    document.querySelectorAll(".auth-tab").forEach(button => {
        button.classList.toggle("active", button.dataset.tab === tab);
    });

    message.textContent = "";
    message.className = "";

    const firstInput = isLogin
        ? document.getElementById("login-email")
        : document.getElementById("register-name");

    firstInput.focus();
}

document.querySelectorAll("[data-tab]").forEach(button => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
});

// ======================================
// HELPERS
// ======================================

function showMessage(text, isError = true) {
    message.textContent = text;
    message.className = isError ? "auth-error" : "auth-success";
}

function saveSession(data) {
    localStorage.setItem("userToken", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
}

async function submitAuth(url, payload, button, loadingText) {
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = loadingText;

    try {
        let response;

        try {
            response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });
        } catch (networkError) {
            throw new Error(
                `Cannot reach the server at ${API_BASE}. ` +
                "Start the backend (npm start in the backend folder) and try again."
            );
        }

        const rawBody = await response.text();
        let data = {};

        try {
            data = rawBody ? JSON.parse(rawBody) : {};
        } catch (parseError) {
            throw new Error(
                `The server returned an unexpected response (${response.status}). ` +
                "Make sure the backend is running the latest code and has been restarted."
            );
        }

        if (!response.ok) {
            throw new Error(data.message || `Request failed (${response.status}).`);
        }

        saveSession(data);

        showMessage(data.message || "Success! Redirecting...", false);

        window.location.replace("index.html");

    } catch (error) {
        showMessage(error.message);

    } finally {
        button.disabled = false;
        button.textContent = originalText;
    }
}

// Warn early when the backend is not reachable.
async function checkBackend() {
    try {
        await fetch(`${API_BASE}/api/health`);
    } catch (error) {
        showMessage(
            `Cannot reach the backend at ${API_BASE}. ` +
            "Start the server (npm start in the backend folder), then reload this page."
        );
    }
}

checkBackend();

// ======================================
// LOGIN
// ======================================

loginForm.addEventListener("submit", event => {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    if (!email || !password) {
        showMessage("Please enter your email and password.");
        return;
    }

    submitAuth(LOGIN_URL, { email, password }, loginButton, "Logging in...");
});

// ======================================
// REGISTER
// ======================================

registerForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const phone = document.getElementById("register-phone").value.trim();
    const address = document.getElementById("register-address").value.trim();
    const password = document.getElementById("register-password").value;

    if (!name || !email || !phone || !password) {
        showMessage("Please fill in all required fields.");
        return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        showMessage("Enter a valid 10-digit mobile number.");
        return;
    }

    if (password.length < 6) {
        showMessage("Password must be at least 6 characters long.");
        return;
    }

    submitAuth(
        REGISTER_URL,
        { name, email, phone, address, password },
        registerButton,
        "Creating account..."
    );
});
