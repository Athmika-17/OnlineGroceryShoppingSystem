
// ==========================================================
// LOCAL DEVELOPMENT SERVER
// ----------------------------------------------------------
// Runs an embedded MongoDB so the app works without Atlas.
// Usage: npm run dev:local
//
// WARNING: this is for local development only. Use `npm start`
// with backend/.env (MONGO_URI) for a real deployment.
// ==========================================================

require("dotenv").config();

const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");

// Load .env first so real values take precedence over dev defaults.
const usesDefaultJwtSecret = !process.env.JWT_SECRET;
const usesDefaultAdminPassword = !process.env.ADMIN_PASSWORD_HASH;

process.env.JWT_SECRET =
    process.env.JWT_SECRET || "freshmart-local-dev-secret-change-me";

process.env.ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";

if (usesDefaultAdminPassword) {
    process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync("admin123", 10);
}

async function startLocalDatabase() {
    const { MongoMemoryServer } = require("mongodb-memory-server");

    const dataDir = path.join(__dirname, ".mongo-data");
    fs.mkdirSync(dataDir, { recursive: true });

    console.log("Starting local development MongoDB (first run may download it)...");

    const mongod = await MongoMemoryServer.create({
        instance: {
            dbPath: dataDir,
            storageEngine: "wiredTiger"
        }
    });

    // server.js connects using this URI.
    process.env.MONGO_URI = mongod.getUri("freshmart");

    console.log("Local database ready.");
    console.log(`  Data folder: ${dataDir}`);

    require("./server");

    seedSampleProducts();

    async function shutdown() {
        const mongoose = require("mongoose");

        try {
            await mongoose.disconnect();
        } catch (error) {
            // Ignore shutdown errors.
        }

        try {
            await mongod.stop();
        } catch (error) {
            // Ignore shutdown errors.
        }

        process.exit(0);
    }

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

function seedSampleProducts() {
    const mongoose = require("mongoose");
    const Product = require("./models/Product");

    const sampleProducts = [
        {
            name: "Basmati Rice",
            description: "Long-grain aromatic rice for everyday meals.",
            category: "Grains",
            price: 120,
            stock: 50,
            unit: "kg"
        },
        {
            name: "Whole Wheat Atta",
            description: "Stone-ground whole wheat flour for soft rotis.",
            category: "Grains",
            price: 45,
            stock: 60,
            unit: "kg"
        },
        {
            name: "Fresh Bananas",
            description: "Naturally ripened, sweet bananas.",
            category: "Fruits",
            price: 60,
            stock: 40,
            unit: "dozen"
        },
        {
            name: "Apples",
            description: "Crisp and juicy apples, hand-picked.",
            category: "Fruits",
            price: 180,
            stock: 20,
            unit: "kg"
        },
        {
            name: "Tomatoes",
            description: "Farm-fresh tomatoes for curries and salads.",
            category: "Vegetables",
            price: 40,
            stock: 35,
            unit: "kg"
        },
        {
            name: "Full Cream Milk",
            description: "Fresh full cream milk, delivered daily.",
            category: "Dairy",
            price: 55,
            stock: 30,
            unit: "litre"
        },
        {
            name: "Paneer",
            description: "Soft, fresh cottage cheese cubes.",
            category: "Dairy",
            price: 90,
            stock: 15,
            unit: "250g"
        },
        {
            name: "Sunflower Oil",
            description: "Light and healthy cooking oil.",
            category: "Grocery",
            price: 150,
            stock: 25,
            unit: "litre"
        }
    ];

    async function seed() {
        try {
            const count = await Product.countDocuments();

            if (count === 0) {
                await Product.insertMany(sampleProducts);
                console.log("Seeded 8 sample products.");
            }
        } catch (error) {
            console.warn("Unable to seed sample products:", error.message);
        }

        printDevNotice();
    }

    if (mongoose.connection.readyState === 1) {
        seed();
    } else {
        mongoose.connection.once("open", seed);
    }
}

function printDevNotice() {
    console.log("");
    console.log("Local development mode");
    console.log("  Customer accounts: register/login from the store");
    if (usesDefaultAdminPassword) {
        console.log("  Admin login     : admin / admin123 (dev only)");
    } else {
        console.log(`  Admin login     : ${process.env.ADMIN_USERNAME} (from .env)`);
    }
    if (usesDefaultJwtSecret) {
        console.log("  Note: using a default dev JWT secret. Set JWT_SECRET in .env for stability.");
    }
    console.log("");
}

startLocalDatabase().catch(error => {
    console.error("Unable to start the local development database.");
    console.error(error.message || error);
    process.exit(1);
});
