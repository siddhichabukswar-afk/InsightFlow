const pool = require("../config/db");

// GET: List customers belonging to the logged-in business
exports.getCustomers = async (req, res) => {
    try {
        const accountId = req.user.accountId;

        const result = await pool.query(
            `SELECT
                c.id,
                c.customer_name,
                c.email,
                c.created_at,
                COUNT(DISTINCT s.id) AS total_purchases,
                COALESCE(SUM(s.total_amount), 0) AS total_spent
             FROM customers c
             LEFT JOIN sales s
                ON s.customer_id = c.id
                AND s.account_id = c.account_id
             WHERE c.account_id = $1
             GROUP BY c.id
             ORDER BY c.created_at DESC`,
            [accountId]
        );

        res.json({ success: true, customers: result.rows });
    } catch (error) {
        console.error("Get customers error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load customers."
        });
    }
};

// POST: Add a customer
exports.addCustomer = async (req, res) => {
    try {
        const accountId = req.user.accountId;
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase() || null;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Customer name is required."
            });
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const result = await pool.query(
            `INSERT INTO customers (account_id, customer_name, email)
             VALUES ($1, $2, $3)
             RETURNING id, customer_name, email, created_at`,
            [accountId, name, email]
        );

        res.status(201).json({
            success: true,
            message: "Customer added successfully!",
            customer: result.rows[0]
        });
    } catch (error) {
        console.error("Add customer error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to add customer."
        });
    }
};

// PUT: Edit a customer
exports.updateCustomer = async (req, res) => {
    try {
        const accountId = req.user.accountId;
        const customerId = Number(req.params.id);
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase() || null;

        if (!Number.isInteger(customerId) || customerId <= 0 || !name) {
            return res.status(400).json({
                success: false,
                message: "A valid customer ID and name are required."
            });
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const result = await pool.query(
            `UPDATE customers
             SET customer_name = $1, email = $2
             WHERE id = $3 AND account_id = $4
             RETURNING id, customer_name, email, created_at`,
            [name, email, customerId, accountId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        res.json({
            success: true,
            message: "Customer updated successfully!",
            customer: result.rows[0]
        });
    } catch (error) {
        console.error("Update customer error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update customer."
        });
    }
};

// DELETE: Delete a customer if they have no sales
exports.deleteCustomer = async (req, res) => {
    try {
        const accountId = req.user.accountId;
        const customerId = Number(req.params.id);

        if (!Number.isInteger(customerId) || customerId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID."
            });
        }

        const existing = await pool.query(
            `SELECT id FROM customers
             WHERE id = $1 AND account_id = $2`,
            [customerId, accountId]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        const sales = await pool.query(
            `SELECT EXISTS (
                SELECT 1 FROM sales
                WHERE customer_id = $1 AND account_id = $2
             ) AS has_sales`,
            [customerId, accountId]
        );

        if (sales.rows[0].has_sales) {
            return res.status(409).json({
                success: false,
                message: "This customer has sales records and cannot be deleted. Keep the customer record to preserve sales history."
            });
        }

        await pool.query(
            `DELETE FROM customers
             WHERE id = $1 AND account_id = $2`,
            [customerId, accountId]
        );

        res.json({
            success: true,
            message: "Customer deleted successfully."
        });
    } catch (error) {
        console.error("Delete customer error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to delete customer."
        });
    }
};