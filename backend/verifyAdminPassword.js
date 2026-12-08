
require("dotenv").config();

const bcrypt = require("bcryptjs");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function verifyPassword() {
    const hash = process.env.ADMIN_PASSWORD_HASH;

    console.log("Username:", process.env.ADMIN_USERNAME);
    console.log("Hash length:", hash ? hash.length : 0);
    console.log("Bcrypt format:", /^\$2[aby]\$\d{2}\$/.test(hash || ""));

    rl.question("Enter your admin password: ", async (password) => {
        try {
            const matches = await bcrypt.compare(password, hash);

            console.log(
                matches
                    ? "PASSWORD CHECK: SUCCESS"
                    : "PASSWORD CHECK: FAILED"
            );
        } catch (error) {
            console.log("Verification error:", error.message);
        }

        rl.close();
    });
}

verifyPassword();
