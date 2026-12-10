
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const userAuth = require("../middleware/userAuth");

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9]{10}$/;

function createToken(user) {
    return jwt.sign(
        {
            id: user._id.toString(),
            role: "customer",
            name: user.name
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

function toPublicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address
    };
}

// Register a new customer
router.post("/register", async (req, res) => {
    try {
        const { name, email, phone, address, password } = req.body;

        if (
            !name?.trim() ||
            !email?.trim() ||
            !phone?.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in name, email, mobile number and password."
            });
        }

        if (!EMAIL_PATTERN.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address."
            });
        }

        if (!PHONE_PATTERN.test(phone.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit mobile number."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            address: (address || "").trim(),
            passwordHash
        });

        res.status(201).json({
            success: true,
            message: "Account created successfully.",
            token: createToken(user),
            user: toPublicUser(user)
        });

    } catch (error) {
        // A duplicate key error can still happen if two requests race.
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        console.error("Customer register error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create your account right now."
        });
    }
});

// Customer login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Enter your email and password."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        res.json({
            success: true,
            message: "Login successful.",
            token: createToken(user),
            user: toPublicUser(user)
        });

    } catch (error) {
        console.error("Customer login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error during login."
        });
    }
});

// Current logged-in customer
router.get("/me", userAuth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        res.json({
            success: true,
            user: toPublicUser(user)
        });

    } catch (error) {
        console.error("Customer profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load your account."
        });
    }
});

module.exports = router;
