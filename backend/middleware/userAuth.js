
const jwt = require("jsonwebtoken");

// Requires a valid customer login.
function userAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please log in to continue."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Customer access denied."
            });
        }

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired login. Please log in again."
        });
    }
}

// Attaches req.user when a valid token is provided, but never blocks the request.
function optionalUserAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next();
    }

    try {
        const decoded = jwt.verify(
            authHeader.split(" ")[1],
            process.env.JWT_SECRET
        );

        if (decoded.role === "customer") {
            req.user = decoded;
        }
    } catch (error) {
        // Invalid token: continue as a guest.
    }

    next();
}

module.exports = userAuth;
module.exports.optional = optionalUserAuth;
