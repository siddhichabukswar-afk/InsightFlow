const pool = require("../config/db");

exports.generateDemoData = async (req, res) => {
    let client;

    try {
        const accountId = req.user.accountId;

        if (!accountId) {
            return res.status(403).json({
                success: false,
                message: "No business account found."
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        // Lock this business account to prevent simultaneous generation.
        const account = await client.query(
            "SELECT id FROM business_accounts WHERE id = $1 FOR UPDATE",
            [accountId]
        );

        if (account.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Business account not found."
            });
        }

        // Only generate demo data for an empty account.
        const existingData = await client.query(
            `SELECT
                EXISTS(SELECT 1 FROM customers WHERE account_id = $1) AS has_customers,
                EXISTS(SELECT 1 FROM products WHERE account_id = $1) AS has_products,
                EXISTS(SELECT 1 FROM sales WHERE account_id = $1) AS has_sales`,
            [accountId]
        );

        const data = existingData.rows[0];

        if (data.has_customers || data.has_products || data.has_sales) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "Your account already contains data. Demo data was not added."
            });
        }

        const customerNames = [
            "Aarav Sharma",
            "Priya Patel",
            "Rohan Mehta",
            "Ananya Singh",
            "Kabir Desai"
        ];

        const customers = [];

        for (let i = 0; i < customerNames.length; i++) {
            const result = await client.query(
                `INSERT INTO customers (account_id, customer_name, email)
                 VALUES ($1, $2, $3)
                 RETURNING id`,
                [
                    accountId,
                    customerNames[i],
                    `demo.customer${i + 1}.${accountId}@example.com`
                ]
            );

            customers.push(result.rows[0].id);
        }

        const productData = [
            ["Laptop", 65000, 48000],
            ["Smartphone", 25000, 18000],
            ["Headphones", 3000, 1500],
            ["Smartwatch", 8000, 5000],
            ["Keyboard", 2000, 900]
        ];

        const products = [];

        for (const product of productData) {
            const result = await client.query(
                `INSERT INTO products
                    (account_id, product_name, price, cost_price)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id`,
                [accountId, ...product]
            );

            products.push({
                id: result.rows[0].id,
                price: product[1],
                cost: product[2]
            });
        }

        // Ten sample sales distributed across the five customers.
        const quantities = [1, 2, 3, 1, 2, 1, 1, 2, 1, 3];

        for (let i = 0; i < 10; i++) {
            const customerId = customers[i % customers.length];
            const product = products[i % products.length];
            const quantity = quantities[i];
            const total = product.price * quantity;

            const saleDate = new Date();
            saleDate.setDate(saleDate.getDate() - i);

            const formattedDate = saleDate.toISOString().split("T")[0];

            const saleResult = await client.query(
                `INSERT INTO sales
                    (account_id, customer_id, sale_date, total_amount)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id`,
                [accountId, customerId, formattedDate, total]
            );

            await client.query(
                `INSERT INTO sale_items
                    (sale_id, product_id, quantity, unit_price, unit_cost)
                 VALUES ($1, $2, $3, $4, $5)`,
                [
                    saleResult.rows[0].id,
                    product.id,
                    quantity,
                    product.price,
                    product.cost
                ]
            );
        }

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Demo data generated successfully!",
            generated: {
                customers: 5,
                products: 5,
                sales: 10,
                sale_items: 10
            }
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Demo data generation error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate demo data."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};