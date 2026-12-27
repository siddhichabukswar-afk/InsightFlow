
document.addEventListener("DOMContentLoaded", function () {
     const token = sessionStorage.getItem("insightflowToken");

if (!token) {
    window.location.href = "login.html";
    return;
}
    // ==========================================
    // INSIGHTFLOW DASHBOARD
    // ==========================================

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }
 
    const revenueCanvas = document.getElementById("revenueChart");
    const categoryCanvas = document.getElementById("categoryChart");
    const customerCanvas = document.getElementById("customerChart");
    // DESTROY OLD CHART INSTANCES BEFORE REINITIALIZING
[revenueCanvas, categoryCanvas, customerCanvas].forEach(canvas => {
    if (canvas) {
        const existingChart = Chart.getChart(canvas);
        if (existingChart) {
            existingChart.destroy();
        }
    }
});

    if (!revenueCanvas || !categoryCanvas || !customerCanvas) {
        console.error("Dashboard chart elements are missing.");
        return;
    }

    Chart.defaults.color = "#94A3B8";
    Chart.defaults.font.family = "Inter";

    const gridColor = "rgba(148,163,184,0.09)";

    function formatINR(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });
    }

    // ==========================================
    // DASHBOARD SUMMARY
    // ==========================================

    async function loadDashboardSummary() {
        try {
            const response = await fetch(
                "http://localhost:5000/api/dashboard/summary",
                 {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);
            


            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load dashboard summary");
            }

            const data = result.data;

            document.getElementById("revenueValue").textContent =
                formatINR(data.total_revenue);

            document.getElementById("customerValue").textContent =
                Number(data.total_customers).toLocaleString("en-IN");

            document.getElementById("orderValue").textContent =
                Number(data.total_orders).toLocaleString("en-IN");

            document.getElementById("profitValue").textContent =
                formatINR(data.gross_profit);

            console.log("Dashboard summary loaded!");

        } catch (error) {
            console.error("Dashboard summary error:", error);
        }
        async function refreshDashboardAfterSale() {
    await loadDashboardSummary();
    await loadRevenue(7);
    await loadTransactions();
    await loadCustomerAnalytics();
}
 window.refreshDashboardAfterSale = refreshDashboardAfterSale;
    }

    // ==========================================
    // REVENUE CHART
    // ==========================================

    const revenueGradient = revenueCanvas
        .getContext("2d")
        .createLinearGradient(0, 0, 0, 250);

    revenueGradient.addColorStop(0, "rgba(240,68,167,0.35)");
    revenueGradient.addColorStop(1, "rgba(240,68,167,0)");

   const existingChart = Chart.getChart("revenueChart");

if (existingChart) {
    existingChart.destroy();
}
    const revenueChart = new Chart(revenueCanvas, {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "Revenue",
                data: [],
                borderColor: "#F044A7",
                backgroundColor: revenueGradient,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: "#F044A7",
                pointBorderColor: "#FFFFFF",
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#151D32",
                    callbacks: {
                        label: context =>
                            " Revenue: " + formatINR(context.parsed.y)
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    border: { display: false },
                    ticks: {
                        callback: value => formatINR(value)
                    }
                }
            }
        }
    });

    async function loadRevenue(period) {
        try {
           const response = await fetch(
    `http://localhost:5000/api/dashboard/revenue?period=${period}`,
    {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load revenue");
            }

            revenueChart.data.labels = result.data.map(row =>
                new Date(row.sale_date + "T00:00:00")
                    .toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short"
                    })
            );

            revenueChart.data.datasets[0].data = result.data.map(
                row => Number(row.revenue)
            );

            revenueChart.update();

        } catch (error) {
            console.error("Revenue chart error:", error);
        }
    }

    // ==========================================
    // PRODUCT REVENUE CHART
    // ==========================================

    const categoryChart = new Chart(categoryCanvas, {
        type: "doughnut",
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    "#F044A7",
                    "#A855F7",
                    "#22D3EE",
                    "#FB923C",
                    "#34D399"
                ],
                borderWidth: 0,
                hoverOffset: 8,
                spacing: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "76%",
            plugins: {
                legend: {
                    display: true,
                    position: "bottom"
                }
            }
        }
    });

    async function loadProducts() {
        try {
           const response = await fetch(
    "http://localhost:5000/api/dashboard/products",
    {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load products");
            }

            categoryChart.data.labels = result.data.map(
                product => product.product_name
            );

            categoryChart.data.datasets[0].data = result.data.map(
                product => Number(product.total_revenue)
            );

            categoryChart.update();

        } catch (error) {
            console.error("Product chart error:", error);
        }
    }

    // ==========================================
    // CUSTOMER GROWTH CHART
    // ==========================================

    const customerChart = new Chart(customerCanvas, {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "New Customers",
                data: [],
                borderColor: "#22D3EE",
                backgroundColor: "rgba(34,211,238,0.12)",
                borderWidth: 2.5,
                fill: true,
                tension: 0.4,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    border: { display: false },
                    ticks: { precision: 0 }
                }
            }
        }
    });

    async function loadCustomerGrowth() {
        try {
           const response = await fetch(
    "http://localhost:5000/api/dashboard/customer-growth",
    {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load customer growth");
            }

            customerChart.data.labels = result.data.map(
                item => item.month
            );

            customerChart.data.datasets[0].data = result.data.map(
                item => Number(item.new_customers)
            );

            customerChart.update();

        } catch (error) {
            console.error("Customer growth error:", error);
        }
    }

    // ==========================================
    // RECENT TRANSACTIONS
    // ==========================================

    async function loadTransactions() {
        try {
           const response = await fetch(
    "http://localhost:5000/api/dashboard/transactions",
    {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load transactions");
            }

            const table = document.getElementById("transactionTable");

            if (!table) return;

            table.innerHTML = "";

            if (!result.data.length) {
                table.innerHTML = `
                    <tr>
                        <td colspan="5">No transactions found.</td>
                    </tr>
                `;
                return;
            }

            result.data.forEach(transaction => {
                const date = transaction.sale_date
                    ? new Date(transaction.sale_date).toLocaleDateString(
                        "en-IN",
                        {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        }
                    )
                    : "—";

                const row = document.createElement("tr");

                row.innerHTML = `
                    <td>${escapeHTML(transaction.customer)}</td>
                    <td>${escapeHTML(transaction.product)}</td>
                    <td>${date}</td>
                    <td>${formatINR(transaction.amount)}</td>
                    <td>Not tracked</td>
                `;

                table.appendChild(row);
            });

            console.log("Transactions loaded!");

        } catch (error) {
            console.error("Transactions error:", error);
        }
    }

    // ==========================================
    // CUSTOMER ANALYTICS
    // ==========================================

    let customerAnalyticsData = [];

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function updateCustomerKPIs(customers) {
        const totalElement = document.getElementById("customerTotal");
        const spendingElement = document.getElementById("customerSpending");
        const averageElement = document.getElementById("averageSpending");
        const purchasesElement = document.getElementById("averagePurchases");

        const totalCustomers = customers.length;

        const totalSpending = customers.reduce(
            (sum, customer) => sum + Number(customer.total_spent || 0),
            0
        );

        const totalPurchases = customers.reduce(
            (sum, customer) => sum + Number(customer.total_purchases || 0),
            0
        );

        const averageSpending = totalCustomers
            ? totalSpending / totalCustomers
            : 0;

        const averagePurchases = totalCustomers
            ? totalPurchases / totalCustomers
            : 0;

        if (totalElement) {
            totalElement.textContent =
                totalCustomers.toLocaleString("en-IN");
        }

        if (spendingElement) {
            spendingElement.textContent = formatINR(totalSpending);
        }

        if (averageElement) {
            averageElement.textContent = formatINR(averageSpending);
        }

        if (purchasesElement) {
            purchasesElement.textContent = averagePurchases.toFixed(1);
        }
    }

    function displayCustomerAnalytics(customers) {
        const table = document.getElementById("customerAnalyticsTable");

        if (!table) return;

        table.innerHTML = "";

        if (!customers.length) {
            table.innerHTML = `
                <tr>
                    <td colspan="5">No customer records found.</td>
                </tr>
            `;
            return;
        }

        customers.forEach(customer => {
            const lastPurchase = customer.last_purchase_date
                ? new Date(customer.last_purchase_date).toLocaleDateString(
                    "en-IN",
                    {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    }
                )
                : "No purchases";

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${escapeHTML(customer.customer_name)}</td>
                <td>${escapeHTML(customer.email || "—")}</td>
                <td>${Number(customer.total_purchases || 0)}</td>
                <td>${formatINR(customer.total_spent)}</td>
                <td>${lastPurchase}</td>
            `;

            table.appendChild(row);
        });
    }

    function filterAndSortCustomers() {
        const searchInput = document.getElementById("customerSearch");
        const sortSelect = document.getElementById("customerSort");

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const sortOption = sortSelect
            ? sortSelect.value
            : "spending";

        let filteredCustomers = customerAnalyticsData.filter(customer => {
            const name = String(customer.customer_name || "").toLowerCase();
            const email = String(customer.email || "").toLowerCase();

            return name.includes(searchTerm) ||
                email.includes(searchTerm);
        });

        if (sortOption === "spending") {
            filteredCustomers.sort(
                (a, b) => Number(b.total_spent) - Number(a.total_spent)
            );
        }

        if (sortOption === "purchases") {
            filteredCustomers.sort(
                (a, b) => Number(b.total_purchases) - Number(a.total_purchases)
            );
        }

        if (sortOption === "latest") {
            filteredCustomers.sort((a, b) => {
                const dateA = a.last_purchase_date
                    ? new Date(a.last_purchase_date).getTime()
                    : 0;

                const dateB = b.last_purchase_date
                    ? new Date(b.last_purchase_date).getTime()
                    : 0;

                return dateB - dateA;
            });
        }

        if (sortOption === "name") {
            filteredCustomers.sort((a, b) =>
                String(a.customer_name || "").localeCompare(
                    String(b.customer_name || "")
                )
            );
        }

        displayCustomerAnalytics(filteredCustomers);
    }

    async function loadCustomerAnalytics() {
        try {
           const response = await fetch(
    "http://localhost:5000/api/dashboard/customer-analytics",
    {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Unable to load customer analytics");
            }

            customerAnalyticsData = result.data;

            updateCustomerKPIs(customerAnalyticsData);
            filterAndSortCustomers();

            console.log("Customer analytics loaded!");

        } catch (error) {
            console.error("Customer analytics error:", error);

            const table = document.getElementById(
                "customerAnalyticsTable"
            );

            if (table) {
                table.innerHTML = `
                    <tr>
                        <td colspan="5">
                            Unable to load customer analytics.
                        </td>
                    </tr>
                `;
            }
        }
    }

    // Customer search and sorting events

    const customerSearch = document.getElementById("customerSearch");
    const customerSort = document.getElementById("customerSort");

    if (customerSearch) {
        customerSearch.addEventListener("input", filterAndSortCustomers);
    }

    if (customerSort) {
        customerSort.addEventListener("change", filterAndSortCustomers);
    }

    // ==========================================
    // CHART TYPE SELECTOR
    // ==========================================

    const chartTypeSelect = document.getElementById("chartType");

    if (chartTypeSelect) {
        chartTypeSelect.addEventListener("change", function () {
            const selectedType = this.value;

            if (selectedType === "line" || selectedType === "bar") {
                revenueChart.config.type = selectedType;
                revenueChart.update();
            }
        });
    }

    // ==========================================
    // DATE FILTER
    // ==========================================

    const dateFilter = document.getElementById("dateFilter");

    if (dateFilter) {
        dateFilter.addEventListener("change", function () {
            const period = Number(this.value);

            if ([7, 30, 90].includes(period)) {
                loadRevenue(period);
            }
        });
    }

    // ==========================================
    // GLOBAL SEARCH
    // ==========================================

    const globalSearch = document.getElementById("globalSearch");

    if (globalSearch) {
        globalSearch.addEventListener("input", function () {
            const searchTerm = this.value.toLowerCase().trim();

            const transactionRows = document.querySelectorAll(
                "#transactionTable tr"
            );

            transactionRows.forEach(row => {
                row.style.display = row.textContent
                    .toLowerCase()
                    .includes(searchTerm)
                    ? ""
                    : "none";
            });
        });
    }

    // ==========================================
    // THEME SWITCH
    // ==========================================

    const themeBtn = document.getElementById("themeBtn");

    if (themeBtn) {
        themeBtn.addEventListener("click", function () {
            document.body.classList.toggle("light-theme");

            const isLight = document.body.classList.contains("light-theme");

            themeBtn.textContent = isLight
                ? "🌙 Dark Mode"
                : "☀️ Light Mode";
        });
    }

    // ==========================================
    // CSV EXPORT
    // ==========================================

    const exportBtn = document.getElementById("exportBtn");

    if (exportBtn) {
        exportBtn.addEventListener("click", function () {
            const rows = Array.from(
                document.querySelectorAll("#transactionTable tr")
            ).filter(row => row.style.display !== "none");

            if (!rows.length) {
                alert("There are no transactions to export.");
                return;
            }

            const headings = [
                "Customer",
                "Product",
                "Date",
                "Amount",
                "Status"
            ];

            const csvRows = [headings];

            rows.forEach(row => {
                const cells = Array.from(row.querySelectorAll("td"));

                if (cells.length !== 5) return;

                csvRows.push(
                    cells.map(cell =>
                        `"${cell.textContent.replace(/"/g, '""')}"`
                    )
                );
            });

            const csvContent = csvRows
                .map(row => row.join(","))
                .join("\n");

            const blob = new Blob(
                [csvContent],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "insightflow-transactions.csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        });
    }

    // ==========================================
    // SIDEBAR NAVIGATION
    // ==========================================

   const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {
    link.addEventListener("click", function (event) {
        const target = this.getAttribute("href");

        // Ignore empty links
        if (!target || target === "#") {
            event.preventDefault();
            return;
        }

        if (target.startsWith("#")) {
            const section = document.querySelector(target);

            if (section) {
                event.preventDefault();

                section.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        }

        navLinks.forEach(item => item.classList.remove("active"));
        this.classList.add("active");
    });
});

    // ==========================================
    // OPTIONAL BUTTONS
    // ==========================================

    const notificationBtn = document.getElementById("notificationBtn");

    if (notificationBtn) {
        notificationBtn.addEventListener("click", function () {
            alert("You're all caught up!");
        });
    }

    const upgradeBtn = document.getElementById("upgradeBtn");

    if (upgradeBtn) {
        upgradeBtn.addEventListener("click", function () {
            alert("InsightFlow upgrade plans are coming soon!");
        });
    }

    const viewAllBtn = document.getElementById("viewAllBtn");

    if (viewAllBtn) {
        viewAllBtn.addEventListener("click", function () {
            const transactionSection = document.getElementById(
                "transactionTable"
            );

            if (transactionSection) {
                transactionSection.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }
        });
    }

    // ==========================================
    // LOAD ALL DASHBOARD DATA
    // ==========================================

    loadDashboardSummary();
    loadRevenue(7);
    loadProducts();
    loadCustomerGrowth();
    loadTransactions();
    loadCustomerAnalytics();

    console.log("InsightFlow dashboard initialized successfully!");
    const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
        sessionStorage.removeItem("insightflowToken");
        sessionStorage.removeItem("insightflowUser");
        window.location.href = "login.html";
    });
}
const generateDemoDataBtn = document.getElementById("generateDemoDataBtn");

if (generateDemoDataBtn) {
    generateDemoDataBtn.addEventListener("click", async () => {
        const confirmed = confirm(
            "Generate sample customers, products and sales for your business?"
        );

        if (!confirmed) return;

        generateDemoDataBtn.disabled = true;
        generateDemoDataBtn.textContent = "Generating...";

        try {
            const token = sessionStorage.getItem("insightflowToken");

            const response = await fetch(
                "http://localhost:5000/api/demo-data/generate",
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to generate demo data.");
            }

            alert(

                "Success! 5 customers, 5 products and 10 sales have been added."
            );

            window.location.reload();

        } catch (error) {
            alert(error.message);
            generateDemoDataBtn.disabled = false;
            generateDemoDataBtn.textContent = "✨ Generate Demo Data";
        }
    });
}
// ======================================
// CUSTOMER MANAGEMENT
// ======================================

const customerForm = document.getElementById("customerForm");
const customerTable = document.getElementById("customerManagementTable");
const managementCustomerSearch = document.getElementById("managementCustomerSearch");
const customerIdInput = document.getElementById("customerId");
const customerNameInput = document.getElementById("newCustomerName");
const customerEmailInput = document.getElementById("newCustomerEmail");
const customerSubmitBtn = document.getElementById("customerSubmitBtn");
const customerFormTitle = document.getElementById("customerFormTitle");
const cancelCustomerEdit = document.getElementById("cancelCustomerEdit");

let managedCustomers = [];

async function loadManagedCustomers() {
    if (!customerTable) return;

    try {
        const token = sessionStorage.getItem("insightflowToken");

        const response = await fetch("http://localhost:5000/api/customers", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load customers.");
        }

        managedCustomers = result.customers;
        renderManagedCustomers(managedCustomers);

    } catch (error) {
        console.error("Customer loading error:", error);

        customerTable.innerHTML = `
            <tr>
                <td colspan="5">Unable to load customers.</td>
            </tr>
        `;
    }
}

// CUSTOMER MANAGEMENT SEARCH
if (managementCustomerSearch) {
    managementCustomerSearch.addEventListener("input", function () {
        const searchTerm = managementCustomerSearch.value
            .trim()
            .toLowerCase();

        const filteredCustomers = managedCustomers.filter(customer => {
            const name = (customer.customer_name || "").toLowerCase();
            const email = (customer.email || "").toLowerCase();

            return name.includes(searchTerm) ||
                   email.includes(searchTerm);
        });

        renderManagedCustomers(filteredCustomers);
    });
}


function escapeCustomerHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}
function renderManagedCustomers(customers) {
    if (!customerTable) return;

    if (customers.length === 0) {
        customerTable.innerHTML = `
            <tr>
                <td colspan="5">No customers found. Add your first customer!</td>
            </tr>
        `;
        return;
    }

    customerTable.innerHTML = customers.map(customer => `
        <tr>
            <td>${escapeCustomerHTML(customer.customer_name)}</td>
            <td>${escapeCustomerHTML(customer.email || "—")}</td>
            <td>${Number(customer.total_purchases)}</td>
            <td>${formatCurrency(Number(customer.total_spent))}</td>
            <td>
                <button
                    class="customer-edit-btn"
                    data-action="edit"
                    data-id="${Number(customer.id)}"
                >Edit</button>

                <button
                    class="customer-delete-btn"
                    data-action="delete"
                    data-id="${Number(customer.id)}"
                >Delete</button>
            </td>
        </tr>
    `).join("");
}

// Add or update customer
if (customerForm) {
    customerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = customerIdInput.value;

        const customerData = {
            name: customerNameInput.value.trim(),
            email: customerEmailInput.value.trim()
        };

        if (!customerData.name) {
            alert("Please enter a customer name.");
            return;
        }

        customerSubmitBtn.disabled = true;
        customerSubmitBtn.textContent = "Saving...";

        try {
            const token = sessionStorage.getItem("insightflowToken");

            const response = await fetch(
                id
                    ? `http://localhost:5000/api/customers/${id}`
                    : "http://localhost:5000/api/customers",
                {
                    method: id ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify(customerData)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to save customer.");
            }

            alert(result.message);
            customerForm.reset();
            resetCustomerForm();

            await loadManagedCustomers();

            // Refresh dashboard analytics and customer history.
            if (typeof loadCustomerAnalytics === "function") {
                await loadCustomerAnalytics();
            }

        } catch (error) {
            alert(error.message);
        } finally {
            customerSubmitBtn.disabled = false;
            customerSubmitBtn.textContent = customerIdInput.value
                ? "Update Customer"
                : "+ Add Customer";
        }
    });
}

function resetCustomerForm() {
    customerIdInput.value = "";
    customerFormTitle.textContent = "Add New Customer";
    customerSubmitBtn.textContent = "+ Add Customer";
    cancelCustomerEdit.hidden = true;
}

if (cancelCustomerEdit) {
    cancelCustomerEdit.addEventListener("click", () => {
        customerForm.reset();
        resetCustomerForm();
    });
}

// Edit and delete buttons
if (customerTable) {
    customerTable.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = Number(button.dataset.id);
        const action = button.dataset.action;

        if (action === "edit") {
            const customer = managedCustomers.find(item => Number(item.id) === id);

            if (!customer) return;

            customerIdInput.value = customer.id;
            customerNameInput.value = customer.customer_name;
            customerEmailInput.value = customer.email || "";

            customerFormTitle.textContent = "Edit Customer";
            customerSubmitBtn.textContent = "Update Customer";
            cancelCustomerEdit.hidden = false;

            customerForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (action === "delete") {
            const confirmed = confirm(
                "Are you sure you want to delete this customer? Customers with sales records cannot be deleted."
            );

            if (!confirmed) return;

            button.disabled = true;

            try {
                const token = sessionStorage.getItem("insightflowToken");

                const response = await fetch(
                    `http://localhost:5000/api/customers/${id}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Unable to delete customer.");
                }

                alert(result.message);
                await loadManagedCustomers();

                if (typeof loadCustomerAnalytics === "function") {
                    await loadCustomerAnalytics();
                }

            } catch (error) {
                alert(error.message);
                button.disabled = false;
            }
        }
    });
}

// Search customers
if (customerSearch) {
    customerSearch.addEventListener("input", () => {
        const search = customerSearch.value.toLowerCase().trim();

        const filtered = managedCustomers.filter(customer =>
            customer.customer_name.toLowerCase().includes(search) ||
            (customer.email || "").toLowerCase().includes(search)
        );

        renderManagedCustomers(filtered);
    });
}

loadManagedCustomers();
});
