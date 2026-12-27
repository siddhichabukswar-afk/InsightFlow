
const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// USER REGISTRATION
// ==========================================


exports.register = async (req, res) => {
    const client = await pool.connect();

    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (
            !normalizedName ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid details. Password must contain at least 8 characters."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await client.query("BEGIN");

        const existingUser = await client.query(
            "SELECT id FROM app_users WHERE LOWER(email) = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const userResult = await client.query(
            `INSERT INTO app_users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email`,
            [normalizedName, normalizedEmail, hashedPassword]
        );

        const user = userResult.rows[0];

        const businessResult = await client.query(
            `INSERT INTO business_accounts (business_name)
             VALUES ($1)
             RETURNING id, business_name`,
            [`${normalizedName}'s Business`]
        );

        const business = businessResult.rows[0];

        await client.query(
            `INSERT INTO account_members (account_id, user_id, role)
             VALUES ($1, $2, $3)`,
            [business.id, user.id, "owner"]
        );

        await client.query("COMMIT");

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            token,
            user,
            business
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to register user."
        });

    } finally {
        client.release();
    }
};



// ==========================================
// USER LOGIN
// ==========================================

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find user
        const result = await pool.query(
            `SELECT id, name, email, password_hash
             FROM app_users
             WHERE LOWER(email) = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        // Compare entered password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to log in."
        });
    }
};
