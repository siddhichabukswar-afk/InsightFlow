
const pool = require("../config/db");

// GET ALL PRODUCTS
exports.getProducts = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, product_name, price, cost_price
             FROM products
             WHERE account_id = $1
             ORDER BY id DESC`,
            [req.user.accountId]
        );

        res.json({
            success: true,
            products: result.rows
        });
    } catch (error) {
        console.error("Get products error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load products."
        });
    }
};

// ADD PRODUCT
exports.addProduct = async (req, res) => {
    try {
        const { product_name, price, cost_price } = req.body;

        const name = product_name?.trim();
        const sellingPrice = Number(price);
        const costPrice = Number(cost_price);

        if (!name || price === "" || cost_price === "" ||
            price === undefined || cost_price === undefined ||
            !Number.isFinite(sellingPrice) ||
            !Number.isFinite(costPrice) ||
            sellingPrice < 0 || costPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a product name and valid non-negative prices."
            });
        }

        const result = await pool.query(
            `INSERT INTO products
                (account_id, product_name, price, cost_price)
             VALUES ($1, $2, $3, $4)
             RETURNING id, product_name, price, cost_price`,
            [req.user.accountId, name, sellingPrice, costPrice]
        );

        res.status(201).json({
            success: true,
            message: "Product added successfully!",
            product: result.rows[0]
        });
    } catch (error) {
        console.error("Add product error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to add product."
        });
    }
};

// UPDATE PRODUCT
exports.updateProduct = async (req, res) => {
    try {
        const { product_name, price, cost_price } = req.body;

        const name = product_name?.trim();
        const sellingPrice = Number(price);
        const costPrice = Number(cost_price);

        if (!name || price === "" || cost_price === "" ||
            price === undefined || cost_price === undefined ||
            !Number.isFinite(sellingPrice) ||
            !Number.isFinite(costPrice) ||
            sellingPrice < 0 || costPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a product name and valid non-negative prices."
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET product_name = $1, price = $2, cost_price = $3
             WHERE id = $4 AND account_id = $5
             RETURNING id, product_name, price, cost_price`,
            [name, sellingPrice, costPrice, req.params.id, req.user.accountId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        res.json({
            success: true,
            message: "Product updated successfully!",
            product: result.rows[0]
        });
    } catch (error) {
        console.error("Update product error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update product."
        });
    }
};

// DELETE PRODUCT
exports.deleteProduct = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM products
             WHERE id = $1 AND account_id = $2
             RETURNING id`,
            [req.params.id, req.user.accountId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        res.json({
            success: true,
            message: "Product deleted successfully!"
        });
    } catch (error) {
        console.error("Delete product error:", error);

        if (error.code === "23503") {
            return res.status(409).json({
                success: false,
                message: "This product is linked to existing sales and cannot be deleted."
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to delete product."
        });
    }
};
