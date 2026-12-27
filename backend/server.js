const salesRoutes = require("./routes/salesRoutes");
const productRoutes = require("./routes/productRoutes");
const customerRoutes = require("./routes/customerRoutes");
const demoDataRoutes = require("./routes/demoDataRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const authRoutes = require("./routes/authRoutes");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/dashboard", authMiddleware);
app.use("/api/auth", authRoutes);
app.use("/api/demo-data", authMiddleware, demoDataRoutes);
app.use("/api/customers", authMiddleware, customerRoutes);
app.use("/api/products", authMiddleware, productRoutes);
app.use("/api/sales", authMiddleware, salesRoutes);

const PORT = process.env.PORT || 5000;

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to InsightFlow API!",
        status: "Server is running"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "InsightFlow backend is working!"
    });
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            message: "PostgreSQL connected successfully!",
            databaseTime: result.rows[0].now
        });
    } catch (error) {
        console.error("Database test failed:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Dashboard summary API
app.get("/api/dashboard/summary", async (req, res) => {
    try {
        const accountId = req.user.accountId;

        const result = await pool.query(
            `SELECT
                COALESCE(
                    (SELECT SUM(total_amount)
                     FROM sales
                     WHERE account_id = $1), 0
                ) AS total_revenue,

                (SELECT COUNT(*)
                 FROM sales
                 WHERE account_id = $1
                ) AS total_orders,

                (SELECT COUNT(*)
                 FROM customers
                 WHERE account_id = $1
                ) AS total_customers,

                (SELECT COUNT(*)
                 FROM products
                 WHERE account_id = $1
                ) AS total_products,

                COALESCE(
                    (SELECT SUM(si.quantity * (si.unit_price - si.unit_cost))
                     FROM sale_items si
                     JOIN sales s ON s.id = si.sale_id
                     WHERE s.account_id = $1), 0
                ) AS gross_profit
            `,
            [accountId]
        );

        res.json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Dashboard API error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard data"
        });
    }
});
// Revenue chart API
app.get("/api/dashboard/revenue", async (req, res) => {
    try {
        const accountId = req.user.accountId;
        const period = [7, 30, 90].includes(Number(req.query.period))
            ? Number(req.query.period)
            : 7;

        const result = await pool.query(
            `SELECT
                sale_date,
                SUM(total_amount) AS revenue
             FROM sales
             WHERE account_id = $1
               AND sale_date >= CURRENT_DATE - ($2::int - 1)
               AND sale_date <= CURRENT_DATE
             GROUP BY sale_date
             ORDER BY sale_date`,
            [accountId, period]
        );

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Revenue API error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch revenue data"
        });
    }
});

// REAL TRANSACTIONS API
app.get("/api/dashboard/transactions", async (req, res) => {
    try {
        const accountId = req.user.accountId;

        const result = await pool.query(
            `SELECT
                s.id AS sale_id,
                c.customer_name AS customer,
                p.product_name AS product,
                s.sale_date,
                si.quantity,
                (si.quantity * si.unit_price) AS amount
             FROM sales s
             JOIN customers c
                ON s.customer_id = c.id
             JOIN sale_items si
                ON si.sale_id = s.id
             JOIN products p
                ON si.product_id = p.id
             WHERE s.account_id = $1
             ORDER BY s.sale_date DESC, s.id DESC`,
            [accountId]
        );

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Transactions API error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch transactions"
        });
    }
});

// REAL PRODUCT SALES API
app.get("/api/dashboard/products", async (req, res) => {
    try {
        const accountId = req.user.accountId;

        const result = await pool.query(
            `SELECT
                p.product_name,
                COALESCE(SUM(si.quantity), 0) AS units_sold,
                COALESCE(
                    SUM(si.quantity * si.unit_price), 0
                ) AS total_revenue
             FROM products p
             LEFT JOIN sale_items si
                ON si.product_id = p.id
             LEFT JOIN sales s
                ON s.id = si.sale_id
                AND s.account_id = p.account_id
             WHERE p.account_id = $1
             GROUP BY p.id, p.product_name
             ORDER BY total_revenue DESC`,
            [accountId]
        );

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Products API error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch product sales"
        });
    }
});

// CUSTOMER GROWTH API
app.get("/api/dashboard/customer-growth", async (req, res) => {
    try {
       const accountId = req.user.accountId;

        const result = await pool.query(
            `SELECT
        TO_CHAR(
            DATE_TRUNC('month', created_at),
            'Mon YYYY'
        ) AS month,
        COUNT(DISTINCT LOWER(TRIM(customer_name))) AS new_customers,
        DATE_TRUNC('month', created_at) AS month_date
     FROM customers
     WHERE account_id = $1
     GROUP BY DATE_TRUNC('month', created_at)
     ORDER BY month_date`,
    [accountId]
        );

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Customer growth API error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch customer growth"
        });
    }
});
// CUSTOMER ANALYTICS API
app.get("/api/dashboard/customer-analytics", async (req, res) => {
     try {
       const accountId = req.user.accountId;
        
        const result = await pool.query(
            `SELECT
                c.id,
                c.customer_name,
                c.email,
                COUNT(DISTINCT s.id) AS total_purchases,
                COALESCE(SUM(s.total_amount), 0) AS total_spent,
                MAX(s.sale_date) AS last_purchase_date
             FROM customers c
             LEFT JOIN sales s
                ON s.customer_id = c.id
                AND s.account_id = c.account_id
             WHERE c.account_id = $1
             GROUP BY c.id, c.customer_name, c.email
             ORDER BY total_spent DESC`,
            [accountId]
        );

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Customer analytics error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch customer analytics"
        });
    }
});
app.listen(PORT, () => {
    console.log(`InsightFlow server running on http://localhost:${PORT}`);
});
