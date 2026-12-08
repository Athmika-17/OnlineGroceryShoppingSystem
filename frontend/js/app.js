
const API_URL = "http://localhost:5000/api/products";
const ORDER_URL = "http://localhost:5000/api/orders";

let allProducts = [];
let cart = JSON.parse(localStorage.getItem("groceryCart")) || [];
let selectedCategory = "All";

// ======================================
// ELEMENTS
// ======================================

const productList = document.getElementById("product-list");
const searchInput = document.getElementById("search");

// ======================================
// THREE-SLIDE AUTOMATIC CAROUSEL
// ======================================

let currentSlide = 0;
let slideTimer = null;

function showSlide(index) {
    const slides = document.querySelectorAll(".hero-slide");
    const dots = document.querySelectorAll(".slider-dot");

    if (slides.length === 0) return;

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {
        slide.classList.toggle("active", i === currentSlide);
    });

    dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === currentSlide);
    });
}

function changeSlide(direction) {
    showSlide(currentSlide + direction);
    restartSlideTimer();
}

function goToSlide(index) {
    showSlide(index);
    restartSlideTimer();
}

function restartSlideTimer() {
    clearInterval(slideTimer);

    slideTimer = setInterval(() => {
        showSlide(currentSlide + 1);
    }, 4000);
}

function initializeSlider() {
    showSlide(0);
    restartSlideTimer();
}

// ======================================
// ESCAPE HTML
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ======================================
// PRODUCT ICONS
// ======================================

function getProductIcon(name) {
    const productName = name.toLowerCase();

    if (productName.includes("rice")) return "🌾";
    if (productName.includes("milk")) return "🥛";
    if (productName.includes("apple")) return "🍎";
    if (productName.includes("tomato")) return "🍅";
    if (productName.includes("potato")) return "🥔";
    if (productName.includes("sugar")) return "🍬";
    if (productName.includes("banana")) return "🍌";
    if (productName.includes("oil")) return "🫒";

    return "🛒";
}

// ======================================
// LOAD PRODUCTS FROM MONGODB
// ======================================

async function loadProducts() {
    try {
        productList.innerHTML = "<p>Loading products...</p>";

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load products.");
        }

        const result = await response.json();

        allProducts = Array.isArray(result)
            ? result
            : result.products || [];

        displayProducts(allProducts);

    } catch (error) {
        productList.innerHTML =
            "<p>Unable to load products. Please check your backend.</p>";

        console.error(error);
    }
}

// ======================================
// DISPLAY PRODUCTS
// ======================================

function displayProducts(products) {
    if (products.length === 0) {
        productList.innerHTML = "<p>No products found.</p>";
        return;
    }

    productList.innerHTML = products.map(product => `
        <div class="product-card">

            <div class="product-icon">
                ${getProductIcon(product.name)}
            </div>

            <h3>${escapeHTML(product.name)}</h3>

            <p>${escapeHTML(product.description)}</p>

            <p>Category: ${escapeHTML(product.category)}</p>

            <p class="product-price">
                ₹${Number(product.price).toFixed(2)}
                / ${escapeHTML(product.unit)}
            </p>

            <p>Stock: ${Number(product.stock)}</p>

            <button
                class="add-button"
                data-product-id="${escapeHTML(product._id)}"
                ${product.stock <= 0 || !product.isAvailable ? "disabled" : ""}
            >
                ${product.stock <= 0 || !product.isAvailable
                    ? "Out of Stock"
                    : "Add to Cart"}
            </button>

        </div>
    `).join("");
}

// ======================================
// FILTER PRODUCTS
// ======================================

function filterProducts(category) {
    selectedCategory = category;
    applyFilters();
}

function applyFilters() {
    const searchText = searchInput.value.toLowerCase().trim();

    const filteredProducts = allProducts.filter(product => {
        const matchesCategory =
            selectedCategory === "All" ||
            product.category.toLowerCase() === selectedCategory.toLowerCase();

        const matchesSearch =
            product.name.toLowerCase().includes(searchText) ||
            product.category.toLowerCase().includes(searchText);

        return matchesCategory && matchesSearch;
    });

    displayProducts(filteredProducts);
}

// ======================================
// SAVE CART
// ======================================

function saveCart() {
    localStorage.setItem("groceryCart", JSON.stringify(cart));
    updateCartCount();
}

// ======================================
// UPDATE CART COUNT
// ======================================

function updateCartCount() {
    const count = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    document.getElementById("cart-count").textContent = count;
}

// ======================================
// ADD PRODUCT TO CART
// ======================================

function addToCart(productId) {
    const product = allProducts.find(
        item => item._id === productId
    );

    if (!product || product.stock <= 0 || !product.isAvailable) {
        alert("This product is not available.");
        return;
    }

    const existingItem = cart.find(
        item => item._id === productId
    );

    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            alert("You cannot add more than the available stock.");
            return;
        }

        existingItem.quantity++;

    } else {
        cart.push({
            _id: product._id,
            name: product.name,
            price: product.price,
            unit: product.unit,
            quantity: 1
        });
    }

    saveCart();

    alert(product.name + " added to cart!");
}

// ======================================
// DISPLAY CART
// ======================================

function showCart() {
    const cartSection = document.getElementById("cart-section");
    const cartItems = document.getElementById("cart-items");

    cartSection.hidden = false;

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is empty.</p>";

    } else {
        cartItems.innerHTML = cart.map(item => `
            <div class="cart-item">

                <div>
                    <strong>${escapeHTML(item.name)}</strong>
                    <p>
                        ₹${Number(item.price).toFixed(2)}
                        × ${item.quantity}
                    </p>
                </div>

                <button data-remove-id="${escapeHTML(item._id)}">
                    Remove
                </button>

            </div>
        `).join("");
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    document.getElementById("cart-total").textContent =
        total.toFixed(2);

    cartSection.scrollIntoView({ behavior: "smooth" });
}

// ======================================
// HIDE CART
// ======================================

function hideCart() {
    document.getElementById("cart-section").hidden = true;
}

// ======================================
// REMOVE PRODUCT
// ======================================

function removeFromCart(productId) {
    cart = cart.filter(item => item._id !== productId);

    saveCart();
    showCart();
}

// ======================================
// CLEAR CART
// ======================================

function clearCart() {
    cart = [];

    saveCart();
    showCart();
}

// ======================================
// PLACE ORDER
// ======================================

async function placeOrder(event) {
    event.preventDefault();

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const customerName =
        document.getElementById("customer-name").value.trim();

    const phone =
        document.getElementById("customer-phone").value.trim();

    const address =
        document.getElementById("customer-address").value.trim();

    const message = document.getElementById("order-message");

    const submitButton = document.querySelector(
        "#checkout-form button[type='submit']"
    );

    if (!customerName || !phone || !address) {
        alert("Please fill in all delivery details.");
        return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
    }

    const orderData = {
        customerName,
        phone,
        address,
        items: cart.map(item => ({
            productId: item._id,
            quantity: item.quantity
        }))
    };

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Placing Order...";

        message.textContent = "Processing your order...";

        const response = await fetch(ORDER_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(orderData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Order failed.");
        }

        cart = [];
        saveCart();

        document.getElementById("checkout-form").reset();

        message.innerHTML = `
            <h3>🎉 Order Placed Successfully!</h3>
            <p>Thank you for shopping with FreshMart.</p>
            <p>Order ID: ${escapeHTML(result.order._id)}</p>
            <p>Total Amount: ₹${Number(result.order.totalAmount).toFixed(2)}</p>
            <p>Order Status: ${escapeHTML(result.order.status)}</p>
        `;

        showCart();

        document.getElementById("cart-items").innerHTML =
            "<p>Your order has been placed. Your cart is now empty.</p>";

        document.getElementById("cart-total").textContent = "0.00";

        message.scrollIntoView({ behavior: "smooth" });

        loadProducts();

    } catch (error) {
        message.textContent = error.message;
        console.error("Order error:", error);

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Confirm & Place Order";
    }
}

// ======================================
// PRODUCT BUTTON EVENTS
// ======================================

productList.addEventListener("click", event => {
    const button = event.target.closest("[data-product-id]");

    if (button) {
        addToCart(button.dataset.productId);
    }
});

// ======================================
// CART REMOVE EVENTS
// ======================================

document.getElementById("cart-items").addEventListener(
    "click",
    event => {
        const button = event.target.closest("[data-remove-id]");

        if (button) {
            removeFromCart(button.dataset.removeId);
        }
    }
);

// ======================================
// SEARCH
// ======================================

searchInput.addEventListener("input", applyFilters);

// ======================================
// CHECKOUT FORM
// ======================================

document.getElementById("checkout-form").addEventListener(
    "submit",
    placeOrder
);

// ======================================
// INITIALIZE WEBSITE
// ======================================

updateCartCount();
loadProducts();
initializeSlider();
