
document.addEventListener("DOMContentLoaded", () => {
    const salesForm = document.getElementById("salesForm");
    if (!salesForm) return;

    const customerSelect = document.getElementById("saleCustomer");
    const productSelect = document.getElementById("saleProduct");
    const quantityInput = document.getElementById("saleQuantity");
    const addItemBtn = document.getElementById("addSaleItem");
    const itemsTable = document.getElementById("saleItemsTable");
    const totalDisplay = document.getElementById("saleTotal");
    const historyTable = document.getElementById("salesHistoryTable");
    const searchInput = document.getElementById("salesSearch");
    const saveBtn = document.getElementById("saveSaleBtn");

    const API = "http://localhost:5000/api";

    let customers = [];
    let products = [];
    let cart = [];
    let sales = [];

    const token = () => sessionStorage.getItem("insightflowToken");

    function money(value) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(value) || 0);
    }

    function escapeText(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    async function request(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token()}`,
                ...(options.headers || {})
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Request failed.");
        }

        return result;
    }

    // LOAD CUSTOMERS AND PRODUCTS
    async function loadOptions() {
        try {
            const [customerResult, productResult] = await Promise.all([
                request(`${API}/customers`),
                request(`${API}/products`)
            ]);

            customers = customerResult.customers || [];
            products = productResult.products || [];

            customerSelect.innerHTML =
                '<option value="">Choose a customer</option>' +
                customers.map(customer => `
                    <option value="${customer.id}">
                        ${escapeText(customer.customer_name)}
                    </option>
                `).join("");

            productSelect.innerHTML =
                '<option value="">Choose a product</option>' +
                products.map(product => `
                    <option value="${product.id}">
                        ${escapeText(product.product_name)}
                        (${money(product.price)})
                    </option>
                `).join("");

            if (!customers.length) {
                customerSelect.innerHTML =
                    '<option value="">Add a customer first</option>';
            }

            if (!products.length) {
                productSelect.innerHTML =
                    '<option value="">Add a product first</option>';
            }

        } catch (error) {
            console.error("Sales options error:", error);
            alert("Unable to load customers or products. Check the backend.");
        }
    }

    // DISPLAY CART
    function renderCart() {
        if (!cart.length) {
            itemsTable.innerHTML =
                '<tr><td colspan="5">No products added yet.</td></tr>';
            totalDisplay.textContent = "Total: ₹0.00";
            return;
        }

        let total = 0;

        itemsTable.innerHTML = cart.map((item, index) => {
            const subtotal = item.price * item.quantity;
            total += subtotal;

            return `
                <tr>
                    <td>${escapeText(item.name)}</td>
                    <td>${item.quantity}</td>
                    <td>${money(item.price)}</td>
                    <td>${money(subtotal)}</td>
                    <td>
                        <button
                            type="button"
                            class="product-delete-btn"
                            data-remove="${index}">
                            Remove
                        </button>
                    </td>
                </tr>
            `;
        }).join("");

        totalDisplay.textContent = `Total: ${money(total)}`;
    }

    // ADD PRODUCT TO CART
    addItemBtn.addEventListener("click", () => {
        const id = Number(productSelect.value);
        const quantity = Number(quantityInput.value);

        const product = products.find(item => Number(item.id) === id);

        if (!product) {
            alert("Please select a product.");
            return;
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
            alert("Enter a valid quantity.");
            return;
        }

        const existing = cart.find(item => Number(item.id) === id);

        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({
                id: product.id,
                name: product.product_name,
                price: Number(product.price),
                quantity
            });
        }

        quantityInput.value = 1;
        productSelect.value = "";
        renderCart();
    });

    // REMOVE PRODUCT FROM CART
    itemsTable.addEventListener("click", event => {
        const button = event.target.closest("[data-remove]");
        if (!button) return;

        cart.splice(Number(button.dataset.remove), 1);
        renderCart();
    });

    // SAVE SALE
    salesForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (!customerSelect.value) {
            alert("Please select a customer.");
            return;
        }

        if (!cart.length) {
            alert("Please add at least one product.");
            return;
        }

        saveBtn.disabled = true;

        try {
            const result = await request(`${API}/sales`, {
                method: "POST",
                body: JSON.stringify({
                    customer_id: Number(customerSelect.value),
                    items: cart.map(item => ({
                        product_id: Number(item.id),
                        quantity: item.quantity
                    }))
                })
            });

            alert(result.message || "Sale recorded successfully!");

           cart = [];
customerSelect.value = "";
productSelect.value = "";
quantityInput.value = 1;

renderCart();
await loadSales();

if (typeof window.refreshDashboardAfterSale === "function") {
    await window.refreshDashboardAfterSale();
}

if (typeof window.refreshDashboardAfterSale === "function") {
    await window.refreshDashboardAfterSale();
}

        } catch (error) {
            alert(error.message);
            console.error("Save sale error:", error);
        } finally {
            saveBtn.disabled = false;
        }
    });

    // DISPLAY SALES HISTORY
    function renderSales(list) {
        if (!list.length) {
            historyTable.innerHTML =
                '<tr><td colspan="6">No sales recorded yet.</td></tr>';
            return;
        }

        historyTable.innerHTML = list.map(sale => `
            <tr>
                <td>#${sale.id}</td>
                <td>${escapeText(sale.customer_name || "Unknown")}</td>
                <td>${escapeText(
                    String(sale.sale_date || "").slice(0, 10)
                )}</td>
                <td>${sale.total_items}</td>
                <td>${money(sale.total_amount)}</td>
                <td>${money(sale.gross_profit)}</td>
            </tr>
        `).join("");
    }

    async function loadSales() {
        try {
            const result = await request(`${API}/sales`);
            sales = result.sales || [];
            filterSales();
        } catch (error) {
            console.error("Sales history error:", error);
            historyTable.innerHTML =
                '<tr><td colspan="6">Unable to load sales.</td></tr>';
        }
    }

    // SEARCH SALES
    function filterSales() {
        const term = searchInput.value.trim().toLowerCase();

        const filtered = sales.filter(sale =>
            (sale.customer_name || "").toLowerCase().includes(term) ||
            String(sale.id).includes(term)
        );

        renderSales(filtered);
    }

    searchInput.addEventListener("input", filterSales);

    // INITIAL LOAD
    loadOptions();
    loadSales();
});
