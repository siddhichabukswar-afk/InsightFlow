
const pool = require("../config/db");

// GET SALES HISTORY
exports.getSales = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                s.id,
                s.sale_date,
                s.total_amount,
                c.customer_name,
                COALESCE(SUM(si.quantity), 0)::INTEGER AS total_items,
                COALESCE(SUM(si.quantity * (si.unit_price - si.unit_cost)), 0) AS gross_profit
             FROM sales s
             LEFT JOIN customers c ON c.id = s.customer_id
             LEFT JOIN sale_items si ON si.sale_id = s.id
             WHERE s.account_id = $1
             GROUP BY s.id, s.sale_date, s.total_amount, c.customer_name
             ORDER BY s.id DESC`,
            [req.user.accountId]
        );

        res.json({ success: true, sales: result.rows });
    } catch (error) {
        console.error("Get sales error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load sales."
        });
    }
};

// CREATE A SALE
exports.createSale = async (req, res) => {
    const client = await pool.connect();

    try {
        const accountId = req.user.accountId;
        const { customer_id, items } = req.body;

        if (!customer_id || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Select a customer and at least one product."
            });
        }

        const customerResult = await client.query(
            `SELECT id FROM customers
             WHERE id = $1 AND account_id = $2`,
            [customer_id, accountId]
        );

        if (customerResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        // Validate and combine repeated product IDs.
        const quantities = new Map();

        for (const item of items) {
            const productId = Number(item.product_id);
            const quantity = Number(item.quantity);

            if (
                !Number.isInteger(productId) ||
                productId <= 0 ||
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each product needs a valid positive quantity."
                });
            }

            quantities.set(
                productId,
                (quantities.get(productId) || 0) + quantity
            );
        }

        await client.query("BEGIN");

        const productIds = [...quantities.keys()];

        const productResult = await client.query(
            `SELECT id, product_name, price, cost_price
             FROM products
             WHERE account_id = $1 AND id = ANY($2::int[])
             FOR SHARE`,
            [accountId, productIds]
        );

        if (productResult.rows.length !== productIds.length) {
            throw new Error("One or more selected products could not be found.");
        }

        let totalAmount = 0;

        for (const product of productResult.rows) {
            const quantity = quantities.get(product.id);
            totalAmount += Number(product.price) * quantity;
        }

        const saleResult = await client.query(
            `INSERT INTO sales (account_id, customer_id, sale_date, total_amount)
             VALUES ($1, $2, CURRENT_DATE, $3)
             RETURNING id, sale_date, total_amount`,
            [accountId, customer_id, totalAmount]
        );

        const sale = saleResult.rows[0];

        for (const product of productResult.rows) {
            const quantity = quantities.get(product.id);

            await client.query(
                `INSERT INTO sale_items
                    (sale_id, product_id, quantity, unit_price, unit_cost)
                 VALUES ($1, $2, $3, $4, $5)`,
                [
                    sale.id,
                    product.id,
                    quantity,
                    product.price,
                    product.cost_price
                ]
            );
        }

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Sale recorded successfully!",
            sale
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Create sale error:", error);

        res.status(400).json({
            success: false,
            message: error.message || "Unable to record sale."
        });
    } finally {
        client.release();
    }
};
