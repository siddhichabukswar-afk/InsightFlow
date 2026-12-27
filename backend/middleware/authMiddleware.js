const pool = require("../config/db");
const jwt = require("jsonwebtoken");

async function authMiddleware(req, res, next) {
    try {
        // Get authorization header
        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please log in."
            });
        }

        // Extract token
        const token = authHeader.split(" ")[1];

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Attach user information to request
       req.user = decoded;

const accountResult = await pool.query(
    `SELECT account_id, role
     FROM account_members
     WHERE user_id = $1
     ORDER BY id ASC
     LIMIT 1`,
    [decoded.id]
);

if (accountResult.rows.length === 0) {
    return res.status(403).json({
        success: false,
        message: "No business account is linked to this user."
    });
}

req.user.accountId = accountResult.rows[0].account_id;
req.user.role = accountResult.rows[0].role;

next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }
}

module.exports = authMiddleware;
