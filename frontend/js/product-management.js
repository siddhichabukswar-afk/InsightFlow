
document.addEventListener("DOMContentLoaded", () => {
    const productForm = document.getElementById("productForm");
    const productTable = document.getElementById("productManagementTable");
    const productSearch = document.getElementById("managementProductSearch");

    if (!productForm || !productTable) return;

    const productId = document.getElementById("productId");
    const productName = document.getElementById("newProductName");
    const productPrice = document.getElementById("newProductPrice");
    const productCost = document.getElementById("newProductCost");
    const formTitle = document.getElementById("productFormTitle");
    const submitBtn = document.getElementById("productSubmitBtn");
    const cancelBtn = document.getElementById("cancelProductEdit");

    const API_URL = "http://localhost:5000/api/products";

    let products = [];

    function getToken() {
        return sessionStorage.getItem("insightflowToken");
    }

    function formatProductCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    function escapeProductText(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    async function productRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`,
                ...(options.headers || {})
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong.");
        }

        return result;
    }

    // DISPLAY PRODUCTS
    function renderProducts(list) {
        if (list.length === 0) {
            productTable.innerHTML = `
                <tr>
                    <td colspan="5">No products found. Add your first product!</td>
                </tr>
            `;
            return;
        }

        productTable.innerHTML = list.map(product => {
            const profit = Number(product.price) - Number(product.cost_price);

            return `
                <tr>
                    <td>${escapeProductText(product.product_name)}</td>
                    <td>${formatProductCurrency(product.price)}</td>
                    <td>${formatProductCurrency(product.cost_price)}</td>
                    <td>${formatProductCurrency(profit)}</td>
                    <td>
                        <button type="button"
                            class="product-edit-btn"
                            data-action="edit"
                            data-id="${product.id}">
                            Edit
                        </button>

                        <button type="button"
                            class="product-delete-btn"
                            data-action="delete"
                            data-id="${product.id}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // LOAD PRODUCTS
    async function loadProducts() {
        try {
            const result = await productRequest(API_URL);

            products = result.products || [];
            renderProducts(products);

        } catch (error) {
            console.error("Product loading error:", error);

            productTable.innerHTML = `
                <tr>
                    <td colspan="5">Unable to load products.</td>
                </tr>
            `;
        }
    }

    // RESET FORM
    function resetProductForm() {
        productForm.reset();
        productId.value = "";
        formTitle.textContent = "Add New Product";
        submitBtn.textContent = "+ Add Product";
        cancelBtn.hidden = true;
    }

    // ADD OR UPDATE PRODUCT
    productForm.addEventListener("submit", async event => {
        event.preventDefault();

        const id = productId.value;

        const productData = {
            product_name: productName.value.trim(),
            price: productPrice.value,
            cost_price: productCost.value
        };

        if (!productData.product_name) {
            alert("Please enter a product name.");
            return;
        }

        if (productData.price === "" || productData.cost_price === "") {
            alert("Please enter both prices.");
            return;
        }

        submitBtn.disabled = true;

        try {
            if (id) {
                await productRequest(`${API_URL}/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(productData)
                });

                alert("Product updated successfully!");
            } else {
                await productRequest(API_URL, {
                    method: "POST",
                    body: JSON.stringify(productData)
                });

                alert("Product added successfully!");
            }

            resetProductForm();
            await loadProducts();

        } catch (error) {
            alert(error.message);
            console.error("Product save error:", error);
        } finally {
            submitBtn.disabled = false;
        }
    });

    // EDIT OR DELETE PRODUCT
    productTable.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = Number(button.dataset.id);
        const action = button.dataset.action;

        const product = products.find(item => Number(item.id) === id);

        if (!product) return;

        if (action === "edit") {
            productId.value = product.id;
            productName.value = product.product_name;
            productPrice.value = product.price;
            productCost.value = product.cost_price;

            formTitle.textContent = "Edit Product";
            submitBtn.textContent = "Save Changes";
            cancelBtn.hidden = false;

            productForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (action === "delete") {
            const confirmed = confirm(
                `Are you sure you want to delete ${product.product_name}?`
            );

            if (!confirmed) return;

            button.disabled = true;

            try {
                await productRequest(`${API_URL}/${id}`, {
                    method: "DELETE"
                });

                alert("Product deleted successfully!");

                if (Number(productId.value) === id) {
                    resetProductForm();
                }

                await loadProducts();

            } catch (error) {
                alert(error.message);
                console.error("Product delete error:", error);
                button.disabled = false;
            }
        }
    });

    // CANCEL EDIT
    cancelBtn.addEventListener("click", resetProductForm);

    // SEARCH PRODUCTS
    if (productSearch) {
        productSearch.addEventListener("input", () => {
            const term = productSearch.value.trim().toLowerCase();

            const filtered = products.filter(product =>
                (product.product_name || "").toLowerCase().includes(term)
            );

            renderProducts(filtered);
        });
    }

    // INITIAL LOAD
    loadProducts();
});
