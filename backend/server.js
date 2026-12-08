
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminAuthRoutes = require("./routes/adminAuthRoutes");
const adminAuth = require("./middleware/adminAuth");

const app = express();

app.use(cors());
app.use(express.json());

// Home
app.get("/", (req, res) => {
    res.send("Online Grocery Shopping System API is running!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend is working!",
        database: mongoose.connection.readyState === 1
            ? "MongoDB Connected"
            : "MongoDB Disconnected"
    });
});

// Admin login
app.use("/api/admin", adminAuthRoutes);

// Protect product management operations
app.post("/api/products", adminAuth);
app.put("/api/products/:id", adminAuth);
app.delete("/api/products/:id", adminAuth);

// Protect order management operations
app.get("/api/orders", adminAuth);
app.put("/api/orders/:id/status", adminAuth);

// Public product browsing
app.use("/api/products", productRoutes);

// Customer order placement remains public
app.use("/api/orders", orderRoutes);

// Connect MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Error:", error.message);
    });
