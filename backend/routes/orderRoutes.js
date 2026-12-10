
const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const userAuth = require("../middleware/userAuth");

const router = express.Router();

// Place a new order (logged-in customers get the order linked to their account)
router.post("/", userAuth.optional, async (req, res) => {
    try {
        const { customerName, phone, address, items } = req.body;

        if (
            !customerName?.trim() ||
            !phone ||
            !address?.trim() ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide customer details and cart items."
            });
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit mobile number."
            });
        }

        const orderItems = [];
        let totalAmount = 0;

        for (const item of items) {
            if (
                !mongoose.Types.ObjectId.isValid(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product or quantity."
                });
            }

            const product = await Product.findById(item.productId);

            if (!product || !product.isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: "A selected product is unavailable."
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product.name}.`
                });
            }

            orderItems.push({
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity
            });

            totalAmount += product.price * item.quantity;
        }

        const order = await Order.create({
            userId: req.user ? req.user.id : null,
            customerName: customerName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            items: orderItems,
            totalAmount
        });

        for (const item of orderItems) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: -item.quantity }
            });
        }

        res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order
        });

    } catch (error) {
        console.error("Order Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to place order."
        });
    }
});

// Get orders belonging to the logged-in customer
router.get("/mine", userAuth, async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user.id })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            orders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch your orders."
        });
    }
});

// Get all orders
router.get("/", async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });

        res.json({
            success: true,
            orders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch orders."
        });
    }
});

// Update order status
router.put("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status."
            });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        res.json({
            success: true,
            message: "Order status updated successfully.",
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update order status."
        });
    }
});

module.exports = router;
