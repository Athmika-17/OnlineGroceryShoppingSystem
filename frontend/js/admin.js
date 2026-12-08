
const PRODUCTS_URL = "http://localhost:5000/api/products";
const ORDERS_URL = "http://localhost:5000/api/orders";

const token = sessionStorage.getItem("adminToken");

if (!token) {
    window.location.replace("admin-login.html");
} else {
    startAdminDashboard();
}

// Add authentication token to protected requests
function authHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// Handle expired or invalid login
function handleUnauthorized(response) {
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUsername");
        window.location.replace("admin-login.html");
        return true;
    }

    return false;
}

let products = [];
let orders = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showMessage(message, isError = false) {
    const element = document.getElementById("admin-message");
    element.textContent = message;
    element.style.color = isError ? "red" : "green";
}

// Load products
async function loadProducts() {
    const response = await fetch(PRODUCTS_URL);

    if (!response.ok) {
        throw new Error("Unable to load products.");
    }

    const data = await response.json();
    products = Array.isArray(data) ? data : data.products || [];

    displayProducts();
}

// Load orders - Admin authentication required
async function loadOrders() {
    const response = await fetch(ORDERS_URL, {
        headers: authHeaders()
    });

    if (handleUnauthorized(response)) return;

    if (!response.ok) {
        throw new Error("Unable to load orders.");
    }

    const data = await response.json();
    orders = Array.isArray(data) ? data : data.orders || [];

    displayOrders();
}

// Dashboard statistics
function updateStatistics() {
    document.getElementById("total-products").textContent = products.length;
    document.getElementById("total-orders").textContent = orders.length;

    const pending = orders.filter(order => order.status === "Pending").length;

    document.getElementById("pending-orders").textContent = pending;

    const sales = orders
        .filter(order => order.status !== "Cancelled")
        .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

    document.getElementById("total-sales").textContent =
        "₹" + sales.toFixed(2);
}

// Display products
function displayProducts() {
    const tbody = document.getElementById("admin-products");

    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5">No products found.</td></tr>';
        updateStatistics();
        return;
    }

    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${escapeHTML(product.name)}</td>
            <td>${escapeHTML(product.category)}</td>
            <td>₹${Number(product.price).toFixed(2)}</td>
            <td>${escapeHTML(product.stock)} ${escapeHTML(product.unit)}</td>
            <td>
                <button class="action-button edit-button"
                    data-id="${escapeHTML(product._id)}">Edit</button>

                <button class="action-button delete-button"
                    data-id="${escapeHTML(product._id)}">Delete</button>
            </td>
        </tr>
    `).join("");

    updateStatistics();
}

// Display orders
function displayOrders() {
    const tbody = document.getElementById("admin-orders");

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No orders found.</td></tr>';
        updateStatistics();
        return;
    }

    const statuses = ["Pending", "Confirmed", "Delivered", "Cancelled"];

    tbody.innerHTML = orders.map(order => {
        const items = (order.items || [])
            .map(item => `${escapeHTML(item.name)} x ${escapeHTML(item.quantity)}`)
            .join(", ");

        const options = statuses.map(status => `
            <option value="${status}"
                ${order.status === status ? "selected" : ""}>
                ${status}
            </option>
        `).join("");

        return `
            <tr>
                <td>${escapeHTML(order._id)}</td>
                <td>${escapeHTML(order.customerName)}</td>
                <td>${escapeHTML(order.phone)}</td>
                <td>${items}</td>
                <td>₹${Number(order.totalAmount || 0).toFixed(2)}</td>
                <td>${escapeHTML(order.status)}</td>
                <td>
                    <select class="status-select"
                        data-id="${escapeHTML(order._id)}">
                        ${options}
                    </select>
                </td>
            </tr>
        `;
    }).join("");

    updateStatistics();
}

// Open product form
function openProductForm(product = null) {
    const container = document.getElementById("product-form-container");

    document.getElementById("product-form").reset();

    document.getElementById("product-id").value = product?._id || "";
    document.getElementById("product-name").value = product?.name || "";
    document.getElementById("product-description").value = product?.description || "";
    document.getElementById("product-category").value = product?.category || "Fruits";
    document.getElementById("product-price").value = product?.price ?? "";
    document.getElementById("product-stock").value = product?.stock ?? "";
    document.getElementById("product-unit").value = product?.unit || "kg";

    document.getElementById("product-form-title").textContent =
        product ? "Edit Product" : "Add Product";

    container.hidden = false;
    container.scrollIntoView({ behavior: "smooth" });
}

function closeProductForm() {
    document.getElementById("product-form-container").hidden = true;
    document.getElementById("product-form").reset();
    document.getElementById("product-id").value = "";
}

// Add or edit product - Admin authentication required
async function saveProduct(event) {
    event.preventDefault();

    const id = document.getElementById("product-id").value;

    const productData = {
        name: document.getElementById("product-name").value.trim(),
        description: document.getElementById("product-description").value.trim(),
        category: document.getElementById("product-category").value,
        price: Number(document.getElementById("product-price").value),
        stock: Number(document.getElementById("product-stock").value),
        unit: document.getElementById("product-unit").value.trim(),
        image: "",
        isAvailable: true
    };

    try {
        const response = await fetch(
            id ? `${PRODUCTS_URL}/${encodeURIComponent(id)}` : PRODUCTS_URL,
            {
                method: id ? "PUT" : "POST",
                headers: authHeaders(),
                body: JSON.stringify(productData)
            }
        );

        if (handleUnauthorized(response)) return;

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to save product.");
        }

        showMessage(id ? "Product updated successfully!" : "Product added successfully!");

        closeProductForm();
        await loadProducts();

    } catch (error) {
        showMessage(error.message, true);
    }
}

// Delete product - Admin authentication required
async function deleteProduct(id) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
        const response = await fetch(
            `${PRODUCTS_URL}/${encodeURIComponent(id)}`,
            {
                method: "DELETE",
                headers: authHeaders()
            }
        );

        if (handleUnauthorized(response)) return;

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete product.");
        }

        showMessage("Product deleted successfully!");
        await loadProducts();

    } catch (error) {
        showMessage(error.message, true);
    }
}

// Update order status - Admin authentication required
async function updateOrderStatus(id, status) {
    try {
        const response = await fetch(
            `${ORDERS_URL}/${encodeURIComponent(id)}/status`,
            {
                method: "PUT",
                headers: authHeaders(),
                body: JSON.stringify({ status })
            }
        );

        if (handleUnauthorized(response)) return;

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to update order status.");
        }

        showMessage("Order status updated successfully!");
        await loadOrders();

    } catch (error) {
        showMessage(error.message, true);
    }
}

// Refresh dashboard
async function refreshDashboard() {
    try {
        await Promise.all([loadProducts(), loadOrders()]);
        updateStatistics();
    } catch (error) {
        showMessage(error.message, true);
    }
}

// Start dashboard after checking token
function startAdminDashboard() {
    document.getElementById("admin-username").textContent =
        sessionStorage.getItem("adminUsername") || "Admin";

    document.getElementById("logout-button").addEventListener("click", () => {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUsername");
        window.location.replace("admin-login.html");
    });

    document.getElementById("show-product-form").addEventListener("click", () => {
        openProductForm();
    });

    document.getElementById("cancel-product-form").addEventListener("click", () => {
        closeProductForm();
    });

    document.getElementById("product-form").addEventListener("submit", saveProduct);

    document.getElementById("admin-products").addEventListener("click", event => {
        const id = event.target.dataset.id;

        if (!id) return;

        if (event.target.classList.contains("edit-button")) {
            const product = products.find(item => item._id === id);
            if (product) openProductForm(product);
        }

        if (event.target.classList.contains("delete-button")) {
            deleteProduct(id);
        }
    });

    document.getElementById("admin-orders").addEventListener("change", event => {
        if (!event.target.classList.contains("status-select")) return;

        updateOrderStatus(event.target.dataset.id, event.target.value);
    });

    refreshDashboard();
}
